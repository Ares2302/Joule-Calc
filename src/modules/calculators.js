import { GRAIN_TO_GRAM, FPS_TO_MPS, JOULE_LIMIT } from '../constants.js';

const isPositiveFinite = (value) => Number.isFinite(value) && value > 0;

/**
 * Calcola l'energia in Joule.
 * @param {number} peso - Il peso del proiettile.
 * @param {number} velocita - La velocità del proiettile.
 * @param {boolean} isImperiale - Se le unità sono imperiali (grani e fps).
 * @returns {number} L'energia calcolata in Joule.
 * @throws {Error} Se i valori di input non sono validi.
 */
export function calculateJoule(peso, velocita, isImperiale) {
    if (!isPositiveFinite(peso) || !isPositiveFinite(velocita)) {
        throw new Error('Valori di input non validi.');
    }

    if (isImperiale) {
        peso = peso * GRAIN_TO_GRAM;
        velocita = velocita * FPS_TO_MPS;
    }

    const pesoKg = peso / 1000;
    return 0.5 * pesoKg * (velocita * velocita);
}

/**
 * Calcola la velocità necessaria per un dato Joule e peso.
 * @param {number} joule - L'energia desiderata in Joule.
 * @param {number} peso - Il peso del proiettile.
 * @param {boolean} isImperiale - Se le unità sono imperiali.
 * @returns {{mps: number, fps: number}} Le velocità calcolate.
 * @throws {Error} Se i valori di input non sono validi.
 */
export function calculateInverseVelocity(joule, peso, isImperiale) {
    if (!isPositiveFinite(joule) || !isPositiveFinite(peso)) {
        throw new Error('Valori di input non validi.');
    }

    const pesoKg = isImperiale
        ? (peso * GRAIN_TO_GRAM) / 1000
        : peso / 1000;

    const mps = Math.sqrt((2 * joule) / pesoKg);
    const fps = mps / FPS_TO_MPS;

    return { mps, fps };
}

/** True se l'energia supera il limite di riferimento (1 J). */
export function isOverJouleLimit(joule, limit = JOULE_LIMIT) {
    return Number.isFinite(joule) && joule > limit;
}

/**
 * Formatta un valore in Joule. Vicino al limite di 1 J (tra 0,90 e 1,10 J)
 * usa tre decimali, così 0,996 J e 1,004 J restano distinguibili a colpo
 * d'occhio; altrove usa i consueti due decimali.
 */
export function formatJoule(joule) {
    if (!Number.isFinite(joule)) return '—';
    const vicinoAlLimite = joule >= JOULE_LIMIT * 0.9 && joule <= JOULE_LIMIT * 1.1;
    return joule.toFixed(vicinoAlLimite ? 3 : 2);
}

/**
 * Calcola la correzione MOA/MRAD con direzione.
 *
 * Convenzione dei segni (coerente con i selettori di direzione in UI):
 * - `drop` è lo spostamento verticale del colpo in cm; con direzione
 *   "Down" un valore positivo significa colpo sotto il punto mirato e la
 *   correzione è verso l'alto (valore/click positivi, direction "up").
 *   Direzione "Up" o un valore negativo ribaltano il segno: colpo sopra,
 *   correzione verso il basso (negativa, direction "down").
 * - `drift` è lo spostamento orizzontale in cm; con direzione "Right" un
 *   valore positivo significa colpo a destra e la correzione è verso
 *   sinistra (positiva, direction "left"). Direzione "Left" o un valore
 *   negativo danno correzione verso destra (negativa, direction "right").
 * Una deviazione pari a zero dà correzione zero con direction "none".
 *
 * @param {object} params
 * @param {boolean} params.isMrad - True per MRAD, false per MOA.
 * @param {number} params.distance - Distanza al bersaglio in metri (> 0).
 * @param {number} [params.drop] - Spostamento verticale in cm (può essere negativo).
 * @param {number} [params.drift] - Spostamento orizzontale in cm (può essere negativo).
 * @param {string} [params.dropDirection] - "Down" (default) oppure "Up".
 * @param {string} [params.driftDirection] - "Right" (default) oppure "Left".
 * @param {number} params.clickValue - Valore di un click in MOA/MRAD (> 0).
 * @returns {{elevation: {value:number, clicks:number, direction:string},
 *            windage: {value:number, clicks:number, direction:string}}}
 * @throws {Error} Se distanza/click non sono validi o entrambe le deviazioni sono zero.
 */
export function calculateMOA(params) {
    const {
        isMrad,
        distance,
        drop = 0,
        drift = 0,
        dropDirection = 'Down',
        driftDirection = 'Right',
        clickValue,
    } = params ?? {};

    if (!isPositiveFinite(distance) || !isPositiveFinite(clickValue)
        || !Number.isFinite(drop) || !Number.isFinite(drift)
        || (drop === 0 && drift === 0)) {
        throw new Error('Distanza o deviazione non valide.');
    }

    // Deviazione con segno dal punto di vista della correzione da applicare.
    const signedElevation = dropDirection === 'Up' ? -drop : drop;
    const signedWindage = driftDirection === 'Left' ? -drift : drift;

    const toCorrection = (signedDeviation, positiveDirection, negativeDirection) => {
        if (signedDeviation === 0) {
            return { value: 0, clicks: 0, direction: 'none' };
        }
        let value;
        if (isMrad) {
            // 1 MRAD copre distanza/10 cm (10 cm a 100 m).
            value = signedDeviation / (distance / 10);
        } else {
            const MOA_AT_100M_IN_CM = 2.9089;
            value = (signedDeviation / distance) * 100 / MOA_AT_100M_IN_CM;
        }
        return {
            value,
            clicks: value / clickValue,
            direction: signedDeviation > 0 ? positiveDirection : negativeDirection,
        };
    };

    return {
        elevation: toCorrection(signedElevation, 'up', 'down'),
        windage: toCorrection(signedWindage, 'left', 'right'),
    };
}

/**
 * Statistiche di una serie di tiri al cronografo.
 * La deviazione standard è quella campionaria (n-1); con un solo tiro è 0.
 * @param {number[]} values - Velocità misurate, tutte > 0.
 * @returns {{count:number, mean:number, min:number, max:number, range:number, stdDev:number}}
 * @throws {Error} Se la serie è vuota o contiene valori non validi.
 */
export function calculateChronographStats(values) {
    if (!Array.isArray(values) || values.length === 0
        || values.some((value) => !isPositiveFinite(value))) {
        throw new Error('Serie di tiri non valida.');
    }

    const count = values.length;
    const mean = values.reduce((sum, value) => sum + value, 0) / count;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const variance = count > 1
        ? values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (count - 1)
        : 0;

    return {
        count,
        mean,
        min,
        max,
        range: max - min,
        stdDev: Math.sqrt(variance),
    };
}
