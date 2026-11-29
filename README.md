# Verifiche – valutazione e feedback in Fogli Google

Uno script per **Fogli Google** (Google Apps Script) pensato per i docenti: trasforma la correzione di una verifica in voti, statistiche, schede di feedback personalizzate per ogni studente e un riepilogo per gli scrutini.

È nato per matematica e fisica in un liceo della Provincia autonoma di Trento, ma funziona con qualsiasi materia in cui una verifica si divide in esercizi e sottopunti.

Codice scritto con l'aiuto dell'assistente IA [Claude](https://claude.ai/) (Anthropic); progettato, provato e mantenuto dall'autore.

(Claude Opus 5.5, novembre 2026)

> **Licenza:** software libero e open source con licenza **EUPL 1.2**: puoi usarlo, copiarlo, modificarlo e condividerlo; chi distribuisce versioni modificate deve renderle disponibili con la stessa licenza. Vedi [Licenza](#licenza).

---

## Indice

- [Verifiche – valutazione e feedback in Fogli Google](#verifiche--valutazione-e-feedback-in-fogli-google)
  - [Indice](#indice)
  - [Cosa fa](#cosa-fa)
    - [Il flusso di lavoro](#il-flusso-di-lavoro)
  - [Prova subito: il Foglio di esempio](#prova-subito-il-foglio-di-esempio)
  - [Installazione nel tuo Foglio](#installazione-nel-tuo-foglio)
    - [Metodo A – Copia del codice (il più semplice)](#metodo-a--copia-del-codice-il-più-semplice)
    - [Metodo B – Libreria condivisa (per più classi)](#metodo-b--libreria-condivisa-per-più-classi)
    - [Autorizzazioni al primo avvio](#autorizzazioni-al-primo-avvio)
  - [Com'è fatto il file di una classe](#comè-fatto-il-file-di-una-classe)
    - [Struttura di una verifica](#struttura-di-una-verifica)
  - [Configurazione](#configurazione)
  - [Come si usa, passo per passo](#come-si-usa-passo-per-passo)
    - [1. Crea la verifica](#1-crea-la-verifica)
    - [2. Correggi](#2-correggi)
    - [3. Schede di feedback](#3-schede-di-feedback)
    - [4. Invio via email (facoltativo)](#4-invio-via-email-facoltativo)
    - [5. Mappe e scrutini](#5-mappe-e-scrutini)
  - [Le funzionalità in dettaglio](#le-funzionalità-in-dettaglio)
    - [Punteggi e voto](#punteggi-e-voto)
    - [Casi particolari degli studenti](#casi-particolari-degli-studenti)
    - [Statistiche della verifica](#statistiche-della-verifica)
    - [Le schede di feedback](#le-schede-di-feedback)
    - [Le mappe degli obiettivi](#le-mappe-degli-obiettivi)
    - [Gli scrutini](#gli-scrutini)
    - [Invio delle email](#invio-delle-email)
  - [Griglia di valutazione](#griglia-di-valutazione)
  - [Abilità e competenze](#abilità-e-competenze)
  - [Privacy e dati personali](#privacy-e-dati-personali)
  - [Problemi comuni](#problemi-comuni)
  - [Struttura del repository](#struttura-del-repository)
  - [Licenza](#licenza)

---

## Cosa fa

Tutto si comanda dal menu **Verifiche**, che compare nella barra del Foglio.

| Comando | Cosa fa |
|---|---|
| **Nuova verifica** | Chiede data e struttura (esercizi e sottopunti con i loro punti) e crea la tabella pronta per la correzione, con formule, controlli e colori. |
| **Genera schede** | Crea un documento Google con una scheda per ogni studente: voto, esercizi raggruppati per esito (*da recuperare*, *da consolidare*, *raggiunto*) e per competenza, griglia di valutazione e spazio per un commento. |
| **Dividi schede in PDF** | Divide il documento in un PDF per studente, togliendo i commenti non compilati. |
| **Invia schede via email** | Invia a ogni studente il proprio PDF, con modalità prova e registro degli invii. Fuori dall'orario scolastico le email vengono programmate per la prima fascia utile. |
| **Invia ora le email in coda** | Invia subito le email programmate, senza aspettare l'orario. |
| **Annulla invii programmati** | Svuota la coda delle email programmate. |
| **Aggiorna mappe obiettivi** | Crea una tabella colorata *studenti × abilità* (e *studenti × competenze*) con i risultati di tutte le verifiche. |
| **Aggiorna scrutini** | Riepiloga per ogni studente voti, medie e proposta di voto del primo e del secondo periodo, segnalando chi ha meno valutazioni del minimo. |
| **Prepara file classe** | Crea o completa i fogli di servizio. Non cancella e non sovrascrive i dati già inseriti (chiede conferma solo per convertire una griglia in formato orizzontale). |

Altre caratteristiche:

- **Esercizi con sottopunti**: la struttura si scrive in una riga, per esempio `2+3 4 1+1+1,5` (→ 1a, 1b, 2, 3a, 3b, 3c).
- **Due modi di correggere**: inserendo la *quota* risolta di ogni sottopunto (0 – 0,25 – 0,5 – 0,75 – 1) oppure i *punti* ottenuti.
- **Punteggio libero**, sempre riportato in ventesimi e convertito in voto con una griglia modificabile.
- **Studenti con percorsi personalizzati**: una `x` dispensa da un singolo sottopunto (il punteggio viene ricalcolato sul massimo personale); gli studenti con PEI differenziato non compaiono nelle verifiche.
- **Assenti e recuperi**: cella vuota per gli assenti, `A` nel voto effettivo, data di recupero per chi svolge la prova in un altro giorno.
- **Un file per classe**, con una o più materie.

### Il flusso di lavoro

```mermaid
flowchart LR
    A[Nuova verifica] --> B[Richieste e obiettivi]
    B --> C[Correzione]
    C --> D[Genera schede]
    D --> E[Commenti nel documento]
    E --> F[Dividi schede in PDF]
    F --> G[Invia schede via email]
    C --> H[Aggiorna mappe obiettivi]
    C --> I[Aggiorna scrutini]
```

Solo i primi tre passi sono indispensabili: schede, email, mappe e scrutini si usano quando servono, anche in tempi diversi.

---

## Prova subito: il Foglio di esempio

Il modo più veloce per capire come funziona è aprire il Foglio di esempio: contiene una classe fittizia di 10 studenti, una verifica di matematica (corretta in punti) e una di fisica (corretta in quote), con lo script già installato.

1. Apri il link: **[Copia il Foglio di esempio](https://docs.google.com/spreadsheets/d/1TuqYU-LatI5xkNm0towi4HENUhfYp_z4AUtyidhtIb8/copy)**
2. Google ti propone di **creare una copia** nel tuo Drive: conferma.
3. Apri la copia e attendi qualche secondo: compare il menu **Verifiche**.
4. Al primo comando Google chiede di **autorizzare lo script** (vedi [Autorizzazioni](#autorizzazioni-al-primo-avvio)).
5. Prova per esempio:
   - **Verifiche → Aggiorna scrutini** per vedere il riepilogo;
   - **Verifiche → Aggiorna mappe obiettivi** per le mappe di abilità e competenze;
   - clicca su una cella della verifica di fisica e lancia **Genera schede**.

> I nomi e gli indirizzi email dell'esempio sono inventati. Prima di provare l'invio delle email lascia la **modalità prova** attiva (è così di default): tutte le email arrivano a te.

Il file `esempio/Esempio_classe.xlsx` di questo repository contiene gli stessi dati, senza script: puoi caricarlo su Drive e aprirlo con Fogli Google.

---

## Installazione nel tuo Foglio

Ci sono due modi. **Se hai una o due classi, usa il metodo A.** Se hai molte classi e vuoi correggere lo script una volta sola per tutte, usa il metodo B.

### Metodo A – Copia del codice (il più semplice)

1. Apri il Foglio Google della tua classe (o creane uno nuovo).
2. Assicurati che ci sia un foglio chiamato **Studenti** con:
   - **colonna A**: numero dell'elenco;
   - **colonna B**: cognome e nome;
   - riga 1 con le intestazioni. Le altre colonne sono libere e vengono ignorate.
3. Crea un foglio per ogni materia in cui inserirai le verifiche, per esempio **Verifiche MAT** e **Verifiche FIS**.
4. Apri **Estensioni → Apps Script**.
5. Nel file `Codice.gs` che trovi già aperto, **cancella tutto** e incolla il contenuto di [`src/Verifiche.gs`](src/Verifiche.gs).
6. Aggiungi un secondo file con **+ → Script**, chiamalo `Avvio` e incolla il contenuto di [`src/Avvio.gs`](src/Avvio.gs).
7. Salva (icona del dischetto) e torna al Foglio. **Ricarica la pagina**: compare il menu **Verifiche**.
8. Lancia **Verifiche → Prepara file classe** e segui le istruzioni (vedi [Configurazione](#configurazione)).

### Metodo B – Libreria condivisa (per più classi)

Con questo metodo il codice vive in un unico progetto Apps Script e ogni file di classe lo richiama. Quando correggi o aggiorni la libreria, la modifica vale per tutte le classi.

**Una volta sola – crea la libreria**

1. Vai su [script.google.com](https://script.google.com) → **Nuovo progetto** e chiamalo, per esempio, *Verifiche*.
2. Incolla il contenuto di [`src/Verifiche.gs`](src/Verifiche.gs) e salva.
3. Apri **Impostazioni progetto** (icona dell'ingranaggio) e copia l'**ID script**.

**In ogni file di classe**

1. Apri **Estensioni → Apps Script**.
2. Accanto a **Librerie** clicca **+**, incolla l'ID script, premi **Cerca**.
3. Scegli la versione **HEAD (modalità sviluppo)** se vuoi che ogni modifica alla libreria sia subito attiva, oppure una versione numerata per maggiore stabilità. Come **identificatore** lascia `Verifiche`.
4. Nel file `Codice.gs` incolla il contenuto di [`src/Codice_classe_libreria.gs`](src/Codice_classe_libreria.gs).
5. Salva, ricarica il Foglio e lancia **Verifiche → Prepara file classe**.

> Se nel progetto c'è già una funzione `onOpen`, non crearne una seconda: aggiungi la sola riga che crea il menu dentro quella esistente.

### Autorizzazioni al primo avvio

La prima volta che lanci un comando, Google chiede di autorizzare lo script. È normale: lo script deve poter modificare il Foglio, creare documenti e PDF nel tuo Drive e, se usi l'invio, mandare email a tuo nome.

Se compare l'avviso *"Google non ha verificato questa app"*, clicca **Avanzate → Vai a … (non sicuro)**: l'avviso riguarda tutti gli script personali non pubblicati sul Marketplace. Lo script non invia dati a servizi esterni: lavora solo nel tuo Foglio, nel tuo Drive e, per l'invio delle schede, nella tua casella di posta.

---

## Com'è fatto il file di una classe

| Foglio | Chi lo crea | Contenuto |
|---|---|---|
| **Studenti** | tu | A: numero · B: cognome e nome · **Percorso** (aggiunta da *Prepara file classe*) · **Email** (aggiunta da *Prepara file classe*). Altre colonne libere. |
| **Verifiche MAT**, **Verifiche FIS**, … | tu (vuoti) | Le verifiche, una sotto l'altra. I nomi devono coincidere con quelli in *Configurazione*. |
| **Configurazione** | *Prepara file classe* | Parametri e tabella delle materie. |
| **Griglia** | *Prepara file classe* | Conversione punti in ventesimi → voto, una colonna per materia. |
| **Obiettivi** | *Prepara file classe* (vuoto) | Elenco delle abilità con codice e competenza. |
| **Altri voti** | *Prepara file classe* | Orali, prove pratiche e altri voti che non nascono dai fogli delle verifiche. |
| **Mappa MAT**, **Mappa FIS**, … | *Aggiorna mappe obiettivi* | Generati: non modificarli a mano. |
| **Scrutini** | *Aggiorna scrutini* | Generato: non modificarlo a mano. |
| **Invii email** | primo invio | Registro delle schede inviate. |

Altri fogli (per esempio l'elenco dei docenti) possono esistere liberamente: lo script li ignora.

### Struttura di una verifica

Ogni verifica creata da *Nuova verifica* ha questa forma:

```
05/11/2026 | Verifica – 10 punti | (link Schede) | Inserimento: quote 0–1
N | Cognome e nome | 1a | 1b | 2a | … | Totale | Su 20 | Voto calcolato | Voto effettivo | Data recupero
  | Richiesta      | (cosa chiede ogni sottopunto)
  | Obiettivo      | (codice dell'abilità, dal menu a tendina)
  | Punti massimi  | 2  | 2  | 1,5 | … | 10   | 20
1 | Bianchi Giulia | 1  | 1  | 1   | … | 9,625 | 19,3 | 9,5 | |
…
  | % riuscita     | (per sottopunto)
  | Media
  | Insufficienti (<6)
```

Lo script riconosce le verifiche dalle etichette della colonna B (*Cognome e nome*, *Richiesta*, *Obiettivo*, *Punti massimi*) e dalla colonna *Totale*: **non rinominarle e non inserire righe dentro una verifica**.

---

## Configurazione

*Prepara file classe* crea il foglio **Configurazione**. La prima parte contiene i parametri:

| Parametro | Predefinito | Significato |
|---|---|---|
| Fine primo periodo | (chiesto alla creazione) | Le verifiche fino a questa data contano nel primo periodo. |
| Soglia sufficienza | 6 | Sotto questo voto la cella è rossa ed è conteggiata tra gli insufficienti. |
| Soglia buono | 8 | Da questo voto in su la cella è verde. |
| Quota obiettivo raggiunto | 0,75 | Da questa quota in su un sottopunto è *raggiunto*. |
| Quota da recuperare | 0,5 | Sotto questa quota un sottopunto è *da recuperare*. Tra le due soglie è *da consolidare*. |
| Voto minimo in pagella | 4 | La proposta di voto negli scrutini non scende sotto questo valore. |
| Cartella schede | Schede verifiche | Cartella di Drive (accanto al file) in cui vanno documenti e PDF. |
| Colonna percorso | Percorso | Nome della colonna di *Studenti* con il percorso personalizzato. |
| Escludi dalle verifiche se | PEI differenziato | Chi ha questo percorso non compare nelle nuove verifiche. |
| Inserimento punteggi | quote 0–1 | Modo predefinito di correggere: `quote 0–1` oppure `punti`. |
| Colonna email | Email | Nome della colonna di *Studenti* con gli indirizzi email. |
| Oggetto email / Testo email | (testi di esempio) | Si possono usare `{materia}`, `{data}` e `{studente}`. Per andare a capo nella cella: Ctrl+Invio. |
| Email: modalità prova | sì | Con `sì` le email (al massimo 3) arrivano subito a te; scrivi `no` per inviarle davvero agli studenti. |
| Email: giorni di invio | lun-ven | Giorni in cui le email possono partire: intervalli (`lun-ven`) o elenchi (`lun,mer,ven`). |
| Email: dalle ore / alle ore | 7 / 17 | Fascia oraria di invio (anche `7:30`). Fuori fascia le email vanno in coda. |
| Email: giorni esclusi | (vuoto) | Festività e vacanze in cui non inviare: `08/12/2026; 23/12/2026 - 06/01/2027`. |

Sotto, separata da una riga vuota, c'è la **tabella delle materie** (una riga per ogni foglio di verifiche):

| Colonna | Esempio | Significato |
|---|---|---|
| Foglio | Verifiche FIS | Nome esatto del foglio delle verifiche. |
| Materia | Fisica | Nome della materia (usato in schede, obiettivi, scrutini). |
| Sigla | FIS | Usata nei nomi dei fogli *Mappa* e dei documenti. |
| Colonna griglia | Fisica | Colonna del foglio *Griglia* da usare. |
| Min valutazioni | 2 | Numero minimo di valutazioni per periodo: sotto, la cella degli scrutini è arancione. |
| di cui scritte | 0 | Minimo di valutazioni scritte per periodo. |
| Inserimento punteggi | punti | (Facoltativo) modo di correggere per questa materia; vuoto = quello della classe. |

Una classe con una sola materia ha una sola riga.

---

## Come si usa, passo per passo

### 1. Crea la verifica

1. Vai sul foglio della materia (per esempio *Verifiche FIS*).
2. **Verifiche → Nuova verifica**.
3. Inserisci la data (vuoto = oggi).
4. Inserisci la struttura: esercizi separati da spazi, sottopunti uniti da `+`, decimali con la virgola.

   | Scrivi | Ottieni |
   |---|---|
   | `2 3 5` | 1, 2, 3 da 2, 3 e 5 punti |
   | `1+1 2+1,5 3` | 1a, 1b, 2a, 2b, 3 |

5. Conferma. Il punteggio massimo è libero: viene sempre riportato in ventesimi.
6. Compila le righe **Richiesta** (cosa chiede ogni sottopunto, in poche parole) e **Obiettivo** (codice dell'abilità dal menu a tendina). Servono per le schede e le mappe.

> **Consiglio per la riga Richiesta:** comincia con un verbo e nomina il contesto, per esempio *"Calcolare la temperatura di equilibrio tra acqua e rame"*. Evita "Esercizio 2a" o i dati numerici.

### 2. Correggi

Nelle celle dei sottopunti scrivi:

| Valore | Significato |
|---|---|
| un numero | **quota** risolta (0 – 0,25 – 0,5 – 0,75 – 1) oppure **punti** ottenuti, secondo la modalità indicata nella riga della data |
| `0` | sottopunto non svolto o sbagliato |
| *vuoto* | studente assente (tutta la riga vuota) |
| `x` | studente dispensato da quel sottopunto (PEP, PDP…): il sottopunto non conta né nei punti ottenuti né nel massimo |

La modalità (*quote* o *punti*) è nel menu a tendina della **colonna D della riga della data**: si può cambiare per una singola verifica, ma **prima** di inserire le correzioni.

Nelle colonne finali:

- **Voto effettivo**: lascialo vuoto per usare il voto calcolato, oppure scrivi il voto che vuoi assegnare; `A` per un assente.
- **Data recupero**: per chi svolge la verifica in un altro giorno. Inserisci le sue correzioni nella stessa riga, togli l'eventuale `A` e scrivi la data: il voto conterà nel periodo della data di recupero.

### 3. Schede di feedback

1. Clicca su una cella della verifica.
2. **Verifiche → Genera schede**: si apre il link a un documento Google con una pagina per studente presente.
3. Rileggi e scrivi i commenti al posto del testo grigio *"Scrivi qui un commento…"*.
4. **Verifiche → Dividi schede in PDF**: nella cartella *"… (PDF)"* trovi un PDF per studente. I commenti lasciati vuoti non compaiono.

### 4. Invio via email (facoltativo)

1. Compila la colonna **Email** del foglio *Studenti* (indirizzi istituzionali).
2. Clicca su una cella della verifica e lancia **Verifiche → Invia schede via email**.
3. Con **modalità prova** attiva partono solo 3 email, tutte al tuo indirizzo: controlla testo e allegati.
4. Scrivi `no` in *Email: modalità prova* e rilancia: ogni studente riceve solo la propria scheda.

Ogni invio viene registrato nel foglio **Invii email**: rilanciando il comando (per esempio dopo un recupero) partono solo le email mancanti. Per rimandare una scheda, cancella la riga dello studente nel registro.

**Orario di invio.** Le email agli studenti partono solo nella fascia indicata in *Configurazione* (di default dal lunedì al venerdì, dalle 7 alle 17, saltando i giorni esclusi). Se lanci l'invio fuori fascia, la finestra di conferma propone tre scelte:

- **Sì** → le email vanno **in coda** e partono da sole all'inizio della prima fascia utile, anche a computer spento (Google garantisce l'orario con una tolleranza di circa 15 minuti);
- **No** → partono subito comunque;
- **Annulla** → non succede nulla.

Le email in coda compaiono nel registro con esito *In coda* e l'orario previsto; quando partono, l'esito diventa *Inviata*. All'invio viene allegato il PDF più recente: se nel frattempo rigeneri le schede, parte la versione corretta. Per inviarle subito: **Verifiche → Invia ora le email in coda**; per svuotare la coda: **Verifiche → Annulla invii programmati**. Le email di prova partono sempre subito.

### 5. Mappe e scrutini

- **Aggiorna mappe obiettivi**: per ogni materia, la percentuale di riuscita di ogni studente su ogni abilità e su ogni competenza, calcolata su tutte le verifiche (pesata con i punti). Verde, giallo e rosso seguono le soglie di *Configurazione*.
- **Aggiorna scrutini**: per ogni materia e periodo, i voti (verifiche + *Altri voti*), il numero di valutazioni e di scritti, le assenze alle verifiche, la media e la proposta di voto (intera, mai sotto il voto minimo in pagella). In arancione chi ha meno valutazioni del minimo.

Le proposte sono un **aiuto alla decisione**: il voto finale resta del docente e del Consiglio di classe.

---

## Le funzionalità in dettaglio

### Punteggi e voto

Per ogni studente la tabella della verifica calcola:

| Colonna | Come si ottiene |
|---|---|
| **Totale** | Con le *quote*: somma di (quota × punti massimi) di ogni sottopunto. Con i *punti*: somma dei punti inseriti. |
| **Su 20** | Totale ÷ punti massimi **dello studente** × 20. Il massimo dello studente esclude i sottopunti segnati con `x`. |
| **Voto calcolato** | *Su 20* arrotondato all'intero più vicino e convertito con la colonna della materia nel foglio *Griglia*. |
| **Voto effettivo** | Lo scrivi tu, solo se vuoi un voto diverso da quello calcolato (o `A` per un assente). Quando c'è, è questo il voto usato da schede e scrutini. |
| **Data recupero** | Per chi ha svolto la verifica in un altro giorno. |

Esempio: verifica da 10 punti, studente con un sottopunto da 1,5 punti dispensato (`x`) e 5,75 punti ottenuti. Il suo massimo è 8,5, quindi *Su 20* = 5,75 ÷ 8,5 × 20 = 13,5 → arrotondato a 14 → voto 7 con la griglia predefinita.

**Quote o punti?** I due modi danno lo stesso voto. Le *quote* separano il giudizio ("quanto è risolto questo sottopunto?") dal peso, che puoi cambiare anche dopo la correzione; i *punti* sono comodi se sul compito scrivi già i punti di ogni esercizio. Scegli la modalità predefinita in *Configurazione* (per la classe o per materia) e, per un'eccezione, cambia il menu nella riga della data **prima** di correggere.

### Casi particolari degli studenti

| Situazione | Cosa scrivere | Effetto |
|---|---|---|
| Sottopunto non svolto o sbagliato | `0` | Conta come zero. |
| Studente assente | riga vuota (e, se vuoi, `A` nel voto effettivo) | Nessun voto; negli scrutini conta come assenza alla verifica. |
| Dispensa da un sottopunto (PEP, PDP) | `x` nella cella del sottopunto | Il sottopunto non conta né nei punti né nel massimo; nella scheda non compare. |
| PEI differenziato | percorso *PEI differenziato* nel foglio *Studenti* | Lo studente non compare nelle nuove verifiche; i suoi voti si inseriscono in *Altri voti*. |
| Verifica recuperata in un altro giorno | correzioni nella stessa riga + data in *Data recupero* (togli l'eventuale `A`) | Il voto conta nel periodo della data di recupero; negli scrutini resta l'assenza alla data fissata. |
| Voto diverso da quello calcolato | voto in *Voto effettivo* | Schede e scrutini usano il voto effettivo. |

### Statistiche della verifica

Sotto ogni verifica:

- **% riuscita** di ogni sottopunto: media delle quote (o dei punti divisi per il massimo) degli studenti presenti. Un valore basso indica un esercizio andato male a tutta la classe. Sotto la colonna *Totale*, la riuscita complessiva della verifica.
- **Media** di totale, punteggio in ventesimi, voto calcolato e voto effettivo.
- **Insufficienti**: numero di voti sotto la soglia di sufficienza.

I colori aiutano a leggere la tabella: rosso per i sottopunti sotto la *quota da recuperare*, grigio per le dispense, verde/giallo/rosso per i voti.

### Le schede di feedback

Ogni scheda occupa una pagina A4 (o più, se la verifica è lunga) ed è fatta così:

```
┌───────────────────────────────────────────────────────────────┐
│ ROSSI MARIO                                                   │
│ Fisica · Verifica del 05/11/2026          Punteggio 13,5/20   │
│                                                  Voto 6,5     │
├───────────────────────────────────────────────────────────────┤
│ ✗ Da recuperare                                               │
│ Competenza │ Es. │ Cosa era richiesto                 │ Punti  │
│ Problemi   │ 2a  │ Temperatura di equilibrio…         │ 0/1,5  │
│            │     │ Applicare il bilancio energetico — │        │
│            │     │ lo riprenderemo insieme in classe  │        │
│ ~ Da consolidare  …                                           │
│ ✓ Raggiunto       …                                           │
├───────────────────────────────────────────────────────────────┤
│ Commento del docente                                          │
│ Legenda e griglia di valutazione (col punteggio evidenziato)  │
└───────────────────────────────────────────────────────────────┘
```

- Gli esercizi sono divisi per **esito**: *da recuperare* (quota sotto la soglia *Quota da recuperare*, 0,5), *da consolidare*, *raggiunto* (dalla *Quota obiettivo raggiunto*, 0,75, in su).
- Dentro ogni sezione le righe sono ordinate per **competenza**, nell'ordine del foglio *Obiettivi*.
- Sotto ogni richiesta compare in piccolo l'**abilità** verificata.
- La nota **"lo riprenderemo insieme in classe"** compare quando un sottopunto è andato male a gran parte della classe (riuscita media sotto la *Quota da recuperare*): lo studente capisce che non è una lacuna solo sua.
- I sottopunti **dispensati** non compaiono.
- In fondo, la **griglia di valutazione** con il punteggio dello studente evidenziato, per rendere esplicito come si arriva al voto.

Il documento unico serve a rivedere le schede e scrivere i commenti; *Dividi schede in PDF* produce poi un file per studente (con nome *Cognome Nome.pdf*) e toglie i commenti lasciati vuoti. Rigenerando le schede si crea un nuovo documento (il collegamento nella riga della data punta sempre all'ultimo); rigenerando i PDF, quelli con lo stesso nome vengono sostituiti.

### Le mappe degli obiettivi

Il foglio *Mappa MAT* (uno per materia) contiene due tabelle, calcolate su **tutte** le verifiche della materia. Un esempio:

| Studente | CAL | EQU | MOD | … |
|---|---|---|---|---|
| Bianchi Giulia | 🟩 95% | 🟩 100% | 🟩 100% | |
| Romano Alice | 🟥 25% | 🟥 25% | 🟥 25% | |
| **Classe** | 🟨 70% | 🟩 78% | 🟨 64% | |

- **Per abilità** (prima tabella) e **per competenza** (seconda tabella, che somma le abilità della stessa competenza).
- Ogni valore è la **media delle quote pesata con i punti**: un sottopunto da 3 punti conta più di uno da 1. Le dispense non entrano nel calcolo.
- Le **righe** mostrano su cosa deve lavorare ogni studente; le **colonne** e la riga *Classe* mostrano cosa riprendere con tutti.
- Passando il mouse sul codice di un'abilità ne compare la descrizione.

La mappa si rigenera ogni volta che lanci il comando: non modificarla a mano.

### Gli scrutini

Il foglio *Scrutini* ha, per ogni materia, una riga per studente e queste colonne, ripetute per il primo e il secondo periodo (diviso dalla data *Fine primo periodo*):

| Colonna | Contenuto |
|---|---|
| **Voti** | Elenco dei voti del periodo (verifiche e *Altri voti*); orali e prove pratiche sono segnati con l'iniziale del tipo, per esempio `7 (O)`. |
| **N** | Numero di valutazioni. In arancione se è sotto il *Min valutazioni* della materia. |
| **Scritti** | Numero di valutazioni scritte. In arancione se è sotto il minimo *di cui scritte*. |
| **Assenze verifiche** | Verifiche a cui lo studente era assente nella data fissata, anche se poi recuperate. |
| **Media** | Media semplice dei voti del periodo. |
| **Proposta** | Media arrotondata all'intero, mai sotto il *Voto minimo in pagella*. In rosso se insufficiente. |

L'ultima colonna riporta la media dell'intero anno. Gli studenti con PEI differenziato compaiono con il percorso indicato accanto al nome, con i voti inseriti in *Altri voti*.

### Invio delle email

- **Una email per studente**, con il suo PDF allegato; oggetto e testo da *Configurazione*, con i segnaposto `{materia}`, `{data}` (la data di recupero per chi ha recuperato) e `{studente}`.
- **Modalità prova** (attiva di default): al massimo 3 email, tutte al tuo indirizzo, con il destinatario vero indicato nell'oggetto.
- **Registro**: ogni invio finisce nel foglio *Invii email* con data e ora, destinatario ed esito (*Inviata*, *Prova*, *In coda*, *Annullata* o *Errore*). Chi ha già ricevuto la scheda di una verifica non la riceve una seconda volta.
- **Fascia oraria**: fuori dai giorni e dagli orari indicati in *Configurazione* le email vanno in coda e partono da sole all'inizio della fascia utile successiva, saltando i giorni esclusi. Il riepilogo prima dell'invio segnala studenti senza indirizzo valido e studenti corretti ma senza PDF.

---

## Griglia di valutazione

Il foglio **Griglia** ha una riga per ogni punteggio in ventesimi (0–20) e una colonna di voti per ogni materia:

| Punti /20 | Matematica | Fisica |
|---|---|---|
| 0 | 3 | 3 |
| … | … | … |
| 11 | 6 | 6 |
| … | … | … |
| 20 | 10 | 10 |

Il punteggio di ogni studente viene riportato in ventesimi (*punti ottenuti / punti massimi × 20*), **arrotondato all'intero più vicino** e convertito con la griglia. Puoi modificare i voti liberamente; la griglia viene stampata anche in fondo a ogni scheda, con evidenziato il punteggio dello studente.

La griglia predefinita ha la sufficienza a 11/20 (55%): adattala ai criteri del tuo dipartimento.

---

## Abilità e competenze

Il foglio **Obiettivi** ha quattro colonne:

| Materia | Codice | Abilità | Competenza |
|---|---|---|---|
| Fisica | BIL | Applicare il bilancio energetico a scambi termici e cambiamenti di stato | F2 Problemi |

- Il **codice** è quello che scegli nella riga *Obiettivo* di ogni verifica. Usa gli stessi codici in tutte le verifiche dell'anno e **non cambiare un codice già usato**, altrimenti la mappa lo tratta come un'abilità diversa.
- La **competenza** raggruppa le abilità nelle schede e nella seconda tabella della mappa.

Nella cartella [`obiettivi/`](obiettivi/) trovi un esempio per il **primo anno di liceo scientifico** (matematica e fisica), basato sulle Linee guida provinciali del Trentino: apri il file `.tsv`, copia tutto e incollalo nella cella **A1** del foglio *Obiettivi*. Adattalo alla tua programmazione: per classi di anni diversi serve un elenco diverso.

---

## Privacy e dati personali

Lo script lavora solo con i dati del tuo Foglio, nel tuo account Google. Alcune buone pratiche:

- Usa l'**account istituzionale** della scuola, non un account personale, sia per i file sia per l'invio delle email.
- Tieni nel foglio *Studenti* solo i dati che ti servono. Il percorso personalizzato (PEP, PDP, PEI) è un dato delicato: non condividere il file se non è necessario.
- Le schede e i PDF contengono nome, risultati e commenti di **un solo studente**; i sottopunti da cui uno studente è dispensato non vengono mostrati.
- Le email partono **una per studente**, mai con più destinatari.
- Verifica le regole della tua scuola sui canali di comunicazione con studenti e famiglie.

---

## Problemi comuni

**Il menu *Verifiche* non compare.**
Ricarica la pagina del Foglio. Se ancora non compare, controlla in *Estensioni → Apps Script* che ci sia la funzione `onOpen` (file `Avvio.gs` o `Codice_classe_libreria.gs`).

**Compare `#ERROR!` nelle formule.**
Lo script scrive le formule con il punto e virgola come separatore, come richiesto dai Fogli in italiano. Controlla in **File → Impostazioni → Impostazioni internazionali** che sia selezionata **Italia**.

**"Spostati su un foglio di verifiche…"**
Il nome del foglio deve coincidere esattamente con quello della colonna *Foglio* nella tabella delle materie in *Configurazione*.

**"Clicca su una cella della verifica…"**
I comandi *Genera schede*, *Dividi schede* e *Invia schede* lavorano sulla verifica in cui si trova la cella selezionata: clicca per esempio sulla data.

**Una verifica non entra nelle mappe o negli scrutini.**
Lo script la riconosce dalle etichette (*Cognome e nome*, *Richiesta*, *Obiettivo*, *Punti massimi*, *Totale*). Se sono state modificate o se ci sono righe inserite dentro la verifica, non viene letta. Le verifiche fatte con altri strumenti si possono inserire come voti in *Altri voti*.

**"Tempo quasi esaurito: rilancia il comando".**
Google limita ogni esecuzione a 6 minuti. Rilancia lo stesso comando: riprende da dove si era fermato.

**Errore di autorizzazione su `MailApp` o `ScriptApp` (metodo B).**
Apri il progetto del file di classe, rilancia un comando qualsiasi e accetta le nuove autorizzazioni richieste. Gli invii programmati usano un *attivatore* (Estensioni → Apps Script → Attivatori): per questo, con il metodo B, il file di classe deve contenere la funzione `inviaCodaEmail` presente in `Codice_classe_libreria.gs`.

**Le email programmate non partono.**
Usa **Verifiche → Invia ora le email in coda**. Per capire la causa, controlla in *Estensioni → Apps Script → Esecuzioni* eventuali errori di `inviaCodaEmail`. Rilanciando *Invia schede via email* sulla stessa verifica, l'attivatore della coda viene comunque ricontrollato.

Per segnalare un problema o proporre un miglioramento apri una **Issue** su GitHub.

---

## Struttura del repository

```
├── README.md
├── LICENSE                             Licenza Pubblica dell'Unione Europea (EUPL) v. 1.2
├── src/
│   ├── Verifiche.gs                    tutto il codice
│   ├── Avvio.gs                        menu, per il metodo A
│   ├── Codice_classe_libreria.gs       menu e collegamenti, per il metodo B
│   └── appsscript.json                 manifest (per chi usa clasp)
├── esempio/
│   └── Esempio_classe.xlsx             classe fittizia con due verifiche
└── obiettivi/
    └── liceo_scientifico_primo_anno.tsv
```

---

## Licenza

Copyright (c) 2026 Alessandro Ferrarini.

Questo progetto (codice, documentazione, Foglio di esempio ed elenchi di obiettivi) è distribuito con la **[Licenza Pubblica dell'Unione Europea (EUPL) v. 1.2](LICENSE)**, una licenza open source approvata dalla Open Source Initiative e redatta dalla Commissione europea.

In breve (il testo che vale è quello della licenza):

- ✅ puoi **usare** il progetto per qualsiasi scopo, a scuola o altrove;
- ✅ puoi **copiarlo, modificarlo e condividerlo**;
- 🔁 se **distribuisci una versione modificata**, devi farlo con la stessa licenza EUPL (o con una licenza compatibile indicata nella licenza stessa) e renderne disponibile il codice sorgente: nessuno può prendere il progetto e chiuderlo in un prodotto proprietario;
- 📌 devi mantenere le indicazioni di copyright e di licenza;
- ⚠️ il progetto è fornito **"così com'è"**, senza garanzie: verifica sempre voti e calcoli prima di usarli in modo ufficiale.

Il testo nel file [`LICENSE`](LICENSE) è la versione inglese; la EUPL ha **valore identico in tutte le lingue ufficiali dell'UE**, italiano compreso. La versione italiana si trova sul sito della Commissione europea: [EUPL 1.2 – testi ufficiali](https://interoperable-europe.ec.europa.eu/collection/eupl/eupl-text-eupl-12).

Essendo una licenza open source riconosciuta, la EUPL è compatibile con il riuso del software nella Pubblica Amministrazione previsto dalle linee guida AgID.
