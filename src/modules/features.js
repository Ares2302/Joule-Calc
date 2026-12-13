import * as DOM from '../dom.js';
import { GRAIN_TO_GRAM } from '../constants.js';
import {
    calculateJoule,
    calculateChronographStats,
    formatJoule,
    isOverJouleLimit,
} from './calculators.js';
import { serializeHistoryBackup, parseHistoryBackup } from './backup.js';
import {
    getStorico,
    addCalcoloToStorico,
    isStoricoFull,
    replaceStorico,
    setFiltroReplica,
} from './history.js';
import { mostraMessaggio, mostraConfermaModale } from './ui.js';

/**
 * Funzionalità "da campo" aggiunte nella v1.0, tenute fuori da main.js:
 * preset dei pesi, modalità cronografo, backup/ripristino JSON dello
 * storico e filtro per replica.
 *
 * @param {object} options
 * @param {() => 'metrico'|'imperiale'} options.getUnitSystem
 * @param {(duration?: number) => void} [options.vibrate]
 * @param {() => void} [options.playClickSound]
 */
export function initFieldFeatures({ getUnitSystem, vibrate = () => {}, playClickSound = () => {} }) {
    initWeightPresets(getUnitSystem, vibrate);
    initChronograph(getUnitSystem, vibrate, playClickSound);
    initBackup(vibrate);
    initReplicaFilter();
}

const isImperiale = (getUnitSystem) => getUnitSystem() === 'imperiale';
const replicaValue = () => document.getElementById('replicaInput')?.value.trim() || '';

function initWeightPresets(getUnitSystem, vibrate) {
    document.querySelectorAll('[data-peso-preset]').forEach((button) => {
        button.addEventListener('click', () => {
            vibrate();
            const grammi = parseFloat(button.dataset.pesoPreset);
            const target = document.getElementById(button.dataset.pesoTarget || 'peso');
            if (!target || !Number.isFinite(grammi)) return;
            // In imperiale il preset in grammi viene convertito in grani.
            target.value = isImperiale(getUnitSystem)
                ? (grammi / GRAIN_TO_GRAM).toFixed(2)
                : grammi.toFixed(2);
            document.querySelectorAll(`[data-peso-target="${target.id}"]`).forEach((preset) => {
                const attivo = preset === button;
                preset.setAttribute('aria-pressed', String(attivo));
                preset.classList.toggle('preset-button-active', attivo);
            });
        });
    });
}

function initChronograph(getUnitSystem, vibrate, playClickSound) {
    const input = document.getElementById('chronoInput');
    const addBtn = document.getElementById('chronoAddBtn');
    const clearBtn = document.getElementById('chronoClearBtn');
    const saveBtn = document.getElementById('chronoSaveBtn');
    const listEl = document.getElementById('chronoShots');
    const statsEl = document.getElementById('chronoStats');
    if (!input || !addBtn || !listEl || !statsEl) return;

    let tiri = [];

    const render = () => {
        listEl.innerHTML = '';
        tiri.forEach((velocita, index) => {
            const chip = document.createElement('span');
            chip.className = 'inline-flex items-center gap-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 font-semibold rounded-full pl-3 pr-1 py-1';
            const label = document.createElement('span');
            label.textContent = `${index + 1}. ${velocita.toFixed(2)}`;
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'w-8 h-8 rounded-full text-red-600 dark:text-red-400 font-bold';
            remove.textContent = '×';
            remove.setAttribute('aria-label', `Rimuovi tiro ${index + 1}`);
            remove.addEventListener('click', () => {
                vibrate();
                tiri = tiri.filter((_, i) => i !== index);
                render();
            });
            chip.append(label, remove);
            listEl.appendChild(chip);
        });

        if (tiri.length === 0) {
            statsEl.textContent = 'Nessun tiro nella serie. Aggiungi le velocità lette al cronografo.';
            saveBtn.disabled = true;
            return;
        }

        const stats = calculateChronographStats(tiri);
        const unitaVelocita = isImperiale(getUnitSystem) ? 'fps' : 'm/s';
        const peso = parseFloat(DOM.pesoInput.value);
        let jouleText = '';
        if (Number.isFinite(peso) && peso > 0) {
            const joules = tiri.map((v) => calculateJoule(peso, v, isImperiale(getUnitSystem)));
            const jouleStats = calculateChronographStats(joules);
            jouleText = ` · Joule medio ${formatJoule(jouleStats.mean)} J (min ${formatJoule(jouleStats.min)}, max ${formatJoule(jouleStats.max)})`
                + (isOverJouleLimit(jouleStats.max) ? ' · ⚠ almeno un tiro sopra 1 J' : '');
        }
        statsEl.textContent = `${stats.count} tiri · media ${stats.mean.toFixed(2)} ${unitaVelocita}`
            + ` · min ${stats.min.toFixed(2)} · max ${stats.max.toFixed(2)}`
            + ` · scarto ${stats.range.toFixed(2)} · dev. standard ${stats.stdDev.toFixed(2)}${jouleText}`;
        saveBtn.disabled = false;
    };

    const addShot = () => {
        const velocita = parseFloat(input.value || DOM.velocitaInput.value);
        if (!Number.isFinite(velocita) || velocita <= 0) {
            mostraMessaggio('Inserisci una velocità valida per il tiro.', false);
            return;
        }
        vibrate();
        tiri.push(velocita);
        input.value = '';
        input.focus();
        render();
    };

    addBtn.addEventListener('click', addShot);
    input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            addShot();
        }
    });
    clearBtn?.addEventListener('click', () => {
        vibrate();
        tiri = [];
        render();
    });
    saveBtn?.addEventListener('click', () => {
        const peso = parseFloat(DOM.pesoInput.value);
        if (tiri.length === 0 || !Number.isFinite(peso) || peso <= 0) {
            mostraMessaggio('Servono peso pallino e almeno un tiro.', false);
            return;
        }
        if (isStoricoFull()) {
            mostraMessaggio('Storico pieno! La serie non è stata salvata.', false);
            return;
        }
        const imperiale = isImperiale(getUnitSystem);
        const stats = calculateChronographStats(tiri);
        const jouleMedio = tiri
            .map((v) => calculateJoule(peso, v, imperiale))
            .reduce((sum, joule) => sum + joule, 0) / tiri.length;
        vibrate();
        playClickSound();
        addCalcoloToStorico({
            id: Date.now() + Math.random(),
            pesoOriginale: peso,
            velocitaOriginale: stats.mean,
            unita: imperiale ? 'gr e fps' : 'g e m/s',
            joule: jouleMedio,
            data: new Date(),
            ...(replicaValue() ? { replica: replicaValue() } : {}),
            serieTiri: [...tiri],
        });
        mostraMessaggio(`Serie di ${tiri.length} tiri salvata (media ${formatJoule(jouleMedio)} J).`);
    });

    render();
}

function initBackup(vibrate) {
    const backupBtn = document.getElementById('backupBtn');
    const restoreBtn = document.getElementById('restoreBtn');
    const fileInput = document.getElementById('restoreFileInput');

    backupBtn?.addEventListener('click', () => {
        const storico = getStorico();
        if (storico.length === 0) {
            mostraMessaggio('Lo storico è vuoto. Nessun backup da creare.', false);
            return;
        }
        vibrate();
        const blob = new Blob([serializeHistoryBackup(storico)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        link.href = url;
        link.download = `joule-calc-backup_${timestamp}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        mostraMessaggio('Backup JSON scaricato.');
    });

    restoreBtn?.addEventListener('click', () => {
        vibrate();
        fileInput?.click();
    });

    fileInput?.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        fileInput.value = '';
        if (!file) return;
        let result;
        try {
            result = parseHistoryBackup(await file.text());
        } catch (error) {
            mostraMessaggio(error.message || 'Backup non valido.', false);
            return;
        }
        const { items, skipped, truncated } = result;
        const dettagli = [
            skipped > 0 ? `${skipped} elementi non validi verranno scartati.` : '',
            truncated > 0 ? `Solo i primi ${items.length} calcoli verranno importati (limite storico).` : '',
        ].filter(Boolean).join(' ');
        mostraConfermaModale(
            `Ripristinare ${items.length} calcoli dal backup? Lo storico attuale (${getStorico().length} calcoli) verrà sostituito. ${dettagli}`.trim(),
            () => {
                replaceStorico(items);
                mostraMessaggio(`Storico ripristinato: ${items.length} calcoli.`);
            },
            'Sì, ripristina',
        );
    });
}

function initReplicaFilter() {
    const select = document.getElementById('filtroReplica');
    select?.addEventListener('change', () => setFiltroReplica(select.value));
}
