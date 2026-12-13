export const GRAIN_TO_GRAM = 0.06479891;
export const FPS_TO_MPS = 0.3048;
export const MAX_HISTORY_ITEMS = 50;
export const HISTORY_ITEMS_PER_PAGE = 10;
export const LOCAL_STORAGE_KEY = 'calcolatoreJouleStorico';
export const JOULE_LIMIT = 1; // Limite di riferimento in Joule per l'avviso in UI
export const PESI_PRESET_GRAMMI = [0.20, 0.25, 0.28, 0.30];
export const CLICK_OPTIONS_MOA = { "1/4 MOA per Click": 0.25, "1/2 MOA per Click": 0.5, "1/8 MOA per Click": 0.125, "1 MOA per Click": 1 };
export const CLICK_OPTIONS_MRAD = { "0.1 MRAD per Click": 0.1, "0.05 MRAD per Click": 0.05 };

export const helpTopics = {
    joule: {
        title: "Aiuto: Calcolo Joule",
        content: `
            <p>Questa sezione calcola l'energia cinetica (in Joule) del pallino.</p>
            <ul class="list-disc list-inside space-y-2 mt-2">
                <li><strong>Peso pallino:</strong> Inserisci il peso del pallino. L'unità di misura (grammi o grani) dipende dal selettore Metrico/Imperiale in alto.</li>
                <li><strong>Velocità:</strong> Inserisci la velocità del pallino misurata con un cronografo. L'unità (m/s o fps) dipende dallo stesso selettore.</li>
                <li><strong>Calcola e Salva:</strong> Il pulsante calcola i Joule e aggiunge automaticamente il risultato allo storico sulla destra.</li>
            <li><strong>Preset peso:</strong> I pulsanti 0,20 / 0,25 / 0,28 / 0,30 g impostano il peso con un tocco (convertito in grani in modalità imperiale).</li>
            <li><strong>Nome replica / nota:</strong> Facoltativo; viene salvato con il calcolo e permette di filtrare lo storico per replica.</li>
            <li><strong>Avviso sopra 1 J:</strong> Se l'energia supera 1 J compare un avviso ben visibile; vicino al limite il valore è mostrato con tre decimali.</li>
            <li><strong>Modalità cronografo:</strong> Aggiungi i tiri di una serie per vedere media, minimo, massimo, scarto e deviazione standard, poi salva la media nello storico.</li>
            </ul>
        `
    },
    velocity: {
        title: "Aiuto: Calcolo Velocità",
        content: `
            <p>Questa sezione calcola la velocità teorica che un pallino deve avere per raggiungere un determinato valore di Joule.</p>
            <ul class="list-disc list-inside space-y-2 mt-2">
                <li><strong>Joule Desiderati:</strong> Inserisci il valore di energia che vuoi raggiungere (es. 0.99).</li>
                <li><strong>Peso pallino:</strong> Inserisci il peso del pallino che intendi usare.</li>
                <li>Il risultato mostrerà la velocità necessaria sia in metri al secondo (m/s) che in piedi al secondo (fps).</li>
            </ul>
        `
    },
    compensation: {
        title: "Aiuto: Compensazione Ottica",
        content: `
            <p>Questo strumento ti aiuta a tradurre la deviazione del colpo (osservata sul bersaglio) in "click" da applicare alle torrette della tua ottica.</p>
            <ul class="list-disc list-inside space-y-2 mt-2">
                <li><strong>Unità Ottica:</strong> Scegli se la tua ottica è in MOA (Minute of Angle) o MRAD (Milliradian).</li>
                <li><strong>Distanza al bersaglio:</strong> Inserisci la distanza in metri a cui stai sparando.</li>
                <li><strong>Spostamento verticale (Alzo):</strong> Misura di quanti centimetri il colpo è sopra o sotto il punto mirato e scegli la direzione (Basso/Alto). Puoi anche inserire un valore negativo: ribalta la direzione scelta.</li>
                <li><strong>Spostamento orizzontale (Deriva):</strong> Misura di quanti centimetri il colpo è a destra o a sinistra e scegli la direzione. Anche qui un valore negativo ribalta la direzione.</li>
            <li><strong>Risultato:</strong> Indica click e direzione della correzione sulle torrette (ALZA/ABBASSA, VERSO DESTRA/SINISTRA), con segno: positivo = alza / verso sinistra, negativo = abbassa / verso destra.</li>
                <li><strong>Valore per Click:</strong> Seleziona il valore di correzione per ogni click della tua ottica (es. 1/4 MOA).</li>
            </ul>
        `
    }
};