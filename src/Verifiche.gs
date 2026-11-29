// Verifiche – valutazione e feedback in Fogli Google
// Copyright (c) 2026 Alessandro Ferrarini
// SPDX-License-Identifier: EUPL-1.2
// Distribuito con la Licenza Pubblica dell'Unione Europea (EUPL) v. 1.2: vedi il file LICENSE.

/**
 * LIBRERIA "VERIFICHE"
 * Valutazione delle verifiche, mappa degli obiettivi, schede di feedback e riepilogo scrutini.
 *
 * Il codice vive solo qui; ogni file di classe contiene poche righe che chiamano
 * le funzioni pubbliche (vedi Codice_classe.gs).
 *
 * Fogli del file di classe
 *   Studenti        colonna A = numero, colonna B = cognome e nome, colonna "Percorso"
 *                   (PEI equipollente, PEI differenziato, PEP, PDP); le altre colonne sono ignorate
 *   Verifiche MAT…  fogli delle verifiche, dichiarati in Configurazione
 *   Configurazione  parametri e tabella delle materie            ┐
 *   Griglia         Punti /20 | <una colonna per materia>        │ creati da
 *   Obiettivi       Materia | Codice | Abilità | Competenza   │ "Prepara file classe"
 *   Altri voti      Data | Materia | Tipo | Studente | Voto | Note ┘
 *   Mappa <sigla>, Scrutini   generati dal menu
 *   Invii email     registro delle schede inviate (creato al primo invio)
 *
 * Nelle celle dei sottopunti, a scelta per ogni verifica (menu a tendina nella riga della data,
 * predefinito dalla colonna "Inserimento punteggi" della materia o, se vuota, dal parametro
 * "Inserimento punteggi" della classe, in Configurazione):
 *   - quote: quota risolta 0 – 0,25 – 0,5 – 0,75 – 1
 *   - punti: punti ottenuti, da 0 al massimo del sottopunto
 * In entrambi i casi:
 * vuoto = assente; "x" = sottopunto da cui lo studente è dispensato (PEP/PDP).
 * Gli studenti con PEI differenziato non compaiono nelle verifiche.
 * Chi recupera la verifica in un altro giorno ha la data nella colonna "Data recupero"
 * (a destra del voto effettivo): conta per quel giorno negli scrutini e nelle schede.
 *
 * Funzioni pubbliche: creaMenuVerifiche, preparaFile, nuovaVerifica, generaSchede,
 * dividiSchede, inviaSchede, inviaOraCoda, annullaInviiProgrammati, inviaCodaEmail (chiamata dall'attivatore
 * degli invii programmati), aggiornaMappe, aggiornaScrutini. Le funzioni che finiscono con "_"
 * sono private della libreria.
 */

const VRF = {
  F_STUDENTI: 'Studenti',
  F_CONFIG: 'Configurazione',
  F_GRIGLIA: 'Griglia',
  F_OBIETTIVI: 'Obiettivi',
  F_ALTRI: 'Altri voti',
  F_SCRUTINI: 'Scrutini',
  F_INVII: 'Invii email',
  SEGNAPOSTO_COMMENTO: 'Scrivi qui un commento (se lasci questo testo, il commento non comparirà nel PDF).',
  PROVA_MAX: 3,               // email inviate al docente in modalità prova
  ESITO_INVIATA: 'Inviata',
  ESITO_PROVA: 'Prova',
  ESITO_CODA: 'In coda',
  ESITO_ANNULLATA: 'Annullata',
  FUNZIONE_CODA: 'inviaCodaEmail',   // funzione chiamata dall'attivatore (deve esistere nel file di classe)
  // Parametri dell'invio via email (aggiunti a Configurazione da "Prepara file classe")
  // Segnaposto: {materia}, {data}, {studente}
  // Parametri aggiunti a Configurazione da "Prepara file classe" se mancano
  PARAMETRI_GENERALI: [
    ['Inserimento punteggi', 'quote 0–1'],     // oppure "punti"
  ],
  PARAMETRI_EMAIL: [
    ['Colonna email', 'Email'],
    ['Oggetto email', 'Scheda di feedback – verifica di {materia} del {data}'],
    ['Testo email', 'Ciao,\nin allegato trovi la tua scheda di feedback sulla verifica di {materia} ' +
      'del {data}: indica gli obiettivi raggiunti e quelli su cui lavorare.\n\nBuon lavoro!'],
    ['Email: modalità prova', 'sì'],
    // Fascia oraria: fuori da questa, le email vanno in coda fino alla prossima fascia utile
    ['Email: giorni di invio', 'lun-ven'],
    ['Email: dalle ore', 7],
    ['Email: alle ore', 17],
    ['Email: giorni esclusi', '',
      'Festività e vacanze in cui non inviare: date gg/mm/aaaa separate da ";", ' +
      'intervalli con "-". Esempio: 08/12/2026; 23/12/2026 - 06/01/2027'],
  ],
  PREFISSO_MAPPA: 'Mappa ',
  INTEST_GRIGLIA: 'Punti /20',
  TIPI_VOTO: ['Scritto', 'Orale', 'Pratico'],
  // Percorsi personalizzati (regolamento provinciale BES, D.P.P. 17-124/Leg del 2008)
  PERCORSI: ['PEI equipollente', 'PEI differenziato', 'PEP', 'PDP'],
  MARCATORE_SCRUTINI: 'Foglio generato da Verifiche → Aggiorna scrutini',

  // Valori iniziali, modificabili poi nei fogli del file di classe
  GRIGLIA_DEFAULT: [3, 3.5, 3.5, 4, 4, 4.5, 4.5, 5, 5, 5.5, 5.5,
                    6, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10],
  MATERIE_DEFAULT: [
    // Foglio, Materia, Sigla, Colonna griglia, Min valutazioni, di cui scritte
    ['Verifiche MAT', 'Matematica', 'MAT', 'Matematica', 3, 2],
    ['Verifiche FIS', 'Fisica', 'FIS', 'Fisica', 2, 0],
  ],
};

const VRF_ETI = {
  N: 'N',
  NOME: 'Cognome e nome',
  RICHIESTA: 'Richiesta',
  OBIETTIVO: 'Obiettivo',
  MAX: 'Punti massimi',
  TOT: 'Totale',
  ESONERO: 'x',
  MOD_QUOTE: 'Inserimento: quote 0–1',
  MOD_PUNTI: 'Inserimento: punti',
  C_MODALITA: 4,            // colonna (D) della riga della data con la modalità della verifica
  RECUPERO: 'Data recupero',
};

/* ================================================================== */
/*  Menu                                                               */
/* ================================================================== */

function creaMenuVerifiche() {
  SpreadsheetApp.getUi()
    .createMenu('Verifiche')
    .addItem('Nuova verifica', 'nuovaVerifica')
    .addSeparator()
    .addItem('Genera schede (verifica selezionata)', 'generaSchede')
    .addItem('Dividi schede in PDF (verifica selezionata)', 'dividiSchede')
    .addItem('Invia schede via email (verifica selezionata)', 'inviaSchede')
    .addItem('Invia ora le email in coda', 'inviaOraCoda')
    .addItem('Annulla invii programmati', 'annullaInviiProgrammati')
    .addSeparator()
    .addItem('Aggiorna mappe obiettivi', 'aggiornaMappe')
    .addItem('Aggiorna scrutini', 'aggiornaScrutini')
    .addSeparator()
    .addItem('Prepara file classe', 'preparaFile')
    .addToUi();
}

/* ================================================================== */
/*  Preparazione del file di classe                                    */
/* ================================================================== */

/** Crea (o completa) i fogli di servizio. Si può rilanciare senza perdere dati. */
function preparaFile() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(VRF.F_STUDENTI)) {
    ui.alert('Manca il foglio "' + VRF.F_STUDENTI + '" (colonna A numero, colonna B cognome e nome).');
    return;
  }
  const fatti = [];

  if (!ss.getSheetByName(VRF.F_CONFIG)) {
    const fine = chiediData_(ui, 'Fine del primo periodo',
      'Data di fine del primo periodo valutativo (GG/MM/AAAA).', false);
    if (!fine) return;
    creaConfigurazione_(ss, fine);
    fatti.push('Configurazione');
  }
  if (aggiungiParametriMancanti_(ss)) fatti.push('nuovi parametri in Configurazione');
  if (aggiungiColonnaMaterie_(ss)) fatti.push('colonna "Inserimento punteggi" nelle materie');
  const cfg = leggiConfig_(ss, ui);
  if (!cfg) return;

  const g = preparaGriglia_(ss, ui, cfg);
  if (g) fatti.push(g);

  if (preparaColonnaPercorso_(ss, cfg)) fatti.push('colonna "' + cfg.colonnaPercorso + '" in Studenti');
  if (aggiungiColonnaStudenti_(ss, cfg.colonnaEmail,
      SpreadsheetApp.newDataValidation().requireTextIsEmail().setAllowInvalid(true)
        .setHelpText('Indirizzo email istituzionale dello studente').build())) {
    fatti.push('colonna "' + cfg.colonnaEmail + '" in Studenti');
  }

  const shObj = ss.getSheetByName(VRF.F_OBIETTIVI);
  if (!shObj) {
    const sh = ss.insertSheet(VRF.F_OBIETTIVI, ss.getNumSheets());
    sh.getRange(1, 1, 1, 4).setValues([['Materia', 'Codice', 'Abilità', 'Competenza']])
      .setFontWeight('bold');
    sh.setFrozenRows(1);
    fatti.push('Obiettivi (vuoto: incolla l\'elenco delle abilità)');
  } else if (String(shObj.getRange(1, 4).getValue()).trim() === '') {
    shObj.getRange(1, 4).setValue('Competenza').setFontWeight('bold');
    fatti.push('colonna "Competenza" in Obiettivi');
  }
  aggiornaValidazioneObiettivi_(ss, cfg);

  if (preparaAltriVoti_(ss, cfg)) fatti.push('Altri voti');

  ui.alert('File di classe pronto',
    (fatti.length ? 'Creati o aggiornati: ' + fatti.join(', ') + '.' : 'Era già tutto pronto.') +
    '\n\nControlla il foglio "Configurazione": la tabella delle materie deve elencare ' +
    'esattamente i fogli delle verifiche di questa classe.',
    ui.ButtonSet.OK);
}

function creaConfigurazione_(ss, finePrimo) {
  const sh = ss.insertSheet(VRF.F_CONFIG, ss.getNumSheets());
  const parametri = [
    ['Parametro', 'Valore'],
    ['Fine primo periodo', finePrimo],
    ['Soglia sufficienza', 6],
    ['Soglia buono', 8],
    ['Quota obiettivo raggiunto', 0.75],
    ['Quota da recuperare', 0.5],
    ['Voto minimo in pagella', 4],
    ['Cartella schede', 'Schede verifiche'],
    ['Colonna percorso', 'Percorso'],
    ['Escludi dalle verifiche se', 'PEI differenziato'],
  ];
  sh.getRange(1, 1, parametri.length, 2).setValues(parametri);
  sh.getRange(2, 2).setNumberFormat('dd/mm/yyyy');
  sh.getRange(1, 1, 1, 2).setFontWeight('bold');

  let materie = VRF.MATERIE_DEFAULT.filter(m => ss.getSheetByName(m[0]));
  if (materie.length === 0) materie = VRF.MATERIE_DEFAULT;
  const r = parametri.length + 2;
  const tabella = [['Foglio', 'Materia', 'Sigla', 'Colonna griglia', 'Min valutazioni', 'di cui scritte',
    'Inserimento punteggi']].concat(materie.map(m => m.concat([''])));
  sh.getRange(r, 1, tabella.length, 7).setValues(tabella);
  sh.getRange(r, 1, 1, 7).setFontWeight('bold');
  sh.autoResizeColumns(1, 7);
}

/** Crea la griglia verticale, aggiunge le colonne mancanti o converte quella orizzontale. */
function preparaGriglia_(ss, ui, cfg) {
  const colonne = [...new Set(cfg.materie.map(m => m.griglia))];
  const sh = ss.getSheetByName(VRF.F_GRIGLIA);

  const scriviVerticale = (foglio, punti, voti) => {
    const righe = punti.map((p, k) => [p].concat(colonne.map(() => voti[k])));
    foglio.getRange(1, 1, righe.length + 1, colonne.length + 1)
      .setValues([[VRF.INTEST_GRIGLIA, ...colonne]].concat(righe));
    foglio.getRange(1, 1, 1, colonne.length + 1).setFontWeight('bold');
    foglio.setFrozenRows(1);
  };

  if (!sh) {
    const nuovo = ss.insertSheet(VRF.F_GRIGLIA, ss.getNumSheets());
    scriviVerticale(nuovo, VRF.GRIGLIA_DEFAULT.map((_, i) => i), VRF.GRIGLIA_DEFAULT);
    return 'Griglia';
  }

  const v = sh.getDataRange().getValues();

  // Formato già verticale: aggiunge solo le colonne delle materie mancanti
  if (String(v[0][0]).trim() === VRF.INTEST_GRIGLIA) {
    const intest = v[0].map(x => String(x).trim());
    const mancanti = colonne.filter(c => !intest.includes(c));
    if (mancanti.length === 0) return '';
    const base = v.slice(1).map(r => [r[1]]);
    mancanti.forEach((c, k) => {
      sh.getRange(1, intest.length + k + 1, v.length, 1).setValues([[c]].concat(base));
    });
    return 'Griglia (aggiunte colonne ' + mancanti.join(', ') + ')';
  }

  // Formato orizzontale: riga 1 punti, riga 2 voti
  if (v.length >= 2 && v[0].slice(1).some(isNum_) && v[1].slice(1).some(isNum_)) {
    const risposta = ui.alert('Converto la griglia?',
      'Il foglio "Griglia" è in orizzontale. Lo riscrivo in verticale con una colonna per materia ' +
      '(' + colonne.join(', ') + '), tutte con i voti attuali. La formattazione attuale andrà persa.',
      ui.ButtonSet.YES_NO);
    if (risposta !== ui.Button.YES) return '';
    const punti = [], voti = [];
    v[0].slice(1).forEach((p, k) => {
      if (isNum_(p) && isNum_(v[1][k + 1])) { punti.push(p); voti.push(v[1][k + 1]); }
    });
    sh.getBandings().forEach(b => b.remove());
    sh.setConditionalFormatRules([]);
    sh.clear();
    scriviVerticale(sh, punti, voti);
    return 'Griglia (convertita in verticale)';
  }

  ui.alert('Non riconosco il formato del foglio "Griglia". Rinominalo e rilancia "Prepara file classe".');
  return '';
}

/** Aggiunge in fondo al foglio Studenti la colonna del percorso, se manca. */
function preparaColonnaPercorso_(ss, cfg) {
  return aggiungiColonnaStudenti_(ss, cfg.colonnaPercorso,
    SpreadsheetApp.newDataValidation().requireValueInList(VRF.PERCORSI, true).setAllowInvalid(true).build());
}

/** Aggiunge in fondo al foglio Studenti una colonna con intestazione e validazione, se manca. */
function aggiungiColonnaStudenti_(ss, nome, validazione) {
  const sh = ss.getSheetByName(VRF.F_STUDENTI);
  const intest = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0]
    .map(x => String(x).trim().toLowerCase());
  if (intest.includes(nome.toLowerCase())) return false;
  const col = sh.getLastColumn() + 1;
  if (sh.getMaxColumns() < col) sh.insertColumnsAfter(sh.getMaxColumns(), 1);
  sh.getRange(1, col).setValue(nome).setFontWeight('bold');
  if (validazione) sh.getRange(2, col, sh.getMaxRows() - 1, 1).setDataValidation(validazione);
  return true;
}

/** Aggiunge l'intestazione "Inserimento punteggi" (colonna G) alla tabella delle materie, se manca. */
function aggiungiColonnaMaterie_(ss) {
  const sh = ss.getSheetByName(VRF.F_CONFIG);
  if (!sh) return false;
  const v = sh.getDataRange().getValues();
  const h = v.findIndex(r => String(r[0]).trim() === 'Foglio');
  if (h < 0 || (v[h].length > 6 && String(v[h][6]).trim() !== '')) return false;
  sh.getRange(h + 1, 7).setValue('Inserimento punteggi').setFontWeight('bold');
  return true;
}

/** Aggiunge in fondo ai parametri di Configurazione quelli mancanti. */
function aggiungiParametriMancanti_(ss) {
  const sh = ss.getSheetByName(VRF.F_CONFIG);
  if (!sh) return false;
  const v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues();
  let fine = 1;                                   // ultima riga (base 1) dei parametri
  while (fine < v.length && String(v[fine][0]).trim() !== '') fine++;
  const presenti = v.slice(1, fine).map(r => String(r[0]).trim());
  const mancanti = VRF.PARAMETRI_GENERALI.concat(VRF.PARAMETRI_EMAIL)
    .filter(p => !presenti.includes(p[0]));
  if (mancanti.length === 0) return false;
  sh.insertRowsAfter(fine, mancanti.length);
  sh.getRange(fine + 1, 1, mancanti.length, 2).setValues(mancanti.map(p => [p[0], p[1]]));
  sh.getRange(fine + 1, 2, mancanti.length, 1).setWrap(true).setVerticalAlignment('top');
  mancanti.forEach((p, i) => { if (p[2]) sh.getRange(fine + 1 + i, 2).setNote(p[2]); });
  return true;
}

function aggiornaValidazioneObiettivi_(ss, cfg) {
  const sh = ss.getSheetByName(VRF.F_OBIETTIVI);
  if (!sh) return;
  sh.getRange(2, 1, sh.getMaxRows() - 1, 1).setDataValidation(
    SpreadsheetApp.newDataValidation()
      .requireValueInList(cfg.materie.map(m => m.materia), true).setAllowInvalid(false).build());
}

/** Crea il foglio "Altri voti" (o ne aggiorna i menu a tendina). Restituisce true se l'ha creato. */
function preparaAltriVoti_(ss, cfg) {
  let sh = ss.getSheetByName(VRF.F_ALTRI);
  const nuovo = !sh;
  if (nuovo) {
    sh = ss.insertSheet(VRF.F_ALTRI, ss.getNumSheets());
    sh.getRange(1, 1, 1, 6).setValues([['Data', 'Materia', 'Tipo', 'Studente', 'Voto', 'Note']])
      .setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(4, 200);
    sh.setColumnWidth(6, 300);
  }
  const n = sh.getMaxRows() - 1;
  const dv = () => SpreadsheetApp.newDataValidation();
  sh.getRange(2, 1, n, 1).setNumberFormat('dd/mm/yyyy')
    .setDataValidation(dv().requireDate().setAllowInvalid(false).build());
  sh.getRange(2, 2, n, 1).setDataValidation(
    dv().requireValueInList(cfg.materie.map(m => m.materia), true).setAllowInvalid(false).build());
  sh.getRange(2, 3, n, 1).setDataValidation(
    dv().requireValueInList(VRF.TIPI_VOTO, true).setAllowInvalid(false).build());
  sh.getRange(2, 4, n, 1).setDataValidation(
    dv().requireValueInRange(ss.getSheetByName(VRF.F_STUDENTI).getRange('B2:B'), true)
      .setAllowInvalid(false).build());
  sh.getRange(2, 5, n, 1).setDataValidation(
    dv().requireNumberBetween(1, 10).setAllowInvalid(false).build());
  return nuovo;
}

/* ================================================================== */
/*  Nuova verifica                                                     */
/* ================================================================== */

function nuovaVerifica() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = leggiConfig_(ss, ui);
  if (!cfg) return;

  const foglio = ss.getActiveSheet();
  const materia = materiaDiFoglio_(cfg, foglio.getName());
  if (!materia) {
    ui.alert('Spostati su un foglio di verifiche (' +
      cfg.materie.map(m => '"' + m.foglio + '"').join(', ') + ') e riprova.');
    return;
  }
  const griglia = infoGriglia_(ss, materia.griglia);
  if (!griglia) {
    ui.alert('Nel foglio "Griglia" manca la colonna "' + materia.griglia +
      '". Usa Verifiche → Prepara file classe.');
    return;
  }

  const tutti = leggiStudenti_(ss, ui, cfg);
  if (!tutti) return;
  const studenti = tutti.filter(s => !s.escluso);
  const esclusi = tutti.length - studenti.length;

  const data = chiediData_(ui, 'Data della verifica',
    'Formato GG/MM/AAAA. Lascia vuoto per usare la data di oggi.', true);
  if (!data) return;

  const struttura = chiediStruttura_(ui);
  if (!struttura) return;

  // Modalità: quella della materia se indicata, altrimenti quella della classe.
  // Per un'eccezione si cambia il menu a tendina nella riga della data, prima di correggere.
  const modalitaPunti = materia.modalitaPunti === null ? cfg.modalitaPunti : materia.modalitaPunti;

  const riepilogo =
    'Materia: ' + materia.materia + '\n' +
    'Data: ' + formattaData_(data, ss) + '\n' +
    'Sottopunti: ' + struttura.etichette
      .map((e, i) => e + ' (' + numIt_(struttura.massimi[i]) + ')').join(', ') + '\n' +
    'Totale: ' + numIt_(struttura.totale) + ' punti\n' +
    'Punteggi: ' + (modalitaPunti ? 'punti ottenuti' : 'quote 0–1') +
      ' (si cambia dal menu nella riga della data)\n' +
    'Studenti: ' + studenti.length +
    (esclusi ? ' (' + esclusi + ' con ' + cfg.valoreEscluso + ' escluso/i)' : '');
  if (ui.alert('Confermi la nuova verifica?', riepilogo, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;

  const codici = obiettiviMateria_(ss, materia.materia).map(o => o.codice);
  scriviBlocco_(foglio, data, struttura, studenti, griglia, codici, cfg, modalitaPunti);
  ss.toast('Compila le righe "Richiesta" e "Obiettivo", poi inserisci le correzioni.',
    'Verifica creata', 8);
}

function scriviBlocco_(foglio, data, struttura, studenti, griglia, codici, cfg, modalitaPunti) {
  const n = struttura.etichette.length;
  const nS = studenti.length;

  const C_PRIMO = 3, C_ULTIMO = 2 + n;
  const C_TOT = 3 + n, C_20 = 4 + n, C_VC = 5 + n, C_VE = 6 + n, C_REC = 7 + n;
  const N_COL = C_REC;

  const ultima = foglio.getLastRow();
  const r0 = ultima === 0 ? 1 : ultima + 2;     // data
  const rIntest = r0 + 1, rRich = r0 + 2, rObj = r0 + 3, rMax = r0 + 4;
  const s1 = r0 + 5, s2 = s1 + nS - 1;
  const rRiusc = s2 + 2, rMedia = s2 + 3;

  // --- Valori statici -------------------------------------------------
  const vuota = () => new Array(N_COL).fill('');
  const conEtichetta = t => { const r = vuota(); r[1] = t; return r; };
  const valori = [];

  const rigaData = vuota();
  rigaData[0] = data;
  rigaData[1] = 'Verifica – ' + numIt_(struttura.totale) + ' punti';
  rigaData[VRF_ETI.C_MODALITA - 1] = modalitaPunti ? VRF_ETI.MOD_PUNTI : VRF_ETI.MOD_QUOTE;
  valori.push(rigaData);
  valori.push([VRF_ETI.N, VRF_ETI.NOME, ...struttura.etichette,
               VRF_ETI.TOT, 'Su 20', 'Voto calcolato', 'Voto effettivo', VRF_ETI.RECUPERO]);
  valori.push(conEtichetta(VRF_ETI.RICHIESTA));
  valori.push(conEtichetta(VRF_ETI.OBIETTIVO));
  const rigaMax = conEtichetta(VRF_ETI.MAX);
  struttura.massimi.forEach((m, i) => { rigaMax[C_PRIMO - 1 + i] = m; });
  rigaMax[C_20 - 1] = 20;
  valori.push(rigaMax);
  studenti.forEach(s => { const r = vuota(); r[0] = s.numero; r[1] = s.nome; valori.push(r); });
  valori.push(vuota());
  valori.push(conEtichetta('% riuscita'));
  valori.push(conEtichetta('Media'));
  valori.push(conEtichetta('Insufficienti (<' + cfg.sogliaSuff + ')'));

  // Pulisce formati e validazioni rimasti da contenuti cancellati in passato,
  // rende visibili eventuali colonne nascoste e scrive i valori
  // Il foglio deve avere abbastanza colonne e righe (un foglio nuovo ha solo A–Z)
  if (foglio.getMaxColumns() < N_COL) {
    foglio.insertColumnsAfter(foglio.getMaxColumns(), N_COL - foglio.getMaxColumns());
  }
  const ultimaRiga = r0 + valori.length - 1;
  if (foglio.getMaxRows() < ultimaRiga) {
    foglio.insertRowsAfter(foglio.getMaxRows(), ultimaRiga - foglio.getMaxRows());
  }
  const area = foglio.getRange(r0, 1, valori.length, N_COL);
  area.clearFormat();
  area.clearDataValidations();
  foglio.showColumns(1, N_COL);
  area.setValues(valori);
  foglio.getRange(s1, 1, nS, 1).setNumberFormat('0');

  // --- Formule (R1C1) -------------------------------------------------
  const sub = 'RC' + C_PRIMO + ':RC' + C_ULTIMO;
  const pesi = 'R' + rMax + 'C' + C_PRIMO + ':R' + rMax + 'C' + C_ULTIMO;

  foglio.getRange(rMax, C_TOT).setFormulaR1C1('=SUM(' + sub + ')');

  // Modalità della verifica (cella nella riga della data): punti o quote
  const modo = 'R' + r0 + 'C' + VRF_ETI.C_MODALITA;
  const inPunti = modo + '="' + VRF_ETI.MOD_PUNTI + '"';

  // Totale: punti → somma; quote → quote × punti massimi.
  // "x" e vuoti valgono 0; vuoto se lo studente è assente
  foglio.getRange(s1, C_TOT, nS, 1).setFormulaR1C1(
    '=IF(COUNT(' + sub + ')=0;"";IF(' + inPunti + ';SUMPRODUCT(IFERROR(' + sub + '*1;0));' +
    'SUMPRODUCT(IFERROR(' + sub + '*1;0);' + pesi + ')))');

  // Su 20: rispetto al massimo dello studente (esclusi i sottopunti con "x";
  // il confronto tra testi in Fogli non distingue maiuscole e minuscole)
  foglio.getRange(s1, C_20, nS, 1).setFormulaR1C1(
    '=IF(RC[-1]="";"";IFERROR(RC[-1]/SUMPRODUCT((' + sub + '<>"' + VRF_ETI.ESONERO + '")*' +
    pesi + ')*20;""))');

  // Voto dalla griglia della materia, arrotondando al punto più vicino
  foglio.getRange(s1, C_VC, nS, 1).setFormulaR1C1(
    '=IF(RC[-1]="";"";VLOOKUP(ROUND(RC[-1];0);' + griglia.rif + ';' + griglia.indice + ';TRUE))');

  // Statistiche: ogni riga è scritta solo sulle colonne che hanno una formula
  // (una formula vuota "" in setFormulasR1C1 produce #ERROR!)
  const colonna = c => 'R' + s1 + 'C' + c + ':R' + s2 + 'C' + c;
  const intervallo = (da, a) => Array.from({ length: a - da + 1 }, (_, k) => da + k);

  foglio.getRange(rRiusc, C_PRIMO, 1, n).setFormulasR1C1([
    intervallo(C_PRIMO, C_ULTIMO).map(c => '=IFERROR(AVERAGE(' + colonna(c) + ')/IF(' + inPunti +
      ';R' + rMax + 'C' + c + ';1);"")')]);
  foglio.getRange(rRiusc, C_TOT).setFormulaR1C1(
    '=IFERROR(AVERAGE(' + colonna(C_20) + ')/20;"")');
  foglio.getRange(rMedia, C_TOT, 1, C_VE - C_TOT + 1).setFormulasR1C1([
    intervallo(C_TOT, C_VE).map(c => '=IFERROR(AVERAGE(' + colonna(c) + ');"")')]);
  foglio.getRange(rMedia + 1, C_VC, 1, 2).setFormulasR1C1([
    intervallo(C_VC, C_VE).map(c => '=COUNTIF(' + colonna(c) + ';"<"&' + frazione_(cfg.sogliaSuff) + ')')]);

  // --- Formattazione --------------------------------------------------
  foglio.getRange(r0, 1).setNumberFormat('dd/mm/yyyy');
  foglio.getRange(r0, 1, 1, 2).setFontWeight('bold').setBackground('#bdbdbd');
  foglio.getRange(rIntest, 1, 1, N_COL).setFontWeight('bold');
  foglio.getRange(rRiusc, 2, 3, 1).setFontWeight('bold');
  foglio.getRange(rIntest, C_PRIMO, rMedia + 1 - rIntest + 1, N_COL - C_PRIMO + 1)
    .setHorizontalAlignment('center');
  foglio.getRange(rRich, 1, 1, N_COL).setFontStyle('italic').setFontSize(9)
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP).setHorizontalAlignment('left');
  foglio.getRange(rObj, 1, 1, N_COL).setFontSize(9);
  foglio.getRange(rMax, 1, 1, N_COL).setFontStyle('italic');
  foglio.getRange(s1, C_20, nS, 1).setNumberFormat('0.0');
  foglio.getRange(s1, C_VC, nS, 2).setNumberFormat('0.0#');
  foglio.getRange(rRiusc, C_PRIMO, 1, C_TOT - C_PRIMO + 1).setNumberFormat('0%');
  foglio.getRange(rMedia, C_TOT, 1, N_COL - C_TOT + 1).setNumberFormat('0.0#');
  foglio.getRange(rIntest, 1, s2 - rIntest + 1, N_COL)
    .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);

  // Riferimenti A1 per validazione e colori: cella in alto a sinistra (relativa),
  // massimo del sottopunto (riga fissa) e cella della modalità (fissa)
  const rangeQuote = foglio.getRange(s1, C_PRIMO, nS, n);
  const q = rangeQuote.getCell(1, 1).getA1Notation();
  const maxA1 = foglio.getRange(rMax, C_PRIMO).getA1Notation().replace(/(\d+)$/, '$$$1');
  const modoA1 = '$' + foglio.getRange(r0, VRF_ETI.C_MODALITA).getA1Notation().replace(/(\d+)$/, '$$$1');
  const limite = 'IF(' + modoA1 + '="' + VRF_ETI.MOD_PUNTI + '";' + maxA1 + ';1)';

  // Validazione: numero tra 0 e 1 (quote) o tra 0 e il massimo (punti), oppure "x"
  rangeQuote.setDataValidation(SpreadsheetApp.newDataValidation()
    .requireFormulaSatisfied('=OR(LOWER(' + q + ')="' + VRF_ETI.ESONERO + '";AND(ISNUMBER(' + q + ');' +
      q + '>=0;' + q + '<=' + limite + '))')
    .setAllowInvalid(false)
    .setHelpText('Quote: 0 – 0,25 – 0,5 – 0,75 – 1. Punti: da 0 al massimo del sottopunto ' +
      '(dipende dalla modalità nella riga della data). Vuoto = assente. ' +
      '"x" = studente dispensato da questo sottopunto (PEP/PDP).')
    .build());

  // Cella della modalità: menu a tendina, modificabile anche dopo
  foglio.getRange(r0, VRF_ETI.C_MODALITA)
    .setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList([VRF_ETI.MOD_QUOTE, VRF_ETI.MOD_PUNTI], true).setAllowInvalid(false).build())
    .setFontStyle('italic').setFontSize(9).setBackground('#efefef')
    .setNote('Come si inseriscono i punteggi dei sottopunti in questa verifica. ' +
      'Se la cambi dopo aver corretto, i valori già inseriti vanno convertiti a mano.');

  if (codici.length > 0) {
    foglio.getRange(rObj, C_PRIMO, 1, n).setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList(codici, true).setAllowInvalid(false).build());
  }

  // Colori
  const regole = foglio.getConditionalFormatRules();
  regole.push(
    regolaFormula_('=LOWER(' + q + ')="' + VRF_ETI.ESONERO + '"', '#d9d9d9', '#666666', rangeQuote),
    regolaFormula_('=AND(ISNUMBER(' + q + ');' + q + '/' + limite + '<' + frazione_(cfg.quotaRec) + ')',
      '#f4cccc', '#990000', rangeQuote));

  const rangeVoti = foglio.getRange(s1, C_VC, nS, 2);
  const v = rangeVoti.getCell(1, 1).getA1Notation();
  regole.push(
    // vale la prima regola soddisfatta
    regolaFormula_('=AND(ISNUMBER(' + v + ');' + v + '>=' + frazione_(cfg.sogliaBuono) + ')', '#d9ead3', '#38761d', rangeVoti),
    regolaFormula_('=AND(ISNUMBER(' + v + ');' + v + '>=' + frazione_(cfg.sogliaSuff) + ')', '#fff2cc', '#b45f06', rangeVoti),
    regolaFormula_('=AND(ISNUMBER(' + v + ');' + v + '<' + frazione_(cfg.sogliaSuff) + ')', '#f4cccc', '#990000', rangeVoti),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('A')
      .setBackground('#666666').setFontColor('#ffffff').setRanges([rangeVoti]).build());
  foglio.setConditionalFormatRules(regole);

  // Data di recupero: solo date valide
  foglio.getRange(s1, C_REC, nS, 1).setNumberFormat('dd/mm/yyyy')
    .setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false)
      .setHelpText('Data in cui lo studente ha svolto la verifica di recupero.').build());

  foglio.setFrozenColumns(2);
  foglio.setColumnWidths(C_PRIMO, n, 60);
  foglio.autoResizeColumns(1, 2);
  foglio.autoResizeColumns(C_TOT, 5);

  foglio.activate();
  foglio.getRange(rRich, C_PRIMO).activate();
}

/* ================================================================== */
/*  Schede per studente                                                */
/* ================================================================== */

function generaSchede() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = leggiConfig_(ss, ui);
  if (!cfg) return;
  const sel = bloccoSelezionato_(ss, ui, cfg);
  if (!sel) return;
  const { foglio, materia, blocco: b } = sel;

  const obiettivi = obiettiviMateria_(ss, materia.materia);
  const info = {};
  obiettivi.forEach(o => { info[o.codice] = o; });
  // Ordine delle competenze: quello del foglio Obiettivi
  const ordineComp = [];
  obiettivi.forEach(o => { if (o.competenza && !ordineComp.includes(o.competenza)) ordineComp.push(o.competenza); });
  const n = b.etichette.length;

  const presenti = b.studenti.filter(s => s.frazioni.some(isNum_));
  if (presenti.length === 0) {
    ui.alert('In questa verifica non ci sono ancora correzioni.');
    return;
  }

  // Riuscita della classe per sottopunto (esclusi assenti e "x")
  const riuscitaClasse = [];
  for (let k = 0; k < n; k++) {
    const vals = presenti.map(s => s.frazioni[k]).filter(f => f !== VRF_ETI.ESONERO)
      .map(f => (isNum_(f) ? f : 0));
    riuscitaClasse.push(vals.length ? vals.reduce((a, x) => a + x, 0) / vals.length : 1);
  }

  // Dati fissi di ogni sottopunto
  const sottopunti = [];
  for (let k = 0; k < n; k++) {
    const o = info[String(b.obiettivi[k]).trim()];
    const comp = o && o.competenza ? o.competenza : '';
    sottopunti.push({
      k,
      etichetta: b.etichette[k],
      richiesta: String(b.richieste[k]).trim(),
      abilita: o ? o.descrizione : '',
      competenza: comp.replace(/^[A-Z]\d+\s+/, ''),          // "C1 Calcolo" → "Calcolo"
      ordine: comp && ordineComp.includes(comp) ? ordineComp.indexOf(comp) : ordineComp.length,
      max: Number(b.massimi[k]) || 0,
      inClasse: riuscitaClasse[k] < cfg.quotaRec,
    });
  }

  // Griglia della materia (punti /20 → voto), da stampare in fondo a ogni scheda
  const griglia = [];
  const gInfo = infoGriglia_(ss, materia.griglia);
  if (gInfo) {
    ss.getSheetByName(VRF.F_GRIGLIA).getDataRange().getValues().slice(1).forEach(r => {
      if (isNum_(r[0]) && isNum_(r[gInfo.indice - 1])) griglia.push([r[0], r[gInfo.indice - 1]]);
    });
  }

  const dataTxt = formattaData_(b.data, ss);
  const nomeDoc = 'Schede ' + ss.getName() + ' ' + materia.sigla + ' ' + formattaData_(b.data, ss, 'yyyy-MM-dd');
  const doc = DocumentApp.create(nomeDoc);
  DriveApp.getFileById(doc.getId()).moveTo(cartellaSchede_(ss, cfg.cartella));
  const body = doc.getBody();
  // A4, margini stretti: larghezza utile 495 pt
  body.setPageWidth(595.3).setPageHeight(841.9)
    .setMarginLeft(50).setMarginRight(50).setMarginTop(40).setMarginBottom(40);

  const sezioni = [
    { titolo: 'Da recuperare', simbolo: '✗', colore: '#990000', sfondo: '#f4cccc',
      test: f => f < cfg.quotaRec },
    { titolo: 'Da consolidare', simbolo: '~', colore: '#b45f06', sfondo: '#fff2cc',
      test: f => f >= cfg.quotaRec && f < cfg.quotaOk },
    { titolo: 'Raggiunto', simbolo: '✓', colore: '#38761d', sfondo: '#d9ead3',
      test: f => f >= cfg.quotaOk },
  ];

  presenti.forEach((s, idx) => {
    // --- Nome (titolo 1: serve anche a "Dividi schede") ----------------
    let titolo;
    if (idx === 0) {
      // il documento nuovo ha già un paragrafo vuoto: si riusa quello
      // (Paragraph.setText non restituisce il paragrafo, quindi niente concatenazione)
      titolo = body.getChild(0).asParagraph();
      titolo.setText(s.nome);
    } else {
      body.appendPageBreak();
      titolo = body.appendParagraph(s.nome);
    }
    titolo.setHeading(DocumentApp.ParagraphHeading.HEADING1);
    stileDoc_(titolo, { size: 16, bold: true, prima: 0, dopo: 6 });

    // --- Intestazione: materia e data | punteggio e voto -----------------
    const voto = isNum_(s.votoEff) ? s.votoEff : s.votoCalc;
    const su20 = isNum_(s.su20) ? numIt_(Math.round(s.su20 * 10) / 10) + '/20' : '—';
    const dataStudente = s.recupero ? formattaData_(s.recupero, ss) + ' (recupero)' : dataTxt;

    const testa = body.appendTable([['', '']]);
    testa.setBorderWidth(0);
    testa.setColumnWidth(0, 330);
    testa.setColumnWidth(1, 165);
    const sx = testa.getCell(0, 0), dx = testa.getCell(0, 1);
    [sx, dx].forEach(c => c.setBackgroundColor('#f3f3f3').setPaddingTop(6).setPaddingBottom(6)
      .setPaddingLeft(8).setPaddingRight(8));
    const pMat = sx.getChild(0).asParagraph();
    pMat.appendText(materia.materia);
    stileDoc_(pMat, { size: 12, bold: true, prima: 0, dopo: 0 });
    stileDoc_(sx.appendParagraph('Verifica del ' + dataStudente), { size: 10, prima: 0, dopo: 0 });
    const pPunti = dx.getChild(0).asParagraph();
    pPunti.appendText('Punteggio ' + su20);
    stileDoc_(pPunti, { size: 10, prima: 0, dopo: 0, destra: true });
    stileDoc_(dx.appendParagraph('Voto ' + (isNum_(voto) ? numIt_(voto) : '—')),
      { size: 14, bold: true, prima: 0, dopo: 0, destra: true });

    // --- Sezioni per esito, righe ordinate per competenza -------------
    const quota = k => (isNum_(s.frazioni[k]) ? s.frazioni[k] : 0);
    const visibili = sottopunti.filter(sp => s.frazioni[sp.k] !== VRF_ETI.ESONERO);  // dispensati nascosti
    let difficolta = false;

    sezioni.forEach((sez, iSez) => {
      const righe = visibili.filter(sp => sez.test(quota(sp.k)))
        .sort((x, y) => x.ordine - y.ordine || x.k - y.k);
      if (righe.length === 0) return;
      if (iSez < 2) difficolta = true;
      if (iSez === 2 && !difficolta) {
        stileDoc_(body.appendParagraph('Nessuna difficoltà rilevata in questa verifica: ottimo lavoro!'),
          { size: 10, italic: true, prima: 10, dopo: 0 });
      }

      const h = body.appendParagraph(sez.simbolo + '  ' + sez.titolo);
      h.setHeading(DocumentApp.ParagraphHeading.HEADING3);
      stileDoc_(h, { size: 12, bold: true, colore: sez.colore, prima: 12, dopo: 4 });

      const celle = [['Competenza', 'Es.', 'Cosa era richiesto', 'Punti']];
      let compPrec = null;
      righe.forEach(sp => {
        celle.push([
          sp.competenza === compPrec ? '' : (sp.competenza || '—'),
          sp.etichetta,
          sp.richiesta || sp.abilita || '—',
          puntiDoc_(quota(sp.k), sp.max),
        ]);
        compPrec = sp.competenza;
      });
      const t = body.appendTable(celle);
      t.setBorderColor('#bfbfbf').setBorderWidth(0.5);
      [85, 32, 318, 60].forEach((w, i) => t.setColumnWidth(i, w));

      for (let r = 0; r < t.getNumRows(); r++) {
        const riga = t.getRow(r);
        for (let c = 0; c < 4; c++) {
          const cella = riga.getCell(c);
          cella.setPaddingTop(2).setPaddingBottom(2).setPaddingLeft(4).setPaddingRight(4)
            .setVerticalAlignment(DocumentApp.VerticalAlignment.TOP);
          stileDoc_(cella.getChild(0).asParagraph(), {
            size: 9.5, prima: 0, dopo: 0,
            bold: r === 0 || c === 0,
            centro: c === 1 || c === 3,
          });
          if (r === 0) cella.setBackgroundColor(sez.sfondo);
        }
        if (r === 0) continue;
        // Sotto la richiesta: l'abilità (e l'eventuale ripresa in classe), in piccolo
        const sp = righe[r - 1];
        const extra = [];
        if (sp.richiesta && sp.abilita) extra.push(sp.abilita);
        if (iSez === 0 && sp.inClasse) extra.push('lo riprenderemo insieme in classe');
        if (extra.length) {
          stileDoc_(riga.getCell(2).appendParagraph(extra.join(' — ')),
            { size: 8, italic: true, colore: '#666666', prima: 0, dopo: 0 });
        }
      }
    });

    // --- Commento (il segnaposto viene tolto da "Dividi schede") ------
    const hc = body.appendParagraph('Commento del docente');
    hc.setHeading(DocumentApp.ParagraphHeading.HEADING3);
    stileDoc_(hc, { size: 11, bold: true, prima: 12, dopo: 2 });
    stileDoc_(body.appendParagraph(VRF.SEGNAPOSTO_COMMENTO),
      { size: 10, italic: true, colore: '#999999', prima: 0, dopo: 0 });

    // --- Legenda e griglia di valutazione ------------------------------
    stileDoc_(body.appendParagraph(
      '✗ da recuperare: meno del ' + Math.round(cfg.quotaRec * 100) + '% dei punti · ' +
      '~ da consolidare · ✓ raggiunto: almeno il ' + Math.round(cfg.quotaOk * 100) + '% dei punti.'),
      { size: 7.5, colore: '#888888', prima: 14, dopo: 0 });
    if (griglia.length > 0 && griglia.length <= 30) {
      stileDoc_(body.appendParagraph('Griglia di valutazione: il punteggio, riportato in ventesimi e ' +
        'arrotondato all\'intero più vicino, si converte nel voto indicato sotto.'),
        { size: 7.5, colore: '#888888', prima: 4, dopo: 2 });
      tabellaGriglia_(body, griglia, isNum_(s.su20) ? Math.round(s.su20) : null);
    }
  });

  doc.saveAndClose();
  // Link nel formato standard /document/d/<id>/ (doc.getUrl() usa il formato ?id=)
  const linkDoc = 'https://docs.google.com/document/d/' + doc.getId() + '/edit';
  foglio.getRange(b.rigaData, 3).setFormula('=HYPERLINK("' + linkDoc + '";"Schede")');
  mostraLink_('Schede create',
    'Rivedi il documento e scrivi i commenti al posto del testo grigio. ' +
    'Poi usa "Dividi schede in PDF": i commenti non compilati vengono tolti.', doc.getUrl());
}

function dividiSchede() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = leggiConfig_(ss, ui);
  if (!cfg) return;
  const sel = bloccoSelezionato_(ss, ui, cfg);
  if (!sel) return;
  const { foglio, blocco: b } = sel;

  const idDoc = idDocSchede_(foglio, b);
  if (!idDoc) {
    ui.alert('Per questa verifica non ci sono ancora schede: usa prima "Genera schede".');
    return;
  }
  const docFile = DriveApp.getFileById(idDoc);
  const body = DocumentApp.openById(idDoc).getBody();

  // Ogni scheda inizia con un titolo 1 (nome dello studente)
  const sezioni = [];
  for (let i = 0; i < body.getNumChildren(); i++) {
    const el = body.getChild(i);
    if (el.getType() === DocumentApp.ElementType.PARAGRAPH &&
        el.asParagraph().getHeading() === DocumentApp.ParagraphHeading.HEADING1) {
      sezioni.push({ inizio: i, nome: el.asParagraph().getText().trim() });
    }
  }
  if (sezioni.length === 0) {
    ui.alert('Nel documento non ho trovato schede (titoli con il nome dello studente).');
    return;
  }
  sezioni.forEach((s, k) => {
    s.fine = k + 1 < sezioni.length ? sezioni[k + 1].inizio - 1 : body.getNumChildren() - 1;
  });

  const cartella = docFile.getParents().next();
  const cartellaPdf = sottocartella_(cartella, docFile.getName() + ' (PDF)');
  const inizio = Date.now();

  for (let k = 0; k < sezioni.length; k++) {
    if (Date.now() - inizio > 5 * 60 * 1000) {
      ui.alert('Tempo quasi esaurito: creati ' + k + ' PDF su ' + sezioni.length +
        '. Rilancia il comando per completare.');
      return;
    }
    const s = sezioni[k];
    const nomePdf = s.nome + '.pdf';

    const copia = docFile.makeCopy('tmp – ' + s.nome, cartella);
    const d = DocumentApp.openById(copia.getId());
    const bd = d.getBody();
    bd.appendParagraph('');                     // un documento non può restare senza paragrafi
    for (let i = bd.getNumChildren() - 2; i >= 0; i--) {
      if (i < s.inizio || i > s.fine) bd.removeChild(bd.getChild(i));
    }
    for (let i = bd.getNumChildren() - 2; i >= 0; i--) {
      const el = bd.getChild(i);
      if (el.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
      const par = el.asParagraph();
      if (par.findElement(DocumentApp.ElementType.PAGE_BREAK)) {
        bd.removeChild(el);
      } else if (par.getText().trim() === VRF.SEGNAPOSTO_COMMENTO) {
        // Commento non compilato: via il segnaposto e il titolo che lo precede
        const prec = i > 0 ? bd.getChild(i - 1) : null;
        bd.removeChild(el);
        if (prec && prec.getType() === DocumentApp.ElementType.PARAGRAPH &&
            prec.asParagraph().getText().trim() === 'Commento del docente') {
          bd.removeChild(prec);
          i--;
        }
      }
    }
    d.saveAndClose();

    const vecchi = cartellaPdf.getFilesByName(nomePdf);
    while (vecchi.hasNext()) vecchi.next().setTrashed(true);
    cartellaPdf.createFile(copia.getAs(MimeType.PDF).setName(nomePdf));
    copia.setTrashed(true);
  }

  mostraLink_('PDF creati', sezioni.length + ' schede salvate nella cartella "' +
    cartellaPdf.getName() + '".', cartellaPdf.getUrl());
}

/** Applica uno stile a un paragrafo della scheda. */
function stileDoc_(par, o) {
  const A = DocumentApp.Attribute;
  const st = {};
  st[A.FONT_FAMILY] = 'Arial';
  if (o.size) st[A.FONT_SIZE] = o.size;
  st[A.BOLD] = !!o.bold;
  st[A.ITALIC] = !!o.italic;
  st[A.FOREGROUND_COLOR] = o.colore || '#000000';
  if (o.prima !== undefined) st[A.SPACING_BEFORE] = o.prima;
  if (o.dopo !== undefined) st[A.SPACING_AFTER] = o.dopo;
  st[A.LINE_SPACING] = 1;
  par.setAttributes(st);
  if (o.destra) par.setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
  if (o.centro) par.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  return par;
}

/** Griglia su due righe (punti / voto) a tutta larghezza, con evidenziato il punteggio dello studente. */
function tabellaGriglia_(body, griglia, puntiStudente) {
  const t = body.appendTable([
    ['Punti'].concat(griglia.map(g => numIt_(g[0]))),
    ['Voto'].concat(griglia.map(g => numIt_(g[1]))),
  ]);
  t.setBorderColor('#bfbfbf').setBorderWidth(0.5);
  const lPrima = 40;
  const lCol = (495 - lPrima) / griglia.length;
  t.setColumnWidth(0, lPrima);
  for (let c = 1; c <= griglia.length; c++) t.setColumnWidth(c, lCol);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c <= griglia.length; c++) {
      const cella = t.getRow(r).getCell(c);
      cella.setPaddingTop(1).setPaddingBottom(1).setPaddingLeft(1).setPaddingRight(1);
      const mia = c > 0 && griglia[c - 1][0] === puntiStudente;
      stileDoc_(cella.getChild(0).asParagraph(),
        { size: 7, bold: c === 0 || mia, prima: 0, dopo: 0, centro: c > 0 });
      if (mia) cella.setBackgroundColor('#ffe599');
      else if (c === 0) cella.setBackgroundColor('#f3f3f3');
    }
  }
  return t;
}

/** 0.5 e 2 → "1/2" (punti ottenuti / punti massimi) */
function puntiDoc_(quota, max) {
  return numIt_(Math.round(quota * max * 100) / 100) + '/' + numIt_(max);
}

/* ================================================================== */
/*  Invio delle schede via email                                       */
/* ================================================================== */

/**
 * Invia a ogni studente il proprio PDF (cartella "… (PDF)" creata da dividiSchede).
 * Un'email per studente; gli invii riusciti finiscono nel foglio "Invii email" e non
 * vengono ripetuti. In modalità prova le prime email arrivano al docente.
 */
function inviaSchede() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = leggiConfig_(ss, ui);
  if (!cfg) return;
  const sel = bloccoSelezionato_(ss, ui, cfg);
  if (!sel) return;
  const { materia, blocco: b, foglio } = sel;

  // Cartella dei PDF della verifica
  const idDoc = idDocSchede_(foglio, b);
  if (!idDoc) {
    ui.alert('Per questa verifica non ci sono ancora schede: usa prima "Genera schede" e "Dividi schede in PDF".');
    return;
  }
  const chiave = DriveApp.getFileById(idDoc).getName();
  const pdf = pdfVerifica_(ss, cfg, chiave);
  if (!pdf) {
    ui.alert('Non trovo i PDF di questa verifica: usa prima "Dividi schede in PDF".');
    return;
  }
  if (Object.keys(pdf).length === 0) {
    ui.alert('La cartella dei PDF è vuota: usa "Dividi schede in PDF".');
    return;
  }

  const studenti = leggiStudenti_(ss, ui, cfg);
  if (!studenti) return;
  const perNome = {};
  studenti.forEach(s => { perNome[s.nome.toLowerCase()] = s; });

  // Già inviati o già in coda per questa verifica (le prove non contano)
  const registro = registroInvii_(ss);
  const righeReg = registro.getDataRange().getValues().slice(1).filter(r => String(r[1]) === chiave);
  const nomiCon = esito => new Set(righeReg.filter(r => String(r[4]) === esito)
    .map(r => String(r[2]).trim().toLowerCase()));
  const giaInviati = nomiCon(VRF.ESITO_INVIATA);
  const giaInCoda = nomiCon(VRF.ESITO_CODA);

  const daInviare = [], senzaEmail = [];
  let saltati = 0, inCoda = 0;
  Object.keys(pdf).sort().forEach(k => {
    const s = perNome[k];
    const nome = s ? s.nome : pdf[k].getName().replace(/\.pdf$/i, '');
    if (giaInviati.has(k)) { saltati++; return; }
    if (giaInCoda.has(k) && !cfg.provaEmail) { inCoda++; return; }
    if (!s || !emailValida_(s.email)) { senzaEmail.push(nome); return; }
    daInviare.push({ nome, email: s.email, file: pdf[k] });
  });
  // Studenti corretti (per esempio dopo un recupero) ma senza PDF
  const senzaPdf = b.studenti
    .filter(s => s.frazioni.some(isNum_) && !pdf[s.nome.toLowerCase()])
    .map(s => s.nome);
  const dettagli =
    (saltati ? '\nGià inviate in precedenza (saltate): ' + saltati : '') +
    (inCoda ? '\nGià programmate (saltate): ' + inCoda : '') +
    elencoNomi_('Senza indirizzo email valido', senzaEmail) +
    elencoNomi_('Corretti ma senza PDF (rigenera schede e PDF)', senzaPdf);

  if (daInviare.length === 0) {
    if (inCoda) pianificaCoda_(ss);                 // ricontrolla l'attivatore della coda
    ui.alert('Nessuna email da inviare.' + (dettagli ? '\n' + dettagli : '') +
      (inCoda ? '\n\nPer inviare subito quelle in coda: Verifiche → Invia ora le email in coda.' : ''));
    return;
  }

  // Oggetto e testo di ogni email, con i segnaposto sostituiti
  const lista = (cfg.provaEmail ? daInviare.slice(0, VRF.PROVA_MAX) : daInviare).map(x => {
    const sb = b.studenti.find(s => s.nome.toLowerCase() === x.nome.toLowerCase());
    const data = formattaData_(sb && sb.recupero ? sb.recupero : b.data, ss);
    const sost = t => t.replace(/\{materia\}/g, materia.materia)
      .replace(/\{data\}/g, data).replace(/\{studente\}/g, x.nome);
    return Object.assign({}, x, { oggetto: sost(cfg.oggettoEmail), testo: sost(cfg.testoEmail) });
  });

  // --- Modalità prova: sempre subito, tutto al docente ------------------
  if (cfg.provaEmail) {
    const mio = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail();
    const riepilogo =
      'MODALITÀ PROVA: invio subito ' + lista.length + ' email, tutte a ' + mio + '.\n' +
      'Per inviare davvero agli studenti scrivi "no" in "Email: modalità prova" (Configurazione).\n\n' +
      'Verifica: ' + chiave + dettagli;
    if (ui.alert('Confermi l\'invio di prova?', riepilogo, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
    const esito = inviaSubito_(ss, registro, chiave, lista.map(x => Object.assign({}, x, {
      dest: mio, oggetto: '[PROVA → ' + x.email + '] ' + x.oggetto, esito: VRF.ESITO_PROVA })));
    ui.alert(messaggioEsito_('Prova completata', esito));
    return;
  }

  // --- Invio vero: subito se siamo nella fascia oraria, altrimenti in coda -
  const tz = ss.getSpreadsheetTimeZone();
  const quando = prossimoInvio_(new Date(), cfg, tz);
  if (quando === undefined) {
    ui.alert('Non trovo nessun giorno di invio nei prossimi 12 mesi: controlla in Configurazione ' +
      '"Email: giorni di invio" e "Email: giorni esclusi".');
    return;
  }
  const avvisoEsclusi = cfg.esclusiNonValidi.length
    ? '\n\nAttenzione: in "Email: giorni esclusi" non riconosco: ' + cfg.esclusiNonValidi.join('; ')
    : '';
  const intestazione = 'Verifica: ' + chiave + '\nEmail da inviare: ' + lista.length + dettagli + avvisoEsclusi;

  let subito = quando === null;
  if (subito) {
    if (ui.alert('Confermi l\'invio?', intestazione, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  } else {
    const r = ui.alert('Fuori dall\'orario di invio',
      'Ora siamo fuori dall\'orario di invio (' + descriviFascia_(cfg) + ').\n\n' +
      '• Sì → le email partiranno ' + descriviMomento_(quando, tz) + ' circa\n' +
      '• No → inviale subito comunque\n' +
      '• Annulla → non fare nulla\n\n' + intestazione,
      ui.ButtonSet.YES_NO_CANCEL);
    if (r === ui.Button.CANCEL || r === ui.Button.CLOSE) return;
    subito = r === ui.Button.NO;
  }

  if (subito) {
    const quota = MailApp.getRemainingDailyQuota();
    if (quota < lista.length) {
      ui.alert('Oggi puoi inviare ancora ' + quota + ' email: ne servirebbero ' + lista.length +
        '. Riprova domani.');
      return;
    }
    const esito = inviaSubito_(ss, registro, chiave, lista.map(x => Object.assign({}, x, {
      dest: x.email, esito: VRF.ESITO_INVIATA })));
    ui.alert(messaggioEsito_('Invio completato', esito));
    return;
  }

  // In coda: una riga per studente nel registro, poi l'attivatore all'ora di partenza
  const righe = lista.map(x => [quando, chiave, x.nome, x.email, VRF.ESITO_CODA, x.oggetto, x.testo]);
  registro.getRange(registro.getLastRow() + 1, 1, righe.length, 7).setValues(righe);
  formattaRegistro_(registro);
  pianificaCoda_(ss);
  ui.alert('Invio programmato',
    lista.length + ' email partiranno ' + descriviMomento_(quando, tz) + ' circa.\n\n' +
    'Le trovi nel foglio "' + VRF.F_INVII + '" con esito "' + VRF.ESITO_CODA + '". ' +
    'Per annullarle: Verifiche → Annulla invii programmati.', ui.ButtonSet.OK);
}

/**
 * Invia le email in coda il cui orario è arrivato. La chiama l'attivatore a tempo
 * (funzione pubblica: nel file di classe serve il collegamento "inviaCodaEmail").
 */
function inviaCodaEmail() {
  elaboraCoda_(SpreadsheetApp.getActiveSpreadsheet(), false);
}

/** Menu "Invia ora le email in coda": invia subito tutta la coda, senza aspettare l'orario. */
function inviaOraCoda() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const registro = ss.getSheetByName(VRF.F_INVII);
  const n = registro ? registro.getDataRange().getValues().slice(1)
    .filter(r => String(r[4]) === VRF.ESITO_CODA).length : 0;
  if (n === 0) {
    ui.alert('Non ci sono email in coda.');
    return;
  }
  if (ui.alert('Inviare subito le email in coda?', n + ' email partiranno adesso, senza aspettare ' +
      'l\'orario programmato.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const e = elaboraCoda_(ss, true);
  if (e.occupato) {
    ui.alert('In questo momento è già in corso un invio: riprova tra un paio di minuti.');
    return;
  }
  ui.alert(messaggioEsito_('Invio completato', e) +
    (e.rimaste ? '\n\nRestano in coda ' + e.rimaste + ' email: partiranno automaticamente.' : ''));
}

/**
 * Invia le email in coda: con "tutte" anche quelle programmate per più avanti.
 * Restituisce { ok, errori, rimaste, occupato }. In ogni caso, alla fine, riprogramma
 * l'attivatore per le email ancora in coda.
 */
function elaboraCoda_(ss, tutte) {
  const esito = { ok: 0, errori: 0, rimaste: 0, occupato: false, interrotto: false };
  // Lucchetto del singolo file di classe: con la libreria, quello "di script" sarebbe
  // condiviso da tutte le classi e due code alla stessa ora si bloccherebbero a vicenda
  const lock = LockService.getDocumentLock() || LockService.getScriptLock();
  if (!lock.tryLock(20 * 1000)) {
    esito.occupato = true;
    pianificaCoda_(ss, 2);                          // riprova tra due minuti
    return esito;
  }
  try {
    const cfg = leggiConfig_(ss, null);
    const registro = ss.getSheetByName(VRF.F_INVII);
    if (!cfg || !registro) return esito;

    const v = registro.getDataRange().getValues();
    const limite = tutte ? Infinity : Date.now() + 20 * 60 * 1000;   // tolleranza dell'attivatore
    const inizio = Date.now();
    const cachePdf = {};
    let quota = MailApp.getRemainingDailyQuota();

    for (let i = 1; i < v.length; i++) {
      const r = v[i];
      if (String(r[4]) !== VRF.ESITO_CODA) continue;
      if (!(r[0] instanceof Date) || r[0].getTime() > limite) { esito.rimaste++; continue; }
      if (Date.now() - inizio > 5 * 60 * 1000) {     // il resto parte con il prossimo attivatore
        esito.interrotto = true;
        esito.rimaste++;
        continue;
      }
      if (quota < 1) {
        // Quota giornaliera esaurita: riprova alla prossima fascia utile, a partire da domani
        const domani = new Date(Date.now() + 24 * 3600 * 1000);
        const poi = prossimoInvio_(domani, cfg, ss.getSpreadsheetTimeZone()) || domani;
        registro.getRange(i + 1, 1).setValue(poi);
        esito.rimaste++;
        continue;
      }
      const chiave = String(r[1]);
      if (!(chiave in cachePdf)) cachePdf[chiave] = pdfVerifica_(ss, cfg, chiave) || {};
      const file = cachePdf[chiave][String(r[2]).trim().toLowerCase()];
      let testoEsito;
      if (!file) {
        testoEsito = 'Errore: PDF non trovato';
        esito.errori++;
      } else {
        try {
          MailApp.sendEmail({ to: String(r[3]), subject: String(r[5]), body: String(r[6]),
            attachments: [file.getBlob()] });
          testoEsito = VRF.ESITO_INVIATA;
          quota--;
          esito.ok++;
        } catch (e) {
          testoEsito = 'Errore: ' + e.message;
          esito.errori++;
        }
      }
      registro.getRange(i + 1, 1, 1, 5).setValues([[new Date(), r[1], r[2], r[3], testoEsito]]);
    }
  } finally {
    lock.releaseLock();
    pianificaCoda_(ss);                             // sempre, anche dopo un errore
  }
  return esito;
}

/** Annulla tutte le email in coda e l'attivatore. */
function annullaInviiProgrammati() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const registro = ss.getSheetByName(VRF.F_INVII);
  const v = registro ? registro.getDataRange().getValues() : [];
  const righe = [];
  for (let i = 1; i < v.length; i++) if (String(v[i][4]) === VRF.ESITO_CODA) righe.push(i + 1);
  if (righe.length === 0) {
    eliminaAttivatoriCoda_();
    ui.alert('Non ci sono invii programmati.');
    return;
  }
  if (ui.alert('Annullare gli invii programmati?', righe.length + ' email in coda non verranno inviate.',
      ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  righe.forEach(r => registro.getRange(r, 5).setValue(VRF.ESITO_ANNULLATA));
  eliminaAttivatoriCoda_();
  ss.toast(righe.length + ' invii annullati.', 'Email', 5);
}

/** Invia subito un elenco di email e le registra. Restituisce { ok, errori, interrotto }. */
function inviaSubito_(ss, registro, chiave, lista) {
  const righe = [];
  const inizio = Date.now();
  let ok = 0, errori = 0, interrotto = false;
  for (const x of lista) {
    if (Date.now() - inizio > 5 * 60 * 1000) { interrotto = true; break; }
    try {
      MailApp.sendEmail({ to: x.dest, subject: x.oggetto, body: x.testo, attachments: [x.file.getBlob()] });
      righe.push([new Date(), chiave, x.nome, x.dest, x.esito, x.oggetto, x.testo]);
      ok++;
    } catch (e) {
      righe.push([new Date(), chiave, x.nome, x.dest, 'Errore: ' + e.message, x.oggetto, x.testo]);
      errori++;
    }
  }
  if (righe.length) {
    registro.getRange(registro.getLastRow() + 1, 1, righe.length, 7).setValues(righe);
    formattaRegistro_(registro);
  }
  return { ok, errori, interrotto };
}

function messaggioEsito_(titolo, e) {
  return titolo + ': ' + e.ok + ' email inviate' +
    (e.errori ? ', ' + e.errori + ' errori (vedi foglio "' + VRF.F_INVII + '")' : '') + '.' +
    (e.interrotto ? '\n\nTempo quasi esaurito: rilancia il comando per inviare le restanti.' : '');
}

/** PDF della verifica, indicizzati per nome dello studente in minuscolo; null se la cartella non c'è. */
function pdfVerifica_(ss, cfg, chiave) {
  const cartelle = cartellaSchede_(ss, cfg.cartella).getFoldersByName(chiave + ' (PDF)');
  if (!cartelle.hasNext()) return null;
  const pdf = {};
  const it = cartelle.next().getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (f.getMimeType() === MimeType.PDF && !f.isTrashed()) {
      pdf[f.getName().replace(/\.pdf$/i, '').trim().toLowerCase()] = f;
    }
  }
  return pdf;
}

/* ---- Fascia oraria di invio ------------------------------------------- */

const VRF_GIORNI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const VRF_GIORNI_ESTESI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

/**
 * Primo momento utile per l'invio a partire da "ora":
 *   null      → siamo dentro la fascia: si invia subito
 *   Date      → inizio della prossima fascia utile
 *   undefined → nessun giorno utile nei prossimi 12 mesi (configurazione da correggere)
 */
function prossimoInvio_(ora, cfg, tz) {
  const oggi = Utilities.formatDate(ora, tz, 'yyyy-MM-dd').split('-').map(Number);
  const minuti = Number(Utilities.formatDate(ora, tz, 'H')) * 60 + Number(Utilities.formatDate(ora, tz, 'm'));
  for (let k = 0; k <= 366; k++) {
    const g = new Date(Date.UTC(oggi[0], oggi[1] - 1, oggi[2] + k));   // solo calendario
    const iso = g.toISOString().slice(0, 10);
    if (!cfg.giorniInvio.has(g.getUTCDay()) || cfg.giorniEsclusi.has(iso)) continue;
    if (k === 0) {
      if (minuti >= cfg.invioDa && minuti < cfg.invioA) return null;
      if (minuti >= cfg.invioA) continue;
    }
    return istanteLocale_(iso, cfg.invioDa, tz);
  }
  return undefined;
}

/** "2026-11-23", 420 minuti, "Europe/Rome" → Date delle 07:00 ora locale di quel giorno */
function istanteLocale_(iso, minuti, tz) {
  const offset = Utilities.formatDate(new Date(iso + 'T12:00:00Z'), tz, 'XXX');   // es. +01:00
  const hh = String(Math.floor(minuti / 60)).padStart(2, '0');
  const mm = String(minuti % 60).padStart(2, '0');
  return new Date(iso + 'T' + hh + ':' + mm + ':00' + (offset === 'Z' ? '+00:00' : offset));
}

function descriviMomento_(d, tz) {
  const g = VRF_GIORNI_ESTESI[Number(Utilities.formatDate(d, tz, 'u')) % 7];
  return g + ' ' + Utilities.formatDate(d, tz, 'dd/MM') + ' alle ' + Utilities.formatDate(d, tz, 'H:mm');
}

function descriviFascia_(cfg) {
  const giorni = [1, 2, 3, 4, 5, 6, 0].filter(g => cfg.giorniInvio.has(g)).map(g => VRF_GIORNI[g]);
  const ora = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
  return giorni.join(', ') + ' dalle ' + ora(cfg.invioDa) + ' alle ' + ora(cfg.invioA);
}

/** "lun-ven", "lun,mer,ven", "lun-mer, sab" → Set dei giorni (0 = domenica). Default lun–ven. */
function giorniInvio_(testo) {
  const set = new Set();
  String(testo || '').toLowerCase().split(/[,;]/).forEach(parte => {
    const m = parte.trim().match(/^([a-zì]{3})[a-zì]*\s*(?:[-–]\s*([a-zì]{3})[a-zì]*)?$/);
    if (!m) return;
    const a = VRF_GIORNI.indexOf(m[1]);
    const b = m[2] ? VRF_GIORNI.indexOf(m[2]) : a;
    if (a < 0 || b < 0) return;
    for (let g = a; ; g = (g + 1) % 7) { set.add(g); if (g === b) break; }
  });
  return set.size ? set : new Set([1, 2, 3, 4, 5]);
}

/** Ora del giorno in minuti da: 7, 7.5, "07:00", "7.30" o una cella in formato ora. */
function minutiDelGiorno_(x, tz, def) {
  if (x instanceof Date) {
    return Number(Utilities.formatDate(x, tz, 'H')) * 60 + Number(Utilities.formatDate(x, tz, 'm'));
  }
  if (isNum_(x)) return x > 0 && x < 1 ? Math.round(x * 1440) : Math.round(x * 60);
  const m = String(x || '').trim().match(/^(\d{1,2})(?:[:.](\d{2}))?$/);
  return m ? Number(m[1]) * 60 + Number(m[2] || 0) : def;
}

/**
 * Giorni esclusi: date singole o intervalli separati da ";" o a capo,
 * per esempio "08/12/2026; 23/12/2026 - 06/01/2027". Una cella con una sola data va bene.
 * Restituisce { giorni: Set di "aaaa-mm-gg", nonValidi: [testi non riconosciuti] }.
 */
function giorniEsclusi_(valore, tz) {
  const giorni = new Set(), nonValidi = [];
  if (valore instanceof Date) {
    giorni.add(Utilities.formatDate(valore, tz, 'yyyy-MM-dd'));
    return { giorni, nonValidi };
  }
  const utc = (g, m, a) => {
    const d = new Date(Date.UTC(Number(a), Number(m) - 1, Number(g)));
    return d.getUTCDate() === Number(g) && d.getUTCMonth() === Number(m) - 1 ? d : new Date(NaN);  // no 31/02
  };
  String(valore || '').split(/[;\n]+/).map(t => t.trim()).filter(t => t).forEach(t => {
    const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*[-–]\s*(\d{1,2})\/(\d{1,2})\/(\d{4}))?$/);
    if (!m) { nonValidi.push(t); return; }
    const da = utc(m[1], m[2], m[3]);
    const a = m[4] ? utc(m[4], m[5], m[6]) : da;
    if (isNaN(da) || isNaN(a) || a < da || (a - da) > 400 * 86400000) { nonValidi.push(t); return; }
    for (let d = new Date(da); d <= a; d.setUTCDate(d.getUTCDate() + 1)) giorni.add(d.toISOString().slice(0, 10));
  });
  return { giorni, nonValidi };
}

/* ---- Attivatore della coda --------------------------------------------- */

/** Crea un solo attivatore all'ora della prima email in coda (o nessuno se la coda è vuota). */
function pianificaCoda_(ss, minutiMinimi) {
  eliminaAttivatoriCoda_();
  const registro = ss.getSheetByName(VRF.F_INVII);
  if (!registro) return;
  let primo = null;
  registro.getDataRange().getValues().slice(1).forEach(r => {
    if (String(r[4]) === VRF.ESITO_CODA && r[0] instanceof Date && (!primo || r[0] < primo)) primo = r[0];
  });
  if (!primo) return;
  // Un attivatore non può essere nel passato: se l'orario è già passato, tra qualche minuto
  const quando = new Date(Math.max(primo.getTime(), Date.now() + (minutiMinimi || 1) * 60 * 1000));
  ScriptApp.newTrigger(VRF.FUNZIONE_CODA).timeBased().at(quando).create();
}

function eliminaAttivatoriCoda_() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === VRF.FUNZIONE_CODA)
    .forEach(t => ScriptApp.deleteTrigger(t));
}

/** Foglio "Invii email": Data e ora | Verifica | Studente | Destinatario | Esito | Oggetto | Testo */
function registroInvii_(ss) {
  let sh = ss.getSheetByName(VRF.F_INVII);
  if (!sh) {
    sh = ss.insertSheet(VRF.F_INVII, ss.getNumSheets());
    sh.getRange(1, 1, 1, 5).setValues([['Data e ora', 'Verifica', 'Studente', 'Destinatario', 'Esito']]);
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 130);
    sh.setColumnWidth(2, 260);
    sh.setColumnWidths(3, 2, 220);
    sh.setColumnWidth(5, 220);
  }
  if (String(sh.getRange(1, 6).getValue()).trim() === '') {
    sh.getRange(1, 6, 1, 2).setValues([['Oggetto', 'Testo']]);
    sh.setColumnWidths(6, 2, 200);
  }
  sh.getRange(1, 1, 1, 7).setFontWeight('bold');
  return sh;
}

function formattaRegistro_(registro) {
  if (registro.getLastRow() < 2) return;
  registro.getRange(2, 1, registro.getLastRow() - 1, 1).setNumberFormat('dd/mm/yyyy HH:mm');
  registro.getRange(2, 6, registro.getLastRow() - 1, 2).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
}

function elencoNomi_(titolo, nomi) {
  return nomi.length ? '\n\n' + titolo + ' (' + nomi.length + '):\n' + nomi.join(', ') : '';
}

function emailValida_(x) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(x || '').trim());
}

/** Id del documento delle schede, letto dal link nella riga della data (formati /d/<id> e ?id=<id>). */
function idDocSchede_(foglio, b) {
  const m = foglio.getRange(b.rigaData, 3).getFormula().match(/(?:\/d\/|[?&]id=)([\w-]{20,})/);
  return m ? m[1] : null;
}

/* ================================================================== */
/*  Mappa degli obiettivi                                              */
/* ================================================================== */

function aggiornaMappe() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = leggiConfig_(ss, ui);
  if (!cfg) return;
  const studenti = leggiStudenti_(ss, ui, cfg);
  if (!studenti) return;

  let aggiornate = 0;
  cfg.materie.forEach(m => {
    const f = ss.getSheetByName(m.foglio);
    if (!f) return;
    const blocchi = trovaBlocchi_(f);
    if (blocchi.length === 0) return;
    const nomi = studenti.filter(s => !s.escluso).map(s => s.nome);
    if (scriviMappa_(ss, cfg, m, blocchi, nomi)) aggiornate++;
  });

  if (aggiornate === 0) ui.alert('Non ho trovato verifiche con la riga "Obiettivo" compilata.');
  else ss.toast('Mappe aggiornate: ' + aggiornate, 'Obiettivi', 5);
}

function scriviMappa_(ss, cfg, materia, blocchi, nomi) {
  const info = {};
  obiettiviMateria_(ss, materia.materia).forEach(o => { info[o.codice] = o; });
  const codici = Object.keys(info);
  const perStudente = {}, classe = {};
  const somma = (tab, cod, num, den) => {
    tab[cod] = tab[cod] || { num: 0, den: 0 };
    tab[cod].num += num;
    tab[cod].den += den;
  };

  // Media delle quote pesata con i punti massimi, su tutte le verifiche
  blocchi.forEach(b => {
    b.studenti.forEach(s => {
      if (!s.frazioni.some(isNum_)) return;              // assente
      if (!nomi.includes(s.nome)) nomi.push(s.nome);
      perStudente[s.nome] = perStudente[s.nome] || {};
      b.obiettivi.forEach((c, k) => {
        const cod = String(c).trim();
        if (!cod || s.frazioni[k] === VRF_ETI.ESONERO) return;
        if (!codici.includes(cod)) codici.push(cod);
        const max = Number(b.massimi[k]) || 0;
        const f = isNum_(s.frazioni[k]) ? s.frazioni[k] : 0;
        somma(perStudente[s.nome], cod, f * max, max);
        somma(classe, cod, f * max, max);
      });
    });
  });
  if (Object.keys(classe).length === 0) return false;

  const quota = x => (x && x.den > 0 ? x.num / x.den : '');
  const valori = [['Studente', ...codici]];
  nomi.forEach(nome => valori.push([nome, ...codici.map(c => quota((perStudente[nome] || {})[c]))]));
  valori.push(['Classe', ...codici.map(c => quota(classe[c]))]);

  const sh = foglioRigenerato_(ss, VRF.PREFISSO_MAPPA + materia.sigla);
  const nR = valori.length, nC = valori[0].length;
  sh.getRange(1, 1, nR, nC).setValues(valori);

  sh.getRange(1, 1).setNote('Aggiornata il ' + formattaData_(new Date(), ss, 'dd/MM/yyyy HH:mm') +
    '\nMedia delle quote risolte, pesata con i punti massimi, su tutte le verifiche.');
  sh.getRange(1, 2, 1, codici.length).setNotes([codici.map(c => info[c]
    ? info[c].descrizione + (info[c].competenza ? '\n(' + info[c].competenza + ')' : '')
    : 'Codice non presente nel foglio Obiettivi')]);

  sh.getRange(1, 1, 1, nC).setFontWeight('bold');
  sh.getRange(nR, 1, 1, nC).setFontWeight('bold');
  sh.getRange(2, 2, nR - 1, nC - 1).setNumberFormat('0%').setHorizontalAlignment('center');
  sh.getRange(1, 2, 1, nC - 1).setHorizontalAlignment('center');

  // Verde / giallo / rosso secondo le soglie di Configurazione
  const semaforo = rg => {
    const c0 = rg.getCell(1, 1).getA1Notation();
    return [
      regolaFormula_('=AND(ISNUMBER(' + c0 + ');' + c0 + '>=' + frazione_(cfg.quotaOk) + ')', '#d9ead3', '#38761d', rg),
      regolaFormula_('=AND(ISNUMBER(' + c0 + ');' + c0 + '>=' + frazione_(cfg.quotaRec) + ')', '#fff2cc', '#b45f06', rg),
      regolaFormula_('=AND(ISNUMBER(' + c0 + ');' + c0 + '<' + frazione_(cfg.quotaRec) + ')', '#f4cccc', '#990000', rg),
    ];
  };
  const regole = semaforo(sh.getRange(2, 2, nR - 1, nC - 1));

  // --- Seconda tabella: le abilità raggruppate per competenza --------
  const competenze = [];
  codici.forEach(c => {
    const comp = info[c] && info[c].competenza;
    if (comp && !competenze.includes(comp)) competenze.push(comp);
  });
  if (competenze.length > 0) {
    // Somma numeratori e denominatori delle abilità della stessa competenza
    // (resta quindi una media pesata con i punti massimi)
    const aggrega = tab => {
      const out = {};
      Object.keys(tab || {}).forEach(cod => {
        const comp = info[cod] && info[cod].competenza;
        if (!comp) return;
        out[comp] = out[comp] || { num: 0, den: 0 };
        out[comp].num += tab[cod].num;
        out[comp].den += tab[cod].den;
      });
      return out;
    };
    const val2 = [['Studente', ...competenze]];
    nomi.forEach(nome => {
      const a = aggrega(perStudente[nome]);
      val2.push([nome, ...competenze.map(c => quota(a[c]))]);
    });
    const ac = aggrega(classe);
    val2.push(['Classe', ...competenze.map(c => quota(ac[c]))]);

    const r2 = nR + 3;
    const nR2 = val2.length, nC2 = val2[0].length;
    sh.getRange(r2 - 1, 1).setValue('Per competenza').setFontWeight('bold').setFontSize(11);
    sh.getRange(r2, 1, nR2, nC2).setValues(val2);
    sh.getRange(r2, 2, 1, competenze.length).setNotes([competenze.map(comp =>
      'Abilità: ' + codici.filter(c => info[c] && info[c].competenza === comp).join(', '))]);
    sh.getRange(r2, 1, 1, nC2).setFontWeight('bold').setWrap(true);
    sh.getRange(r2, 2, 1, nC2 - 1).setHorizontalAlignment('center');
    sh.getRange(r2 + nR2 - 1, 1, 1, nC2).setFontWeight('bold');
    const dati2 = sh.getRange(r2 + 1, 2, nR2 - 1, nC2 - 1);
    dati2.setNumberFormat('0%').setHorizontalAlignment('center');
    regole.push(...semaforo(dati2));
  }
  sh.setConditionalFormatRules(regole);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(1);
  sh.autoResizeColumn(1);
  sh.setColumnWidths(2, nC - 1, 55);
  return true;
}

/* ================================================================== */
/*  Scrutini                                                           */
/* ================================================================== */

function aggiornaScrutini() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = leggiConfig_(ss, ui);
  if (!cfg) return;
  if (!cfg.finePrimo) {
    ui.alert('Inserisci la data "Fine primo periodo" nel foglio Configurazione.');
    return;
  }
  const studenti = leggiStudenti_(ss, ui, cfg);
  if (!studenti) return;
  const esclusi = studenti.filter(s => s.escluso).map(s => s.nome);

  const esistente = ss.getSheetByName(VRF.F_SCRUTINI);
  if (esistente && esistente.getLastRow() > 0 &&
      esistente.getRange(1, 1).getNote() !== VRF.MARCATORE_SCRUTINI) {
    const r = ui.alert('Sovrascrivo il foglio "Scrutini"?',
      'Il foglio contiene dati non generati dallo script e verrà riscritto.', ui.ButtonSet.YES_NO);
    if (r !== ui.Button.YES) return;
  }

  const fine = cfg.finePrimo.getTime();
  const periodo = d => (d instanceof Date && d.getTime() <= fine ? 0 : 1);

  // dati[materia][nome] = [primo periodo, secondo periodo], ognuno { voti: [{voto, tipo}], saltate }
  const dati = {};
  const cella = (mat, nome, p) => {
    dati[mat] = dati[mat] || {};
    dati[mat][nome] = dati[mat][nome] || [{ voti: [], saltate: 0 }, { voti: [], saltate: 0 }];
    return dati[mat][nome][p];
  };

  // Voti delle verifiche: effettivo se presente, altrimenti calcolato
  cfg.materie.forEach(m => {
    const f = ss.getSheetByName(m.foglio);
    if (!f) return;
    trovaBlocchi_(f).forEach(b => {
      if (!b.studenti.some(s => s.frazioni.some(isNum_))) return;   // verifica non ancora corretta
      b.studenti.forEach(s => {
        // Assenza alla data fissata: conta nel periodo della data fissata, anche se poi recuperata
        const assente = String(s.votoEff).trim().toUpperCase() === 'A' || !s.frazioni.some(isNum_);
        if (assente || s.recupero) cella(m.materia, s.nome, periodo(b.data)).saltate++;
        if (assente) return;
        // Il voto conta nel periodo in cui la verifica è stata effettivamente svolta
        const c = cella(m.materia, s.nome, periodo(s.recupero || b.data));
        if (isNum_(s.votoEff)) c.voti.push({ voto: s.votoEff, tipo: 'Scritto' });
        else if (isNum_(s.votoCalc)) c.voti.push({ voto: s.votoCalc, tipo: 'Scritto' });
      });
    });
  });

  // Altri voti (orali, pratici, scritti fuori dai fogli verifiche)
  const sa = ss.getSheetByName(VRF.F_ALTRI);
  if (sa) {
    sa.getDataRange().getValues().slice(1).forEach(r => {
      const m = cfg.materie.find(x => x.materia === String(r[1]).trim());
      if (!m || !(r[0] instanceof Date) || !isNum_(r[4]) || String(r[3]).trim() === '') return;
      cella(m.materia, String(r[3]).trim(), periodo(r[0]))
        .voti.push({ voto: r[4], tipo: String(r[2]).trim() || 'Orale' });
    });
  }

  // --- Costruzione del foglio ----------------------------------------
  const N_COL = 14;
  const valori = [];
  const sezioni = [];
  const fineTxt = formattaData_(cfg.finePrimo, ss);
  const media = arr => arr.reduce((a, x) => a + x, 0) / arr.length;
  const riga = () => new Array(N_COL).fill('');

  cfg.materie.forEach(m => {
    if (!dati[m.materia]) return;
    const nomi = studenti.map(s => s.nome);
    Object.keys(dati[m.materia]).forEach(n => { if (!nomi.includes(n)) nomi.push(n); });

    const inizio = valori.length + 1;
    const titolo = riga(); titolo[0] = m.materia;
    valori.push(titolo);
    const periodi = riga();
    periodi[1] = '1° periodo (fino al ' + fineTxt + ')';
    periodi[7] = '2° periodo';
    periodi[13] = 'Anno';
    valori.push(periodi);
    valori.push(['Studente', 'Voti', 'N', 'Scritti', 'Assenze verifiche', 'Media', 'Proposta',
                 'Voti', 'N', 'Scritti', 'Assenze verifiche', 'Media', 'Proposta', 'Media']);

    nomi.forEach(nome => {
      const per = dati[m.materia][nome] || [{ voti: [], saltate: 0 }, { voti: [], saltate: 0 }];
      const r = [nome];
      per.forEach(c => {
        const voti = c.voti.map(x => x.voto);
        const mp = voti.length ? media(voti) : '';
        r.push(
          c.voti.map(x => numIt_(x.voto) + (x.tipo === 'Scritto' ? '' : ' (' + x.tipo.charAt(0) + ')')).join('   '),
          voti.length,
          c.voti.filter(x => x.tipo === 'Scritto').length,
          c.saltate,
          mp,
          voti.length ? Math.max(cfg.votoMinimo, Math.round(mp)) : '');
      });
      const tutti = per[0].voti.concat(per[1].voti).map(x => x.voto);
      r.push(tutti.length ? media(tutti) : '');
      valori.push(r);
    });
    sezioni.push({ inizio, nStudenti: nomi.length, materia: m });
    valori.push(riga());
  });

  if (sezioni.length === 0) {
    ui.alert('Non ho trovato voti né nei fogli verifiche né in "Altri voti".');
    return;
  }

  const sh = foglioRigenerato_(ss, VRF.F_SCRUTINI);
  sh.getRange(1, 1, valori.length, N_COL).setValues(valori);
  sh.getRange(1, 1).setNote(VRF.MARCATORE_SCRUTINI);

  const regole = [];
  sezioni.forEach(s => {
    const r = s.inizio, s1 = r + 3, nS = s.nStudenti;
    sh.getRange(r, 1, 1, N_COL).setFontWeight('bold').setFontSize(12).setBackground('#bdbdbd');
    sh.getRange(r + 1, 2, 1, 6).merge();
    sh.getRange(r + 1, 8, 1, 6).merge();
    sh.getRange(r + 1, 1, 2, N_COL).setFontWeight('bold').setHorizontalAlignment('center');
    sh.getRange(r + 2, 1).setHorizontalAlignment('left');
    sh.getRange(r + 2, 1, 1, N_COL).setWrap(true);
    [5, 11].forEach(c => sh.getRange(r + 2, c).setNote(
      'Verifiche a cui lo studente era assente nella data fissata, recuperate o no.'));
    if (nS === 0) return;
    sh.getRange(s1, 3, nS, 5).setHorizontalAlignment('center');
    sh.getRange(s1, 9, nS, 6).setHorizontalAlignment('center');
    [6, 12, 14].forEach(c => sh.getRange(s1, c, nS, 1).setNumberFormat('0.00'));
    [7, 13].forEach(c => sh.getRange(s1, c, nS, 1).setNumberFormat('0').setFontWeight('bold'));
    sh.getRange(r + 2, 1, nS + 1, N_COL)
      .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);

    // Arancione: meno valutazioni (o scritti) del minimo previsto
    [[3, s.materia.minVal], [4, s.materia.minScritti], [9, s.materia.minVal], [10, s.materia.minScritti]]
      .forEach(([c, min]) => {
        if (!(min > 0)) return;
        const rg = sh.getRange(s1, c, nS, 1);
        const a1 = rg.getCell(1, 1).getA1Notation();
        regole.push(regolaFormula_('=' + a1 + '<' + min, '#fce5cd', '#b45f06', rg));
      });
    // Proposte insufficienti in rosso
    [7, 13].forEach(c => {
      const rg = sh.getRange(s1, c, nS, 1);
      const a1 = rg.getCell(1, 1).getA1Notation();
      regole.push(regolaFormula_('=AND(ISNUMBER(' + a1 + ');' + a1 + '<' + frazione_(cfg.sogliaSuff) + ')',
        '#f4cccc', '#990000', rg));
    });
  });
  sh.setConditionalFormatRules(regole);

  sh.setFrozenColumns(1);
  sh.autoResizeColumn(1);
  sh.setColumnWidths(2, 1, 160);
  sh.setColumnWidths(8, 1, 160);
  sh.setColumnWidths(3, 5, 60);
  sh.setColumnWidths(9, 6, 60);
  sh.activate();
  ss.toast('Riepilogo aggiornato. In arancione chi è sotto il numero minimo di valutazioni.',
    'Scrutini', 6);
}

/* ================================================================== */
/*  Lettura dei dati                                                   */
/* ================================================================== */

function leggiConfig_(ss, ui) {
  const sh = ss.getSheetByName(VRF.F_CONFIG);
  if (!sh) {
    if (ui) ui.alert('Manca il foglio "Configurazione": usa Verifiche → Prepara file classe.');
    return null;
  }
  const v = sh.getDataRange().getValues();
  const par = {};
  for (let i = 1; i < v.length && String(v[i][0]).trim() !== ''; i++) {
    par[String(v[i][0]).trim()] = v[i][1];
  }
  const h = v.findIndex(r => String(r[0]).trim() === 'Foglio');
  const materie = [];
  if (h >= 0) {
    for (let j = h + 1; j < v.length && String(v[j][0]).trim() !== ''; j++) {
      const materia = String(v[j][1]).trim();
      materie.push({
        foglio: String(v[j][0]).trim(),
        materia,
        sigla: String(v[j][2]).trim() || materia,
        griglia: String(v[j][3]).trim() || materia,
        minVal: Number(v[j][4]) || 0,
        minScritti: Number(v[j][5]) || 0,
        // "Inserimento punteggi" per la materia (colonna G): vuoto = impostazione della classe
        modalitaPunti: String(v[j][6] || '').trim() === '' ? null : /punt/i.test(String(v[j][6])),
      });
    }
  }
  if (materie.length === 0) {
    if (ui) ui.alert('Nel foglio "Configurazione" manca la tabella delle materie (intestazione "Foglio").');
    return null;
  }
  const num = (x, def) => (isNum_(x) ? x : def);
  const defEmail = nome => (VRF.PARAMETRI_EMAIL.find(p => p[0] === nome) || ['', ''])[1];
  const tz = ss.getSpreadsheetTimeZone();
  const esclusi = giorniEsclusi_(par['Email: giorni esclusi'], tz);
  return {
    finePrimo: par['Fine primo periodo'] instanceof Date ? par['Fine primo periodo'] : null,
    sogliaSuff: num(par['Soglia sufficienza'], 6),
    sogliaBuono: num(par['Soglia buono'], 8),
    quotaOk: num(par['Quota obiettivo raggiunto'], 0.75),
    quotaRec: num(par['Quota da recuperare'], 0.5),
    votoMinimo: num(par['Voto minimo in pagella'], 1),
    cartella: String(par['Cartella schede'] || 'Schede verifiche'),
    colonnaPercorso: String(par['Colonna percorso'] || 'Percorso').trim(),
    valoreEscluso: String(par['Escludi dalle verifiche se'] || 'PEI differenziato').trim(),
    modalitaPunti: /punt/i.test(String(par['Inserimento punteggi'] || '')),
    colonnaEmail: String(par['Colonna email'] || defEmail('Colonna email')).trim(),
    oggettoEmail: String(par['Oggetto email'] || defEmail('Oggetto email')),
    testoEmail: String(par['Testo email'] || defEmail('Testo email')),
    // Prova attiva salvo "no" (o casella non spuntata): per sicurezza il default è la prova
    provaEmail: !(par['Email: modalità prova'] === false ||
      /^no?$/i.test(String(par['Email: modalità prova']).trim())),
    giorniInvio: giorniInvio_(par['Email: giorni di invio']),
    invioDa: minutiDelGiorno_(par['Email: dalle ore'], tz, 7 * 60),
    invioA: minutiDelGiorno_(par['Email: alle ore'], tz, 17 * 60),
    giorniEsclusi: esclusi.giorni,
    esclusiNonValidi: esclusi.nonValidi,
    materie,
  };
}

function materiaDiFoglio_(cfg, nomeFoglio) {
  return cfg.materie.find(m => m.foglio === nomeFoglio) || null;
}

function infoGriglia_(ss, colonna) {
  const sh = ss.getSheetByName(VRF.F_GRIGLIA);
  if (!sh) return null;
  const v = sh.getDataRange().getValues();
  if (String(v[0][0]).trim() !== VRF.INTEST_GRIGLIA) return null;
  const idx = v[0].map(x => String(x).trim()).indexOf(colonna);
  if (idx < 1) return null;
  return {
    rif: "'" + VRF.F_GRIGLIA + "'!R2C1:R" + v.length + 'C' + (idx + 1),
    indice: idx + 1,
  };
}

function obiettiviMateria_(ss, materia) {
  const sh = ss.getSheetByName(VRF.F_OBIETTIVI);
  if (!sh) return [];
  return sh.getDataRange().getValues().slice(1)
    .filter(r => String(r[0]).trim().toLowerCase() === materia.toLowerCase() && String(r[1]).trim() !== '')
    .map(r => ({
      codice: String(r[1]).trim(),
      descrizione: String(r[2]).trim(),
      competenza: r[3] === undefined ? '' : String(r[3]).trim(),
    }));
}

/**
 * Elenco studenti: { numero, nome, escluso }.
 * "escluso" è vero se la colonna del percorso contiene il valore di esclusione (PEI differenziato).
 */
function leggiStudenti_(ss, ui, cfg) {
  const sh = ss.getSheetByName(VRF.F_STUDENTI);
  if (!sh) {
    ui.alert('Manca il foglio "' + VRF.F_STUDENTI + '".');
    return null;
  }
  const v = sh.getDataRange().getValues();
  const cP = v[0].map(x => String(x).trim().toLowerCase()).indexOf(cfg.colonnaPercorso.toLowerCase());
  const escl = cfg.valoreEscluso.toLowerCase();
  const cE = v[0].map(x => String(x).trim().toLowerCase()).indexOf(cfg.colonnaEmail.toLowerCase());
  const studenti = v.slice(1)
    .filter(r => String(r[1]).trim() !== '')
    .map(r => ({
      numero: r[0],
      nome: String(r[1]).trim(),
      escluso: cP >= 0 && escl !== '' && String(r[cP]).trim().toLowerCase() === escl,
      email: cE >= 0 ? String(r[cE]).trim() : '',
    }));
  if (studenti.length === 0) {
    ui.alert('Nel foglio "' + VRF.F_STUDENTI + '" non ci sono studenti.');
    return null;
  }
  return studenti;
}

/** Riconosce le verifiche nel formato attuale e ne restituisce i dati. */
function trovaBlocchi_(foglio) {
  const v = foglio.getDataRange().getValues();
  const blocchi = [];
  for (let i = 1; i + 3 < v.length; i++) {
    const r = v[i];
    if (r[0] !== VRF_ETI.N || r[1] !== VRF_ETI.NOME) continue;
    if (v[i + 1][1] !== VRF_ETI.RICHIESTA || v[i + 2][1] !== VRF_ETI.OBIETTIVO ||
        v[i + 3][1] !== VRF_ETI.MAX) continue;            // formato vecchio
    const cTot = r.indexOf(VRF_ETI.TOT);
    if (cTot < 3) continue;

    const studenti = [];
    let j = i + 4;
    while (j < v.length && String(v[j][1]).trim() !== '') {
      studenti.push({
        nome: String(v[j][1]).trim(),
        frazioni: v[j].slice(2, cTot)
          .map(x => (String(x).trim().toLowerCase() === VRF_ETI.ESONERO ? VRF_ETI.ESONERO : x)),
        su20: v[j][cTot + 1],
        votoCalc: v[j][cTot + 2],
        votoEff: v[j][cTot + 3],
        recupero: r[cTot + 4] === VRF_ETI.RECUPERO && v[j][cTot + 4] instanceof Date ? v[j][cTot + 4] : null,
      });
      j++;
    }
    // Verifiche in punti: le celle diventano quote (punti / massimo), così schede, mappe
    // e scrutini lavorano sempre su quote. Senza modalità (verifiche vecchie) = quote.
    const massimi = v[i + 3].slice(2, cTot);
    if (String(v[i - 1][VRF_ETI.C_MODALITA - 1]).trim() === VRF_ETI.MOD_PUNTI) {
      studenti.forEach(st => {
        st.frazioni = st.frazioni.map((x, k) =>
          isNum_(x) && Number(massimi[k]) > 0 ? x / Number(massimi[k]) : x);
      });
    }
    blocchi.push({
      rigaData: i,              // riga (base 1) della data
      rigaFine: j + 4,          // ultima riga delle statistiche
      data: v[i - 1][0],
      etichette: r.slice(2, cTot).map(String),
      richieste: v[i + 1].slice(2, cTot),
      obiettivi: v[i + 2].slice(2, cTot),
      massimi: v[i + 3].slice(2, cTot),
      studenti,
    });
    i = j;
  }
  return blocchi;
}

function bloccoSelezionato_(ss, ui, cfg) {
  const foglio = ss.getActiveSheet();
  const materia = materiaDiFoglio_(cfg, foglio.getName());
  if (!materia) {
    ui.alert('Spostati su un foglio di verifiche e clicca su una cella della verifica.');
    return null;
  }
  const riga = foglio.getActiveCell().getRow();
  const blocco = trovaBlocchi_(foglio).find(b => riga >= b.rigaData && riga <= b.rigaFine);
  if (!blocco) {
    ui.alert('Clicca su una cella della verifica (per esempio sulla data) e riprova.');
    return null;
  }
  return { foglio, materia, blocco };
}

/* ================================================================== */
/*  Input                                                              */
/* ================================================================== */

function chiediData_(ui, titolo, testo, vuotoOggi) {
  const r = ui.prompt(titolo, testo, ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return null;
  const t = r.getResponseText().trim();
  if (t === '' && vuotoOggi) {
    const oggi = new Date();
    return new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
  }
  const m = t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/);
  if (m) {
    const g = Number(m[1]), mese = Number(m[2]);
    const anno = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const d = new Date(anno, mese - 1, g);
    if (d.getFullYear() === anno && d.getMonth() === mese - 1 && d.getDate() === g) return d;
  }
  ui.alert('Data non valida: "' + t + '". Usa il formato GG/MM/AAAA.');
  return null;
}

/** "2+3 4 1+1+1,5" → 1a (2), 1b (3), 2 (4), 3a (1), 3b (1), 3c (1,5) */
function chiediStruttura_(ui) {
  const r = ui.prompt('Esercizi e punteggi',
    'Scrivi i punti di ogni esercizio separati da spazi; unisci i sottopunti con "+".\n' +
    'Esempio:  2+3  4  1+1+1,5   →   1a, 1b, 2, 3a, 3b, 3c', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return null;
  const t = r.getResponseText().trim();
  const esercizi = t === '' ? [] : t.split(/\s+/);
  const etichette = [], massimi = [];
  for (let i = 0; i < esercizi.length; i++) {
    const parti = esercizi[i].split('+');
    for (let j = 0; j < parti.length; j++) {
      const punti = Number(parti[j].replace(',', '.'));
      if (!(punti > 0)) {
        ui.alert('Valore non valido "' + parti[j] + '" nell\'esercizio ' + (i + 1) + '.');
        return null;
      }
      etichette.push(parti.length === 1 ? String(i + 1) : (i + 1) + String.fromCharCode(97 + j));
      massimi.push(punti);
    }
  }
  if (etichette.length === 0) {
    ui.alert('Non hai inserito nessun esercizio.');
    return null;
  }
  return { etichette, massimi, totale: massimi.reduce((a, b) => a + b, 0) };
}

/* ================================================================== */
/*  Utilità                                                            */
/* ================================================================== */

/** Restituisce il foglio svuotato (contenuti, formati, note, unioni, colori), creandolo se manca. */
function foglioRigenerato_(ss, nome) {
  const sh = ss.getSheetByName(nome) || ss.insertSheet(nome, ss.getNumSheets());
  if (sh.getLastRow() > 0) {
    const tutto = sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns());
    tutto.breakApart();
    tutto.clearNote();
  }
  sh.getBandings().forEach(b => b.remove());
  sh.setConditionalFormatRules([]);
  sh.clear();
  return sh;
}

function cartellaSchede_(ss, nome) {
  const genitori = DriveApp.getFileById(ss.getId()).getParents();
  const base = genitori.hasNext() ? genitori.next() : DriveApp.getRootFolder();
  return sottocartella_(base, nome);
}

function sottocartella_(cartella, nome) {
  const esistenti = cartella.getFoldersByName(nome);
  return esistenti.hasNext() ? esistenti.next() : cartella.createFolder(nome);
}

function regolaFormula_(formula, sfondo, testo, range) {
  return SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied(formula).setBackground(sfondo).setFontColor(testo)
    .setRanges([range]).build();
}

/** 0.75 → "75/100": nessun decimale nelle formule, che altrimenti dipenderebbero dalla lingua. */
function frazione_(x) {
  return Math.round(x * 100) + '/100';
}

function isNum_(x) {
  return typeof x === 'number' && !isNaN(x);
}

function numIt_(x) {
  return String(x).replace('.', ',');
}

function formattaData_(d, ss, formato) {
  if (!(d instanceof Date)) return String(d);
  return Utilities.formatDate(d, ss.getSpreadsheetTimeZone(), formato || 'dd/MM/yyyy');
}

function mostraLink_(titolo, testo, url) {
  const html = HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif;font-size:14px"><p>' + testo + '</p>' +
    '<p><a href="' + url + '" target="_blank">Apri</a></p></div>'
  ).setWidth(380).setHeight(150);
  SpreadsheetApp.getUi().showModalDialog(html, titolo);
}
