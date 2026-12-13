import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    serializeHistoryBackup,
    parseHistoryBackup,
    normalizeHistoryItem,
    getReplicaNames,
    filterHistoryByReplica,
} from '../src/modules/backup.js';

const legacyItem = {
    id: 1718000000000.5,
    pesoOriginale: 0.25,
    velocitaOriginale: 90,
    unita: 'g e m/s',
    joule: 1.0125,
    data: '2026-12-01T10:00:00.000Z',
};

test('backup: giro completo export/import conserva i dati', () => {
    const items = [
        { ...legacyItem, data: new Date(legacyItem.data), replica: 'M4', serieTiri: [89, 90, 91] },
        { ...legacyItem, id: 2, replica: 'AK', data: new Date('2026-12-02T10:00:00.000Z') },
    ];
    const text = serializeHistoryBackup(items, new Date('2026-12-13T12:00:00.000Z'));
    const parsed = JSON.parse(text);
    assert.equal(parsed.app, 'Joule-Calc');
    assert.equal(parsed.version, 1);

    const { items: restored, skipped } = parseHistoryBackup(text);
    assert.equal(skipped, 0);
    assert.equal(restored.length, 2);
    assert.equal(restored[0].replica, 'M4');
    assert.deepEqual(restored[0].serieTiri, [89, 90, 91]);
    assert.ok(restored[0].data instanceof Date);
});

test('backup: accetta il vecchio formato array (localStorage)', () => {
    const { items, skipped } = parseHistoryBackup(JSON.stringify([legacyItem]));
    assert.equal(skipped, 0);
    assert.equal(items.length, 1);
    assert.equal(items[0].replica, undefined); // campo nuovo, assente nei vecchi dati
});

test('backup: elementi non validi scartati e conteggiati', () => {
    const text = JSON.stringify({
        app: 'Joule-Calc', version: 1,
        items: [
            legacyItem,
            { pesoOriginale: -1, velocitaOriginale: 90, joule: 1, data: legacyItem.data },
            { pesoOriginale: 0.25, velocitaOriginale: 'x', joule: 1, data: legacyItem.data },
            null,
            'ciao',
        ],
    });
    const { items, skipped } = parseHistoryBackup(text);
    assert.equal(items.length, 1);
    assert.equal(skipped, 4);
});

test('backup: file non validi rifiutati con errore chiaro', () => {
    assert.throws(() => parseHistoryBackup('non è json'));
    assert.throws(() => parseHistoryBackup('{"altro": true}'));
    assert.throws(() => parseHistoryBackup('{"app": "AltraApp", "items": []}'));
});

test('normalizzazione: nota diventa replica, unità ignote corrette, testi ripuliti', () => {
    const item = normalizeHistoryItem({
        ...legacyItem, unita: 'sconosciuta', nota: '  Glock 17  ',
    });
    assert.equal(item.unita, 'g e m/s');
    assert.equal(item.replica, 'Glock 17');
    assert.equal(normalizeHistoryItem({ ...legacyItem, joule: 0 }), null);
    assert.equal(normalizeHistoryItem({ ...legacyItem, data: 'mai' }), null);
});

test('repliche: elenco e filtro', () => {
    const items = [
        { ...legacyItem, replica: 'M4' },
        { ...legacyItem, id: 2, replica: 'AK' },
        { ...legacyItem, id: 3 },
        { ...legacyItem, id: 4, replica: 'M4' },
    ].map((item, i) => normalizeHistoryItem(item, i));
    assert.deepEqual(getReplicaNames(items), ['AK', 'M4']);
    assert.equal(filterHistoryByReplica(items, 'M4').length, 2);
    assert.equal(filterHistoryByReplica(items, '').length, 4);
    assert.equal(filterHistoryByReplica(items, 'inesistente').length, 0);
});
