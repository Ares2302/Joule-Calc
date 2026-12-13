import { MAX_HISTORY_ITEMS } from '../constants.js';

/**
 * Backup/ripristino dello storico in JSON, con validazione.
 *
 * Formato corrente:
 *   { "app": "Joule-Calc", "version": 1, "exportedAt": "<ISO>", "items": [...] }
 * In lettura viene accettato anche il vecchio formato "array puro" (lo stesso
 * contenuto salvato in localStorage), così gli storici esistenti restano
 * importabili. Gli elementi non validi vengono scartati e conteggiati,
 * mai importati alla cieca.
 */

export const BACKUP_APP = 'Joule-Calc';
export const BACKUP_VERSION = 1;

const VALID_UNITS = new Set(['g e m/s', 'gr e fps']);
const MAX_TEXT_LENGTH = 120;

const cleanText = (value) => (typeof value === 'string'
    ? value.trim().slice(0, MAX_TEXT_LENGTH)
    : '');

/**
 * Normalizza un singolo calcolo dello storico (vecchio o nuovo formato).
 * Restituisce null se i campi essenziali non sono validi.
 * I campi nuovi (replica/nota/serieTiri) sono opzionali: gli elementi
 * salvati dalle versioni precedenti restano validi senza modifiche.
 */
export function normalizeHistoryItem(item, index = 0) {
    if (!item || typeof item !== 'object') return null;

    const pesoOriginale = Number(item.pesoOriginale);
    const velocitaOriginale = Number(item.velocitaOriginale);
    const joule = Number(item.joule);
    const data = new Date(item.data);

    if (!Number.isFinite(pesoOriginale) || pesoOriginale <= 0
        || !Number.isFinite(velocitaOriginale) || velocitaOriginale <= 0
        || !Number.isFinite(joule) || joule <= 0
        || Number.isNaN(data.getTime())) {
        return null;
    }

    const numericId = Number(item.id);
    const replica = cleanText(item.replica) || cleanText(item.nota);
    const nota = cleanText(item.nota);
    const serieTiri = Array.isArray(item.serieTiri)
        ? item.serieTiri.map(Number).filter((value) => Number.isFinite(value) && value > 0)
        : [];

    return {
        id: Number.isFinite(numericId) ? numericId : Date.now() + index,
        pesoOriginale,
        velocitaOriginale,
        unita: VALID_UNITS.has(item.unita) ? item.unita : 'g e m/s',
        joule,
        data,
        ...(replica ? { replica } : {}),
        ...(nota && nota !== replica ? { nota } : {}),
        ...(serieTiri.length > 0 ? { serieTiri } : {}),
    };
}

/** Normalizza una lista di calcoli, scartando gli elementi non validi. */
export function normalizeHistory(items) {
    if (!Array.isArray(items)) return { items: [], skipped: 0, truncated: 0 };
    const normalized = [];
    let skipped = 0;
    items.forEach((item, index) => {
        const clean = normalizeHistoryItem(item, index);
        if (clean) normalized.push(clean);
        else skipped += 1;
    });
    const truncated = Math.max(0, normalized.length - MAX_HISTORY_ITEMS);
    return {
        items: normalized.slice(0, MAX_HISTORY_ITEMS),
        skipped,
        truncated,
    };
}

/** Serializza lo storico nel formato di backup JSON. */
export function serializeHistoryBackup(items, exportedAt = new Date()) {
    const { items: cleanItems } = normalizeHistory(items);
    return JSON.stringify({
        app: BACKUP_APP,
        version: BACKUP_VERSION,
        exportedAt: exportedAt.toISOString(),
        items: cleanItems.map((item) => ({ ...item, data: item.data.toISOString() })),
    }, null, 2);
}

/**
 * Legge e valida un backup JSON.
 * @returns {{items: object[], skipped: number, truncated: number}}
 * @throws {Error} Se il file non è JSON valido o non ha la struttura attesa.
 */
export function parseHistoryBackup(text) {
    let parsed;
    try {
        parsed = JSON.parse(text);
    } catch {
        throw new Error('Il file non contiene JSON valido.');
    }

    const rawItems = Array.isArray(parsed) ? parsed : parsed?.items;
    if (!Array.isArray(rawItems)) {
        throw new Error('Formato di backup non riconosciuto.');
    }
    if (!Array.isArray(parsed) && parsed.app && parsed.app !== BACKUP_APP) {
        throw new Error('Questo backup non è di Joule-Calc.');
    }

    return normalizeHistory(rawItems);
}

/** Nomi replica presenti nello storico, in ordine alfabetico. */
export function getReplicaNames(items) {
    const names = new Set();
    (items ?? []).forEach((item) => {
        const replica = cleanText(item?.replica) || cleanText(item?.nota);
        if (replica) names.add(replica);
    });
    return [...names].sort((a, b) => a.localeCompare(b, 'it'));
}

/** Filtra lo storico per nome replica (stringa vuota = nessun filtro). */
export function filterHistoryByReplica(items, replica) {
    const target = cleanText(replica);
    if (!target) return [...(items ?? [])];
    return (items ?? []).filter(
        (item) => (cleanText(item?.replica) || cleanText(item?.nota)) === target,
    );
}
