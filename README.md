# Joule-Calc

**Joule-Calc** è una Progressive Web App (PWA) per softair e tiro: calcola
l'energia in Joule, la velocità necessaria per un'energia target e la
compensazione dell'ottica in MOA/MRAD. Funziona offline, si installa su
telefono e desktop e salva lo storico dei calcoli sul dispositivo.

👉 **Provala subito:** <https://ares2302.github.io/Joule-Calc/>

![Screenshot Desktop](public/screenshots/screenshot-desktop.png)

## ✨ Caratteristiche

### Calcolo Joule

- Energia cinetica da peso e velocità, in unità metriche (g, m/s) o
  imperiali (grani, fps).
- **Preset rapidi del peso**: 0,20 / 0,25 / 0,28 / 0,30 g con un tocco
  (convertiti automaticamente in grani in modalità imperiale).
- **Avviso ben visibile sopra 1 J** e tre decimali vicino al limite
  (0,90–1,10 J), così 0,996 J e 1,004 J si distinguono a colpo d'occhio.
- **Nome replica / nota** salvato con ogni calcolo (e ricordato per il
  calcolo successivo).

### Modalità cronografo

- Aggiungi i tiri di una serie e rimuovili singolarmente.
- Media, minimo, massimo, scarto e deviazione standard delle velocità,
  più Joule medio/min/max calcolati con il peso impostato.
- Salva la media della serie nello storico con un tocco.

### Calcolo velocità target

- Velocità (m/s e fps) necessaria per raggiungere un dato valore di Joule
  con un peso pallino a scelta, preset inclusi.

### Compensazione ottica (MOA/MRAD)

- Traduce lo spostamento del colpo sul bersaglio (cm) in click sulle
  torrette, con valore per click configurabile (1/4, 1/2, 1/8, 1 MOA;
  0,1 o 0,05 MRAD).
- **Direzione esplicita**: ALZA/ABBASSA e VERSO DESTRA/SINISTRA, con
  valore firmato (+ = alza / verso sinistra, − = abbassa / verso destra).
- Deviazioni negative ammesse: ribaltano la direzione selezionata.

### Storico, backup e condivisione

- Storico raggruppato per peso con medie, ordinamento e massimo Joule;
  **filtro per replica**.
- **Backup/ripristino JSON** dello storico su file, con validazione e
  conferma prima di sostituire i dati attuali. I backup e gli storici
  delle versioni precedenti restano compatibili.
- Esportazione CSV (con colonna replica), copia testuale, stampa/PDF e
  condivisione nativa.

### Esperienza PWA

- Installabile su mobile e desktop, funzionamento offline, tema
  chiaro/scuro, pulsanti grandi e leggibili anche al sole sul campo.

## 📲 Installazione come app

1. Apri <https://ares2302.github.io/Joule-Calc/> dal browser.
2. Se compare il banner, tocca **Installa**; in alternativa usa il menu del
   browser → "Aggiungi a schermata Home" (mobile) o l'icona di
   installazione nella barra degli indirizzi (desktop).
3. L'app si apre a tutto schermo e funziona anche senza connessione.

## 🛠️ Tecnologie

- **Vite** + **JavaScript (ES Modules)**
- **Tailwind CSS**
- **Vite PWA Plugin** (Workbox) per service worker e offline
- Test automatici con il runner integrato di Node (`node --test`), senza
  dipendenze aggiuntive

Struttura principale: `src/main.js` (collegamenti UI), `src/modules/`
(`calculators.js` calcoli puri, `history.js` storico, `backup.js`
backup/validazione, `features.js` preset/cronografo/backup/filtro,
`ui.js`), `src/constants.js`, `src/dom.js`, `tests/`.

## 🚀 Sviluppo locale

Richiede [Node.js](https://nodejs.org/).

```bash
git clone https://github.com/Ares2302/Joule-Calc.git
cd Joule-Calc
npm install
npm run dev      # server di sviluppo
npm test         # test automatici sui calcoli e sul backup
npm run build    # build di produzione in dist/
npm run preview  # anteprima della build
```

## 📄 Licenza

Distribuito con licenza [MIT](LICENSE) © Ares2302.
