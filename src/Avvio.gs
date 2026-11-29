// Verifiche – valutazione e feedback in Fogli Google
// Copyright (c) 2026 Alessandro Ferrarini
// SPDX-License-Identifier: EUPL-1.2
// Distribuito con la Licenza Pubblica dell'Unione Europea (EUPL) v. 1.2: vedi il file LICENSE.

/**
 * Avvio per l'installazione "semplice" (codice copiato nel file di classe).
 * Va nello stesso progetto Apps Script di Verifiche.gs: crea il menu "Verifiche"
 * all'apertura del foglio. Se il progetto ha già una funzione onOpen, aggiungi solo
 * la riga creaMenuVerifiche(); dentro quella esistente.
 */
function onOpen() {
  creaMenuVerifiche();
}
