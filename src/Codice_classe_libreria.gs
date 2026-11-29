// Verifiche – valutazione e feedback in Fogli Google
// Copyright (c) 2026 Alessandro Ferrarini
// SPDX-License-Identifier: EUPL-1.2
// Distribuito con la Licenza Pubblica dell'Unione Europea (EUPL) v. 1.2: vedi il file LICENSE.

/**
 * Script del file di classe: crea il menu e passa le chiamate alla libreria.
 * Sostituisci "Verifiche" con l'identificatore che hai dato alla tua libreria.
 * Se hai già una funzione onOpen, aggiungi solo la riga Verifiche.creaMenuVerifiche().
 */

function onOpen() { Verifiche.creaMenuVerifiche(); }

function preparaFile()      { Verifiche.preparaFile(); }
function nuovaVerifica()    { Verifiche.nuovaVerifica(); }
function generaSchede()     { Verifiche.generaSchede(); }
function dividiSchede()     { Verifiche.dividiSchede(); }
function inviaSchede()      { Verifiche.inviaSchede(); }
function inviaOraCoda()      { Verifiche.inviaOraCoda(); }
function annullaInviiProgrammati() { Verifiche.annullaInviiProgrammati(); }
// Chiamata dall'attivatore degli invii programmati: non rinominarla
function inviaCodaEmail()   { Verifiche.inviaCodaEmail(); }
function aggiornaMappe()    { Verifiche.aggiornaMappe(); }
function aggiornaScrutini() { Verifiche.aggiornaScrutini(); }
