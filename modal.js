/**
 * MERILIA - Pre-Save Modal Component
 * Modale universelle de pré-sauvegarde (Instagram / TikTok) partagée entre les pages.
 * 
 * Inclus automatiquement :
 * - Les styles CSS isolés et animations (shake, fade, transitions fluides)
 * - La structure HTML du formulaire et de l'état de succès
 * - La bascule dynamique Instagram / TikTok avec focus immédiat du curseur
 * - La soumission vers Google Apps Script
 * - La mémorisation de l'état validé jusqu'au rechargement de page (F5)
 * - L'API globale : window.openPreSaveModal(release) & window.closeModal()
 */

(function () {
  'use strict';

  // 1. Injection des styles CSS de la modale
  const MODAL_CSS = `
    /* ============================================
       MODALE PRE-SAVE UNIVERSELLE (MERILIA)
       ============================================ */
    .modal-ov {
      position: fixed;
      inset: 0;
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0);
      pointer-events: none;
      transition: background .4s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .modal-ov.active {
      background: rgba(0, 0, 0, 0.7);
      pointer-events: auto;
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
    }

    .modal-card {
      width: 92%;
      max-width: 420px;
      background: var(--bg2, #0e0e12);
      border: 1px solid var(--card-border, rgba(255, 255, 255, 0.08));
      border-radius: 28px;
      padding: 32px 24px;
      transform: translate(-50%, -40%) scale(0.92);
      opacity: 0;
      position: absolute;
      top: 50%;
      left: 50%;
      transition: all .4s cubic-bezier(0.16, 1, 0.3, 1);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85);
      max-height: 90vh;
      overflow-y: auto;
      box-sizing: border-box;
    }

    .modal-ov.active .modal-card {
      transform: translate(-50%, -50%) scale(1);
      opacity: 1;
    }

    .modal-card.keyboard-up {
      transform: translate(-50%, -65%) scale(1) !important;
    }

    .modal-icon {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: var(--silver-dim, rgba(192, 192, 204, 0.1));
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
    }

    .modal-icon svg {
      width: 22px;
      height: 22px;
      fill: none;
      stroke: var(--silver-bright, #eeeef4);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .modal-title-text {
      font-size: 20px;
      font-weight: 800;
      color: #fff;
      margin-bottom: 6px;
      text-align: center;
      font-family: var(--font, sans-serif);
    }

    .modal-text {
      font-size: 13.5px;
      line-height: 1.5;
      color: var(--t2, rgba(240, 240, 248, 0.75));
      margin-bottom: 24px;
      text-align: center;
      font-family: var(--font, sans-serif);
    }

    .option-toggle {
      display: flex;
      background: rgba(255, 255, 255, 0.04);
      padding: 4px;
      border-radius: 14px;
      margin-bottom: 20px;
      border: 1px solid var(--card-border, rgba(255, 255, 255, 0.08));
    }

    .option-btn {
      flex: 1;
      padding: 10px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--t3, rgba(220, 220, 230, 0.45));
      cursor: pointer;
      border-radius: 10px;
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      border: none;
      background: transparent;
      font-family: var(--font, sans-serif);
    }

    .option-btn.active {
      background: rgba(255, 255, 255, 0.12);
      color: var(--silver-bright, #eeeef4);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
    }

    .input-group {
      margin-bottom: 20px;
      text-align: left;
    }

    .input-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--t3, rgba(220, 220, 230, 0.45));
      margin-bottom: 8px;
      display: block;
      font-weight: 600;
      font-family: var(--font, sans-serif);
    }

    .handle-input-wrap {
      position: relative;
      width: 100%;
    }

    .handle-input {
      width: 100%;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--card-border, rgba(255, 255, 255, 0.08));
      border-radius: 14px;
      padding: 16px 16px 16px 36px;
      color: #fff;
      font-family: var(--font, sans-serif);
      font-size: 16px;
      outline: none;
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      box-sizing: border-box;
    }

    .handle-input::placeholder {
      color: rgba(255, 255, 255, 0.25);
    }

    .handle-input:focus {
      border-color: var(--silver-bright, #eeeef4);
      background: rgba(255, 255, 255, 0.07);
      box-shadow: 0 0 15px var(--silver-glow, rgba(192, 192, 204, 0.25));
    }

    .at-prefix {
      position: absolute;
      left: 16px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--t3, rgba(220, 220, 230, 0.45));
      font-weight: 600;
      pointer-events: none;
    }

    .handle-input.error-input {
      border-color: #ff4d4d !important;
      box-shadow: 0 0 15px rgba(255, 77, 77, 0.4) !important;
      background: rgba(255, 77, 77, 0.05);
    }

    .modal-card .cta-btn {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      max-width: 100%;
      padding: 18px 24px;
      font-family: var(--font, sans-serif);
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #060608;
      background: linear-gradient(135deg, #999, var(--silver-light, #e2e2ee), #fff, var(--silver-light, #e2e2ee), #999);
      background-size: 400% 400%;
      border: none;
      border-radius: 50px;
      cursor: pointer;
      outline: none;
      overflow: hidden;
      transition: all .35s cubic-bezier(0.16, 1, 0.3, 1);
      box-shadow: 0 8px 30px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.6);
    }

    .modal-card .cta-btn:hover {
      transform: translateY(-2px) scale(1.01);
    }

    .modal-card .cta-btn:active {
      transform: translateY(1px) scale(.98);
    }

    .success-state {
      display: none;
      text-align: center;
      padding: 16px 0;
    }

    .success-state h3 {
      font-size: 22px;
      margin-bottom: 10px;
      color: var(--silver-bright, #eeeef4);
      font-family: var(--font, sans-serif);
    }

    .success-state p {
      color: var(--t2, rgba(240, 240, 248, 0.75));
      font-size: 14px;
      line-height: 1.5;
      font-family: var(--font, sans-serif);
    }

    .success-icon {
      width: 58px;
      height: 58px;
      background: var(--silver-bright, #eeeef4);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
      animation: scaleIn .5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }

    .success-icon svg {
      width: 30px;
      height: 30px;
      fill: none;
      stroke: var(--bg, #060608);
      stroke-width: 3;
    }

    .spotify-prompt {
      margin-top: 20px;
      padding-top: 20px;
      border-top: 1px solid var(--card-border, rgba(255, 255, 255, 0.08));
      display: none;
    }

    .btn-spotify {
      background: linear-gradient(135deg, #1db954, #1ed760, #1db954) !important;
      color: #000 !important;
      box-shadow: 0 4px 20px rgba(29, 185, 84, 0.3) !important;
      margin-top: 10px;
    }

    .btn-later {
      background: transparent !important;
      border: 1px solid var(--card-border, rgba(255, 255, 255, 0.08)) !important;
      color: var(--t3, rgba(220, 220, 230, 0.45)) !important;
      box-shadow: none !important;
      margin-top: 8px;
      font-size: 11px !important;
      padding: 12px 20px !important;
      cursor: pointer;
      border-radius: 50px;
      font-family: var(--font, sans-serif);
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .btn-later:hover {
      border-color: var(--t2, rgba(240, 240, 248, 0.75)) !important;
      color: var(--t2, rgba(240, 240, 248, 0.75)) !important;
    }

    /* ── Refonte UI : poignée, bouton fermer, sélecteur plus grand ── */
    .modal-handle {
      display: none;
      width: 38px;
      height: 4px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.18);
      margin: -14px auto 18px;
    }

    .modal-close {
      position: absolute;
      top: 14px;
      right: 14px;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(255, 255, 255, 0.04);
      color: var(--t2, rgba(240, 240, 248, 0.75));
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: color .25s ease, background-color .25s ease, border-color .25s ease;
    }

    .modal-close svg {
      width: 14px;
      height: 14px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.4;
      stroke-linecap: round;
    }

    .modal-close:hover,
    .modal-close:focus-visible {
      color: #fff;
      background: rgba(255, 255, 255, 0.1);
      border-color: rgba(255, 255, 255, 0.25);
    }

    .option-btn {
      min-height: 44px;
      font-size: 12px !important;
    }

    .modal-card :focus-visible {
      outline: 2px solid rgba(255, 255, 255, 0.85);
      outline-offset: 3px;
    }

    /* Après l'inscription : suivre MERILIA */
    .follow-prompt {
      margin-top: 22px;
      padding-top: 20px;
      border-top: 1px solid rgba(255, 255, 255, 0.07);
    }

    .follow-prompt[hidden] {
      display: none;
    }

    .follow-prompt p {
      font-size: 13px !important;
      color: var(--t2, rgba(240, 240, 248, 0.75)) !important;
      margin-bottom: 12px !important;
    }

    .follow-links {
      display: flex;
      gap: 10px;
    }

    .follow-link {
      flex: 1;
      min-height: 46px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      border-radius: 50px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #fff;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      text-decoration: none;
      transition: background-color .25s ease, border-color .25s ease;
    }

    .follow-link svg {
      width: 16px;
      height: 16px;
      fill: currentColor;
    }

    .follow-link:hover,
    .follow-link:focus-visible {
      background: rgba(255, 255, 255, 0.06);
      border-color: rgba(255, 255, 255, 0.3);
    }

    /* Téléphone : volet qui monte du bas (comme la fenêtre d'écoute) */
    @media (max-width: 640px) {
      .modal-card {
        top: auto;
        bottom: var(--kb-offset, 0px);
        left: 0;
        width: 100%;
        max-width: none;
        border-radius: 28px 28px 0 0;
        border-bottom: none;
        padding: 30px 22px calc(26px + env(safe-area-inset-bottom, 0px));
        transform: translateY(100%);
        opacity: 1;
        max-height: 92vh;
      }

      .modal-ov.active .modal-card,
      .modal-card.keyboard-up {
        transform: translateY(0) !important;
      }

      .modal-handle {
        display: block;
      }

      .modal-close {
        top: 16px;
        right: 16px;
      }
    }

    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-8px); }
      75% { transform: translateX(8px); }
    }
    @keyframes scaleIn {
      0% { transform: scale(0); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `;

  // 2. Structure HTML de la modale
  const MODAL_HTML = `
    <div class="modal-ov" id="modal" role="dialog" aria-modal="true" aria-hidden="true">
      <div class="modal-card">
        <div class="modal-handle" aria-hidden="true"></div>
        <button type="button" class="modal-close" id="modal-close" aria-label="Fermer">
          <svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
        <div class="modal-icon" id="modal-main-icon">
          <svg viewBox="0 0 24 24">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="17.5" cy="6.5" r="1.2" fill="var(--silver-bright, #eeeef4)" stroke="none" />
          </svg>
        </div>

        <div id="modal-content">
          <h3 class="modal-title-text" style="text-align: center;">Rejoindre la liste</h3>
          <p class="modal-text" id="modal-desc">
            Laisse ton Instagram ou ton TikTok pour recevoir le lien de <strong></strong> dès la sortie.
          </p>

          <div class="option-toggle">
            <button type="button" class="option-btn active" id="btn-mode-ig">Instagram</button>
            <button type="button" class="option-btn" id="btn-mode-tt">TikTok</button>
          </div>

          <div class="input-group" id="ig-group">
            <label class="input-label">Ton Instagram</label>
            <div class="handle-input-wrap">
              <span class="at-prefix">@</span>
              <input type="text" id="handle-input" class="handle-input" placeholder="ton_pseudo" autocomplete="off"
                autocapitalize="none" autocorrect="off" spellcheck="false">
            </div>
          </div>

          <div class="input-group" id="tt-group" style="display: none;">
            <label class="input-label">Ton TikTok</label>
            <div class="handle-input-wrap">
              <span class="at-prefix">@</span>
              <input type="text" id="tt-input" class="handle-input" placeholder="ton_pseudo" autocomplete="off"
                autocapitalize="none" autocorrect="off" spellcheck="false">
            </div>
          </div>

          <button class="cta-btn" id="modal-submit-btn" type="button" style="max-width: 100%; width: 100%;">
            Confirmer la pre-save
          </button>
        </div>

        <div id="modal-success" class="success-state">
          <div class="success-icon">
            <svg viewBox="0 0 24 24">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </div>
          <h3>T'es bien inscrit(e) !</h3>
          <p id="success-message">Tu recevras le lien direct vers <strong></strong> en avant-première dès sa sortie. 🔥</p>

          <div class="follow-prompt" id="follow-prompt" hidden>
            <p>En attendant, suis MERILIA pour ne rien rater :</p>
            <div class="follow-links" id="follow-links"></div>
          </div>

          <div id="spotify-prompt" class="spotify-prompt">
            <p style="font-size: 13px; color: var(--t2, #ccc); margin-bottom: 14px;">Veux-tu aussi ajouter <strong class="modal-track-name"></strong> directement sur ton Spotify ?</p>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%;">
              <button class="cta-btn btn-spotify" id="btn-spotify-presave" style="max-width: 100%; width: 100%;">Pre-save sur Spotify</button>
              <button class="cta-btn btn-later" id="btn-spotify-close">Fermer</button>
            </div>
          </div>

          <button class="cta-btn btn-later" id="btn-success-close" style="margin-top: 16px; display: none; width: 100%; max-width: 100%;">Fermer</button>
        </div>
      </div>
    </div>
  `;

  const ICONS = {
    ig: `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><circle cx="12" cy="12" r="5"/><circle cx="17.5" cy="6.5" r="1.2" fill="var(--silver-bright, #eeeef4)" stroke="none"/></svg>`,
    tt: `<svg viewBox="0 0 24 24"><path d="M9 12a4 4 0 1 0 4 4V3c.5 2.7 2.4 4.6 5 5"/></svg>`
  };

  const SHEET_API_URL = (typeof CONFIG !== 'undefined' && CONFIG.presaveApi) || '';

  // ─── Envoi fiable des inscriptions ───────────────────────────────
  // Le script Google laisse environ une requête sur deux sans réponse. On lit donc
  // sa réponse (comme l'admin) au lieu d'envoyer « à l'aveugle » :
  // - sans réponse au bout de 8 s, on relance en parallèle (3 essais au total) ;
  // - tant qu'aucune réponse n'est arrivée, l'inscription reste dans une boîte
  //   d'envoi (localStorage) et repart à la prochaine visite, pendant 14 jours.
  // Un éventuel doublon est ignoré par l'admin.
  const OUTBOX_KEY = 'merilia-presave-outbox';
  const OUTBOX_MAX_AGE = 14 * 864e5;
  const inFlight = new Set();

  function outboxRead() {
    try {
      const list = JSON.parse(localStorage.getItem(OUTBOX_KEY) || '[]');
      return Array.isArray(list) ? list.filter(it => it && it.body && Date.now() - it.t < OUTBOX_MAX_AGE) : [];
    } catch (e) { return []; }
  }
  function outboxWrite(list) {
    try {
      if (list.length) localStorage.setItem(OUTBOX_KEY, JSON.stringify(list));
      else localStorage.removeItem(OUTBOX_KEY);
    } catch (e) { /* stockage indisponible (navigation privée…) : envoi direct seulement */ }
  }
  function outboxAdd(body) {
    const item = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t: Date.now(), body };
    outboxWrite([...outboxRead(), item]);
    return item;
  }
  function outboxRemove(id) {
    outboxWrite(outboxRead().filter(it => it.id !== id));
  }

  function deliver(item) {
    if (!SHEET_API_URL || inFlight.has(item.id)) return;
    inFlight.add(item.id);
    let done = false, launched = 0, failures = 0;
    const MAX = 3;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearInterval(timer);
      inFlight.delete(item.id);
      if (ok) outboxRemove(item.id);
    };
    const launch = () => {
      if (done || launched >= MAX) return;
      launched++;
      // keepalive : l'envoi continue même si le visiteur quitte la page aussitôt
      fetch(SHEET_API_URL, { method: 'POST', body: item.body, keepalive: true })
        .then(res => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.text();
        })
        .then(text => {
          // Le script répond {"status":"ok"} une fois la ligne écrite dans le Sheet
          let data = null;
          try { data = JSON.parse(text); } catch (e) { /* réponse inattendue */ }
          if (data && data.status === 'ok') finish(true);
          else if (data && data.status === 'error') {
            // erreur côté script : on garde l'inscription pour la prochaine visite
            console.warn('[PreSave] le script a refusé l\'inscription', data.message);
            finish(false);
          } else finish(true); // réponse illisible mais arrivée : on ne renvoie pas
        })
        .catch((e) => {
          if (done) return;
          failures++;
          if (failures >= MAX) { console.warn('[PreSave] envoi reporté à la prochaine visite', e); finish(false); }
          else launch();
        });
    };
    const timer = setInterval(() => { if (launched < MAX) launch(); else clearInterval(timer); }, 8000);
    launch();
    // au bout de 45 s sans réponse : on laisse l'inscription en attente pour la prochaine visite
    setTimeout(() => finish(false), 45000);
  }

  // Inscriptions restées en attente lors d'une visite précédente
  function flushOutbox() {
    const list = outboxRead();
    outboxWrite(list); // nettoie les entrées trop anciennes
    list.forEach(deliver);
  }

  let isBackdropClick = false;
  let isSubmitted = false;
  let currentMode = 'ig';
  let activeRelease = null;

  // Initialisation du DOM et des écouteurs
  function initPreSaveModal() {
    // 1. Injecter les styles s'ils ne sont pas déjà présents
    if (!document.getElementById('merilia-presave-modal-styles')) {
      const styleEl = document.createElement('style');
      styleEl.id = 'merilia-presave-modal-styles';
      styleEl.textContent = MODAL_CSS;
      document.head.appendChild(styleEl);
    }

    // 2. Injecter la modale si elle n'existe pas déjà
    let modal = document.getElementById('modal');
    if (!modal) {
      const wrapper = document.createElement('div');
      wrapper.innerHTML = MODAL_HTML.trim();
      modal = wrapper.firstElementChild;
      document.body.appendChild(modal);
    }

    // Éléments du DOM
    const card = modal.querySelector('.modal-card');
    const modalMainIcon = document.getElementById('modal-main-icon');
    const modalContent = document.getElementById('modal-content');
    const modalSuccess = document.getElementById('modal-success');
    const modalDesc = document.getElementById('modal-desc');
    const btnIg = document.getElementById('btn-mode-ig');
    const btnTt = document.getElementById('btn-mode-tt');
    const igGroup = document.getElementById('ig-group');
    const ttGroup = document.getElementById('tt-group');
    const handleInput = document.getElementById('handle-input');
    const ttInput = document.getElementById('tt-input');
    const modalSubmitBtn = document.getElementById('modal-submit-btn');
    const successMsg = document.getElementById('success-message');
    const spotifyPrompt = document.getElementById('spotify-prompt');
    const btnSpotifyPresave = document.getElementById('btn-spotify-presave');
    const btnSpotifyClose = document.getElementById('btn-spotify-close');
    const btnSuccessClose = document.getElementById('btn-success-close');

    // Récupérer le release par défaut (config.js si disponible)
    function resolveRelease(rel) {
      if (rel && typeof rel === 'object') return rel;
      if (window.MERILIA && window.MERILIA.featured()) return window.MERILIA.featured();
      return { title: '' };
    }

    function updateTextsForRelease(rel) {
      const title = rel.title || '';
      if (currentMode === 'ig') {
        modalDesc.innerHTML = `Laisse ton Instagram pour recevoir le lien de <strong>${title}</strong> dès la sortie.`;
      } else {
        modalDesc.innerHTML = `Laisse ton TikTok pour recevoir le lien de <strong>${title}</strong> dès la sortie.`;
      }
      if (successMsg) {
        successMsg.innerHTML = `Tu recevras le lien direct vers <strong>${title}</strong> en avant-première dès sa sortie. 🔥`;
      }
      modal.querySelectorAll('.modal-track-name').forEach(el => el.textContent = title);
    }

    // Bascule Instagram
    btnIg.addEventListener('click', () => {
      currentMode = 'ig';
      btnIg.classList.add('active');
      btnTt.classList.remove('active');
      igGroup.style.display = 'block';
      ttGroup.style.display = 'none';
      modalMainIcon.innerHTML = ICONS.ig;
      updateTextsForRelease(activeRelease || resolveRelease());
      handleInput.focus();
      const len = handleInput.value.length;
      handleInput.setSelectionRange?.(len, len);
    });

    // Bascule TikTok
    btnTt.addEventListener('click', () => {
      currentMode = 'tt';
      btnIg.classList.remove('active');
      btnTt.classList.add('active');
      igGroup.style.display = 'none';
      ttGroup.style.display = 'block';
      modalMainIcon.innerHTML = ICONS.tt;
      updateTextsForRelease(activeRelease || resolveRelease());
      ttInput.focus();
      const len = ttInput.value.length;
      ttInput.setSelectionRange?.(len, len);
    });

    // Gestion des entrées texte
    [handleInput, ttInput].forEach(inp => {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          inp.blur();
          submitPreSave();
        }
      });

      inp.addEventListener('focus', () => {
        if (window.innerWidth < 640) card.classList.add('keyboard-up');
      });

      inp.addEventListener('blur', () => {
        card.classList.remove('keyboard-up');
      });

      inp.addEventListener('input', () => {
        inp.classList.remove('error-input');
      });
    });

    // Soumission du formulaire
    modalSubmitBtn.addEventListener('click', submitPreSave);

    function submitPreSave() {
      let value = '';
      const inputEl = currentMode === 'ig' ? handleInput : ttInput;

      if (currentMode === 'ig') {
        value = handleInput.value.trim().toLowerCase().replace(/^@/, '');
      } else {
        // Pseudo TikTok : lettres, chiffres, « _ » et « . », 2 à 24 caractères (accepte un lien collé)
        const raw = ttInput.value.trim().toLowerCase()
          .replace(/^https?:\/\/(www\.|vm\.)?tiktok\.com\//, '').replace(/^@/, '').replace(/[/?#].*$/, '');
        value = /^[a-z0-9._]{2,24}$/.test(raw) ? raw : '';
      }

      if (!value) {
        inputEl.classList.add('error-input');
        inputEl.focus();
        modalSubmitBtn.style.animation = 'shake 0.4s ease';
        setTimeout(() => modalSubmitBtn.style.animation = '', 400);
        return;
      }

      modalSubmitBtn.textContent = 'Envoi en cours...';
      modalSubmitBtn.style.opacity = '0.7';
      modalSubmitBtn.style.pointerEvents = 'none';

      const rel = activeRelease || resolveRelease();
      const sheetName = rel.sheet || (rel.id ? rel.id.toUpperCase() : (rel.title || '').toUpperCase());

      const payload = {
        contact: value,
        // « ig » → INSTAGRAM, « tiktok » → TIKTOK dans la colonne Méthode du Sheet
        method: currentMode === 'tt' ? 'tiktok' : currentMode,
        track: rel.title || '',
        sheet: sheetName,
        date: new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })
      };

      if (SHEET_API_URL) sendSignupNow(JSON.stringify(payload));

      setTimeout(() => {
        isSubmitted = true;
        modalMainIcon.style.display = 'none';
        modalContent.style.display = 'none';
        modalSuccess.style.display = 'block';

        const userAgent = navigator.userAgent || navigator.vendor || window.opera;
        const isTikTok = /TikTok|ByteLocale/i.test(userAgent) || window.location.search.includes('tiktok');
        const showSpotify = Boolean(rel.showSpotifyPreSave) && !isTikTok;

        if (showSpotify && spotifyPrompt) {
          setTimeout(() => {
            spotifyPrompt.style.display = 'block';
            spotifyPrompt.style.animation = 'fadeIn .5s cubic-bezier(0.16, 1, 0.3, 1) both';

            if (btnSpotifyPresave) {
              btnSpotifyPresave.onclick = () => {
                const url = rel.spotifyPreSaveUrl || rel.preSaveUrl;
                if (url) window.open(url, '_blank');
                closeModal();
              };
            }
          }, 400);
        } else {
          if (spotifyPrompt) spotifyPrompt.style.display = 'none';
          if (btnSuccessClose) btnSuccessClose.style.display = 'block';
        }
      }, 600);
    }

    // Envoi de l'inscription au Google Sheet (voir sendSignup / outbox plus haut)
    function sendSignupNow(body) {
      deliver(outboxAdd(body));
    }

    // Fermeture
    function closeModal() {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
      card.classList.remove('keyboard-up');
      isBackdropClick = false;
    }

    const btnClose = document.getElementById('modal-close');
    if (btnClose) btnClose.addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
    });

    // Boutons « suivre » (liens de config.js)
    const socials = (typeof CONFIG !== 'undefined' && CONFIG.socials) || {};
    const FOLLOW_ICONS = {
      instagram: '<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 3.6a6.2 6.2 0 100 12.4 6.2 6.2 0 000-12.4zM12 16a4 4 0 110-8 4 4 0 010 8zm6.4-11.8a1.4 1.4 0 100 2.9 1.4 1.4 0 000-2.9z"/></svg>',
      tiktok: '<svg viewBox="0 0 24 24"><path d="M12.5 0h3.9c.1 1.5.6 3.1 1.8 4.2 1.1 1.1 2.7 1.6 4.2 1.8v4c-1.4 0-2.9-.4-4.2-1-.6-.3-1.1-.6-1.6-.9v8.7c-.1 1.4-.5 2.8-1.4 3.9-1.3 1.9-3.6 3.2-5.9 3.2-1.4.1-2.9-.3-4.1-1-2-1.2-3.4-3.4-3.6-5.7v-1.5c.2-1.9 1.1-3.7 2.6-5 1.7-1.4 4-2.1 6.2-1.7v4.4c-.9-.3-2-.2-2.8.4-.5.4-.9 1-1 1.6-.1.7 0 1.3.3 1.9.4.7 1.2 1.2 2 1.2.9.1 1.8-.2 2.5-.9.6-.6.8-1.5.8-2.3V0z"/></svg>'
    };
    const followLinks = document.getElementById('follow-links');
    const followPrompt = document.getElementById('follow-prompt');
    if (followLinks && followPrompt) {
      [['instagram', 'Instagram'], ['tiktok', 'TikTok']].forEach(([k, label]) => {
        if (!socials[k]) return;
        const a = document.createElement('a');
        a.className = 'follow-link';
        a.href = socials[k];
        a.target = '_blank';
        a.rel = 'noopener';
        a.innerHTML = FOLLOW_ICONS[k] + '<span>' + label + '</span>';
        followLinks.appendChild(a);
      });
      followPrompt.hidden = !followLinks.children.length;
    }

    // Téléphone : le volet reste au-dessus du clavier
    if (window.visualViewport) {
      const placeAboveKeyboard = () => {
        const vv = window.visualViewport;
        const covered = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        card.style.setProperty('--kb-offset', covered > 60 ? covered + 'px' : '0px');
      };
      window.visualViewport.addEventListener('resize', placeAboveKeyboard);
      window.visualViewport.addEventListener('scroll', placeAboveKeyboard);
    }

    if (btnSuccessClose) btnSuccessClose.addEventListener('click', closeModal);
    if (btnSpotifyClose) btnSpotifyClose.addEventListener('click', closeModal);

    modal.addEventListener('mousedown', (e) => {
      if (e.target === modal) isBackdropClick = true;
    });

    modal.addEventListener('mouseup', (e) => {
      if (e.target === modal && isBackdropClick) closeModal();
      isBackdropClick = false;
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
    });

    // Ouverture publique de la modale
    window.openPreSaveModal = function (rel) {
      activeRelease = resolveRelease(rel);
      updateTextsForRelease(activeRelease);

      // Si l'utilisateur s'est déjà inscrit pendant cette session, maintenir l'écran de validation
      if (isSubmitted) {
        modalMainIcon.style.display = 'none';
        modalContent.style.display = 'none';
        modalSuccess.style.display = 'block';
        modal.classList.add('active');
        modal.setAttribute('aria-hidden', 'false');
        return;
      }

      // Réinitialiser le formulaire
      currentMode = 'ig';
      btnIg.classList.add('active');
      btnTt.classList.remove('active');
      igGroup.style.display = 'block';
      ttGroup.style.display = 'none';
      modalMainIcon.style.display = 'flex';
      modalMainIcon.innerHTML = ICONS.ig;
      modalContent.style.display = 'block';
      modalSuccess.style.display = 'none';
      handleInput.value = '';
      ttInput.value = '';
      handleInput.classList.remove('error-input');
      ttInput.classList.remove('error-input');
      modalSubmitBtn.textContent = 'Confirmer la pre-save';
      modalSubmitBtn.style.opacity = '';
      modalSubmitBtn.style.pointerEvents = '';

      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');

      setTimeout(() => {
        if (!isSubmitted) {
          handleInput.focus();
          const len = handleInput.value.length;
          handleInput.setSelectionRange?.(len, len);
        }
      }, 350);
    };

    window.closeModal = closeModal;
    window.closePreSaveModal = closeModal;

    // Renvoie les inscriptions restées sans réponse lors d'une visite précédente
    setTimeout(flushOutbox, 2000);
  }

  // Initialisation dès que le DOM est prêt
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPreSaveModal);
  } else {
    initPreSaveModal();
  }
})();
