/**
 * MERILIA — Google Apps Script du pre-save
 *
 * - Inscription (envoyée par le site) : ajoute une ligne dans l'onglet du morceau
 *   (ex : onglet "ACCELERE", "DETAIL"…). L'onglet est créé tout seul s'il n'existe pas.
 * - Lecture (demandée par admin.html) : renvoie les inscrits de tous les onglets,
 *   UNIQUEMENT si la clé secrète est correcte.
 *
 * Méthodes enregistrées : INSTAGRAM, TIKTOK, et SMS (anciens inscrits par numéro).
 *
 * INSTALLATION / MISE À JOUR :
 * 1. Google Sheet → Extensions → Apps Script → remplace tout le code par ce fichier → Enregistrer.
 * 2. (première fois seulement) ⚙️ Paramètres du projet → Propriétés du script → Ajouter :
 *      Propriété : ADMIN_KEY      Valeur : une longue phrase secrète (ex : 30 caractères au hasard)
 * 3. Déployer → Gérer les déploiements → ✏️ (crayon) sur le déploiement existant
 *      → Version : "Nouvelle version" → Déployer.
 *    ⚠️ Ne crée PAS un nouveau déploiement : l'URL changerait et le site ne pourrait plus envoyer les inscriptions.
 * 4. (première fois seulement) Dans admin.html → onglet "Inscrits pre-save" → colle la même clé.
 */

// Colonnes écrites pour chaque inscription
var HEADERS = ['Date', 'Username / Numéro', 'Méthode', 'Titre'];
var LIST_PREFIX = 'MERILIA-LIST\n';

function doPost(e) {
  try {
    var raw = e.postData.contents;

    // Lecture admin : format volontairement non-JSON (un ancien script le rejette sans rien écrire)
    if (raw.indexOf(LIST_PREFIX) === 0) {
      return listSubscribers_(raw.slice(LIST_PREFIX.length).trim());
    }
    return addSubscriber_(JSON.parse(raw));
  } catch (err) {
    return json_({ status: 'error', message: String(err && err.message || err) });
  }
}

// Le lien direct dans un navigateur ne renvoie rien de sensible
function doGet() {
  return ContentService.createTextOutput('MERILIA Pre-Save API — OK').setMimeType(ContentService.MimeType.TEXT);
}

// ─── Inscription ─────────────────────────────────────────────────────────────
function addSubscriber_(data) {
  var date = data.date || Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM/yyyy HH:mm:ss');
  var contact = String(data.contact || '').trim().slice(0, 100);
  if (!contact) return json_({ status: 'error', message: 'contact manquant' });

  var method = methodName_(data.method);
  var track = String(data.track || '').slice(0, 100);

  // Le verrou évite que deux inscriptions simultanées s'écrivent sur la même ligne
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = sheetFor_(data.sheet || track);
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
    sheet.appendRow([text_(date), text_(contact), method, text_(track)]);
    return json_({ status: 'ok', sheet: sheet.getName() });
  } finally {
    lock.releaseLock();
  }
}

// Nom de la méthode écrit dans la colonne "Méthode"
function methodName_(value) {
  var m = String(value || '').toLowerCase();
  if (m === 'tiktok' || m === 'tt') return 'TIKTOK';
  if (m === 'sms' || m === 'tel' || m === 'phone') return 'SMS';
  return 'INSTAGRAM';
}

// Toujours écrit comme du texte : le préfixe ' garde le 0 des numéros de téléphone
// et empêche qu'un pseudo comme "=IMPORTXML(...)" soit exécuté comme une formule.
// (L'apostrophe n'apparaît pas dans la cellule ni dans ce que lit l'admin.)
function text_(value) {
  return "'" + String(value);
}

// Onglet du morceau (nom comparé sans accents ni majuscules), créé si besoin
function sheetFor_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var wanted = normalize_(name);
  if (!wanted) return ss.getSheets()[ss.getSheets().length - 1];
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (normalize_(sheets[i].getName()) === wanted) return sheets[i];
  }
  return ss.insertSheet(String(name).toUpperCase().slice(0, 90));
}

// ─── Lecture pour l'admin ────────────────────────────────────────────────────
function listSubscribers_(key) {
  var expected = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!expected || !key || key !== expected) {
    Utilities.sleep(800); // ralentit les essais au hasard
    return json_({ status: 'unauthorized' });
  }

  var sheets = SpreadsheetApp.getActiveSpreadsheet().getSheets().map(function (sheet) {
    return { name: sheet.getName(), rows: sheet.getDataRange().getDisplayValues() };
  });
  return json_({ status: 'ok', sheets: sheets });
}

// ─── Utilitaires ─────────────────────────────────────────────────────────────
function normalize_(str) {
  return String(str || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
