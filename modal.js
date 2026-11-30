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
      pointer-events: none;
    }

    /* Voile sombre : un calque fixe qui ne fait que passer de transparent à opaque
       (pas de flou d'arrière-plan : recalculé à chaque saut du grain animé
       en dessous, il saccadait toute l'ouverture sur téléphone) */
    .modal-ov::before {
      content: "";
      position: absolute;
      inset: 0;
      background: rgba(3, 3, 5, 0.8);
      opacity: 0;
      transition: opacity .35s ease;
      will-change: opacity;
    }

    .modal-ov.active {
      pointer-events: auto;
    }

    .modal-ov.active::before {
      opacity: 1;
    }

    /* Derrière le voile, tout ce qui bouge en continu se met en pause :
       la carte graphique est entièrement libre pour l'ouverture */
    html.modal-open .bg-noise::before,
    html.modal-open .bg-noise .grain-canvas,
    html.modal-open body > main,
    html.modal-open body > main * {
      animation-play-state: paused !important;
    }

    @media (prefers-reduced-motion: reduce) {
      .modal-ov::before, .modal-card { transition-duration: .01s !important; }
    }

    .modal-card {
      width: 92%;
      max-width: 420px;
      background: var(--bg2, #0e0e12);
      border: 1px solid var(--card-border, rgba(255, 255, 255, 0.08));
      border-radius: 28px;
      padding: 32px 24px;
      transform: translate3d(-50%, -42%, 0) scale(0.94);
      opacity: 0;
      position: absolute;
      top: 50%;
      left: 50%;
      /* seulement transform + opacity : animés par la carte graphique, aucune mise en page */
      transition: transform .45s cubic-bezier(0.16, 1, 0.3, 1), opacity .3s ease;
      will-change: transform, opacity;
      backface-visibility: hidden;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85);
      max-height: 90vh;
      overflow-y: auto;
      box-sizing: border-box;
    }

    .modal-ov.active .modal-card {
      transform: translate3d(-50%, -50%, 0) scale(1);
      opacity: 1;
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

    @media (hover: hover) {
      .modal-card .cta-btn:hover {
        transform: translateY(-2px) scale(1.01);
      }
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

    @media (hover: hover) {
      .btn-later:hover {
        border-color: var(--t2, rgba(240, 240, 248, 0.75)) !important;
        color: var(--t2, rgba(240, 240, 248, 0.75)) !important;
      }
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

    .modal-close:focus-visible {
      color: #fff;
      background: rgba(255, 255, 255, 0.1);
      border-color: rgba(255, 255, 255, 0.25);
    }
    @media (hover: hover) {
      .modal-close:hover {
        color: #fff;
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(255, 255, 255, 0.25);
      }
    }

    .option-btn {
      min-height: 44px;
      font-size: 12px !important;
    }

    .modal-card :focus-visible {
      outline: 2px solid rgba(255, 255, 255, 0.85);
      outline-offset: 3px;
    }

    /* Après l'inscription : écouter le dernier titre sorti */
    .listen-card {
      margin-top: 24px;
      text-align: left;
    }

    .listen-card[hidden] {
      display: none;
    }

    .listen-kicker {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0 0 14px !important;
      font-size: 11px !important;
      font-weight: 700;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--t3, rgba(220, 220, 230, 0.62)) !important;
      white-space: nowrap;
      animation: listenUp .6s .25s cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    .listen-kicker::before,
    .listen-kicker::after {
      content: "";
      flex: 1;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.14), transparent);
    }

    .listen-box {
      position: relative;
      border-radius: 20px;
      padding: 14px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
      overflow: hidden;
      animation: listenUp .7s .35s cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    .listen-hero {
      display: flex;
      align-items: center;
      gap: 14px;
      padding-right: 34px;
      text-decoration: none;
      color: inherit;
      border-radius: 14px;
    }

    /* Pochette + vinyle qui sort de derrière et tourne */
    .listen-art {
      position: relative;
      flex-shrink: 0;
      width: 112px;
      height: 76px;
    }

    .listen-cover {
      position: absolute;
      left: 0;
      top: 0;
      z-index: 2;
      width: 76px;
      height: 76px;
      border-radius: 12px;
      object-fit: cover;
      background: #111;
      box-shadow: 6px 0 16px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.08);
      transition: transform .35s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .listen-vinyl {
      position: absolute;
      left: 4px;
      top: 4px;
      z-index: 1;
      width: 68px;
      height: 68px;
      border-radius: 50%;
      background: repeating-radial-gradient(circle, #0b0b0d 0 1.4px, #17171b 1.6px 2.8px);
      box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.07), 0 6px 16px rgba(0, 0, 0, 0.5);
      animation: vinylOut .9s .65s cubic-bezier(0.34, 1.4, 0.64, 1) both;
    }

    /* reflet qui tourne sur les sillons */
    .listen-vinyl::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: 50%;
      background: conic-gradient(from 30deg, transparent 0 18%, rgba(255, 255, 255, 0.1) 25%, transparent 32% 68%, rgba(255, 255, 255, 0.07) 75%, transparent 82%);
      animation: vinylSpin 2.4s linear infinite;
    }

    .listen-vinyl img {
      position: absolute;
      left: 30%;
      top: 30%;
      width: 40%;
      height: 40%;
      border-radius: 50%;
      object-fit: cover;
      animation: vinylSpin 2.4s linear infinite;
    }

    .listen-vinyl i {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 5px;
      height: 5px;
      margin: -2.5px 0 0 -2.5px;
      border-radius: 50%;
      background: #060608;
    }

    @keyframes vinylOut {
      from { transform: translateX(0); }
      to { transform: translateX(38px); }
    }

    @keyframes vinylSpin {
      to { transform: rotate(360deg); }
    }

    .listen-info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .listen-tag {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--t3, rgba(220, 220, 230, 0.62));
    }

    /* petit égaliseur qui danse */
    .listen-eq {
      display: inline-flex;
      align-items: flex-end;
      gap: 2px;
      height: 10px;
    }

    .listen-eq i {
      width: 2px;
      height: 100%;
      border-radius: 1px;
      background: #fff;
      transform-origin: bottom;
      animation: eqBar 1s ease-in-out infinite;
    }

    .listen-eq i:nth-child(2) { animation-delay: -.35s; animation-duration: .8s; }
    .listen-eq i:nth-child(3) { animation-delay: -.6s; animation-duration: 1.15s; }
    .listen-eq i:nth-child(4) { animation-delay: -.15s; animation-duration: .9s; }

    @keyframes eqBar {
      0%, 100% { transform: scaleY(.3); }
      50% { transform: scaleY(1); }
    }

    .listen-title {
      text-transform: uppercase;
      font-size: 21px;
      font-weight: 800;
      letter-spacing: -0.01em;
      line-height: 1.15;
      color: #fff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .listen-artist {
      font-size: 12px;
      color: var(--t2, rgba(240, 240, 248, 0.75));
    }

    .listen-page {
      position: absolute;
      top: 14px;
      right: 14px;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--t2, rgba(240, 240, 248, 0.75));
      border: 1px solid rgba(255, 255, 255, 0.1);
      transition: color .25s ease, border-color .25s ease, background-color .25s ease;
    }

    .listen-page svg {
      width: 12px;
      height: 12px;
    }

    .listen-hero:focus-visible .listen-page {
      color: #fff;
      border-color: rgba(255, 255, 255, 0.3);
      background: rgba(255, 255, 255, 0.06);
    }
    @media (hover: hover) {
      .listen-hero:hover .listen-page {
        color: #fff;
        border-color: rgba(255, 255, 255, 0.3);
        background: rgba(255, 255, 255, 0.06);
      }
    }

    @media (hover: hover) {
      .listen-hero:hover .listen-cover {
        transform: scale(1.03);
      }
    }

    /* Boutons des plateformes */
    .listen-platforms {
      display: grid;
      grid-template-columns: repeat(var(--n, 4), 1fr);
      gap: 8px;
      margin-top: 14px;
    }

    .listen-btn {
      min-height: 54px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 5px;
      border-radius: 14px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.04);
      color: var(--t1, #fff);
      font-size: 11px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      animation: listenUp .55s cubic-bezier(0.16, 1, 0.3, 1) both;
      transition: background-color .25s ease, border-color .25s ease, transform .25s ease;
    }

    .listen-btn:nth-child(1) { animation-delay: .55s; }
    .listen-btn:nth-child(2) { animation-delay: .62s; }
    .listen-btn:nth-child(3) { animation-delay: .69s; }
    .listen-btn:nth-child(4) { animation-delay: .76s; }

    .listen-btn svg {
      width: 20px;
      height: 20px;
      fill: currentColor;
    }

    .listen-btn .lb-icon { display: flex; }
    .listen-btn[data-platform="spotify"] .lb-icon { color: #1DB954; }
    .listen-btn[data-platform="youtube"] .lb-icon { color: #FF0000; }
    .listen-btn[data-platform="deezer"] .lb-icon { color: #EF5464; }
    .listen-btn[data-platform="apple"] .lb-icon { color: #fff; }
    .listen-btn[data-platform="apple"] svg { fill: none; stroke: currentColor; stroke-width: 2.2; }

    .listen-btn:focus-visible {
      background: rgba(255, 255, 255, 0.09);
      border-color: rgba(255, 255, 255, 0.22);
      transform: translateY(-2px);
    }
    @media (hover: hover) {
      .listen-btn:hover {
        background: rgba(255, 255, 255, 0.09);
        border-color: rgba(255, 255, 255, 0.22);
        transform: translateY(-2px);
      }
    }

    .listen-btn:active {
      transform: scale(.96);
    }

    .listen-btn.success {
      border-color: rgba(255, 255, 255, 0.4);
      background: rgba(255, 255, 255, 0.12);
    }

    @keyframes listenUp {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: none; }
    }

    @media (prefers-reduced-motion: reduce) {
      .listen-vinyl, .listen-vinyl::before, .listen-vinyl img, .listen-eq i,
      .listen-kicker, .listen-box, .listen-btn {
        animation: none !important;
      }
      .listen-vinyl { transform: translateX(38px); }
    }

    /* Téléphone : volet qui monte du bas (comme la fenêtre d'écoute) */
    /* Téléphone : carte centrée verticalement dans la partie visible de l'écran.
       --kb = hauteur réellement couverte par le clavier (0 sans clavier), lue
       dans visualViewport : quand le clavier sort, la carte glisse pour se
       centrer dans l'espace restant au-dessus. */
    @media (max-width: 640px) {
      .modal-card {
        top: 50%;
        left: 10px;
        right: 10px;
        width: auto;
        max-width: none;
        border-radius: 26px;
        padding: 26px 22px 22px;
        max-height: calc(100% - var(--kb, 0px) - 20px);
        transform: translate3d(0, calc(-50% - var(--kb, 0px) / 2), 0) scale(0.96);
        transition: transform .3s cubic-bezier(0.2, 0.8, 0.2, 1), opacity .25s ease;
      }

      .modal-ov.active .modal-card {
        transform: translate3d(0, calc(-50% - var(--kb, 0px) / 2), 0) scale(1);
      }

      .modal-handle {
        display: none;
      }

      /* Compacte : le champ et le bouton restent au-dessus du clavier
         (l'icône Instagram / TikTok est déjà dans les onglets) */
      .modal-card .modal-icon {
        display: none !important;
      }

      .modal-card .modal-title-text {
        padding: 0 30px;
        font-size: clamp(16px, 4.8vw, 20px);
        font-weight: 700;
        white-space: nowrap;
      }
      /* Toujours sur une ligne : sans la place pour « à l'écouter », il reste « Sois le premier » */
      @media (max-width: 374px) {
        .modal-card .modal-title-text .mt-more { display: none; }
      }

      .modal-card .modal-text {
        margin-bottom: 18px;
      }

      .modal-card .option-toggle,
      .modal-card .input-group {
        margin-bottom: 16px;
      }

      .modal-close {
        top: 14px;
        right: 14px;
      }
    }

    /* même épaisseur que les autres mots blancs du site */
    .listen-title { font-weight: 510; }

    /* Bouton « Me prévenir » à glisser (styles communs dans slider.css) */
    .modal-card .notify-slide {
      width: 100%;
      --ns-h: 58px;
    }
    .modal-card .notify-slide .ns-label {
      font-size: 12px;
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
          <h3 class="modal-title-text" style="text-align: center;">Sois le premier<span class="mt-more"> à l'écouter</span></h3>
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
            Me prévenir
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

          <div class="listen-card" id="listen-card" hidden></div>

          <div id="spotify-prompt" class="spotify-prompt">
            <p style="font-size: 13px; color: var(--t2, #ccc); margin-bottom: 14px;">Veux-tu aussi ajouter <strong class="modal-track-name"></strong> directement sur ton Spotify ?</p>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%;">
              <button class="cta-btn btn-spotify" id="btn-spotify-presave" style="max-width: 100%; width: 100%;">Pre-save sur Spotify</button>
            </div>
          </div>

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
    let modalSubmitBtn = document.getElementById('modal-submit-btn');
    const successMsg = document.getElementById('success-message');
    const spotifyPrompt = document.getElementById('spotify-prompt');
    const btnSpotifyPresave = document.getElementById('btn-spotify-presave');

    // Récupérer le release par défaut (config.js si disponible)
    function resolveRelease(rel) {
      if (rel && typeof rel === 'object') return rel;
      if (window.MERILIA && window.MERILIA.featured()) return window.MERILIA.featured();
      return { title: '' };
    }

    // Texte d'invitation : même retour à la ligne pour Instagram et TikTok.
    // La coupure est choisie en affichant réellement la version Instagram (la
    // plus longue) et en comptant ses lignes, puis appliquée aux deux onglets :
    // avant « dès sa sortie » si ça tient sur 2 lignes, sinon avant le titre,
    // sinon après le réseau. La date vient du morceau (config.js) : le texte
    // suit tout seul chaque nouvelle sortie.
    const DESC = [
      (net, t, d) => `Laisse ton ${net} et je t'envoie le lien de ${t}<br>dès sa sortie${d}.`,
      (net, t, d) => `Laisse ton ${net} et je t'envoie le lien de<br>${t} dès sa sortie${d}.`,
      (net, t, d) => `Laisse ton ${net}<br>et je t'envoie le lien de ${t} dès sa sortie${d}.`
    ];
    let breakFor = { key: '', mode: 0 };
    function descLines() {
      const lh = parseFloat(getComputedStyle(modalDesc).lineHeight) || 20;
      return Math.round(modalDesc.getBoundingClientRect().height / lh);
    }
    function descHtml(net, title, date) {
      const t = `<strong>${title}</strong>`;
      const d = date ? `, le ${date}` : '';
      const key = modalDesc.clientWidth + '|' + title + '|' + d;   // même largeur, même titre, même date
      if (breakFor.key !== key) {
        let mode = DESC.length - 1;
        for (let i = 0; i < DESC.length - 1; i++) {
          modalDesc.innerHTML = DESC[i]('Instagram', t, d);
          if (descLines() <= 2) { mode = i; break; }
        }
        breakFor = { key, mode };
      }
      return DESC[breakFor.mode](net, t, d);
    }
    // police du site chargée après coup : on refait le calcul
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        breakFor.key = '';
        if (modal.classList.contains('active') && !isSubmitted) updateTextsForRelease(activeRelease || resolveRelease());
      });
    }

    function updateTextsForRelease(rel) {
      const title = (rel.title || '').toUpperCase();
      const M = window.MERILIA;
      const date = M && M.releaseDateLabel && !M.isReleased(rel) ? M.releaseDateLabel(rel) : '';
      modalDesc.innerHTML = descHtml(currentMode === 'ig' ? 'Instagram' : 'TikTok', title, date);
      if (successMsg) {
        successMsg.innerHTML = `Tu recevras le lien direct vers <strong>${title}</strong> en avant-première dès sa sortie. 🔥`;
      }
      modal.querySelectorAll('.modal-track-name').forEach(el => el.textContent = title);
    }

    // Bascule Instagram / TikTok — sans jamais fermer le clavier sur iPhone :
    // 1. le tap sur l'onglet ne retire pas le curseur du champ (mousedown) ;
    // 2. le nouveau champ prend le curseur AVANT que l'ancien soit masqué.
    // (Sinon : clavier fermé puis rouvert → Safari fait glisser la page et la fenêtre.)
    function switchMode(mode) {
      const toTt = mode === 'tt';
      const showGroup = toTt ? ttGroup : igGroup, hideGroup = toTt ? igGroup : ttGroup;
      const inp = toTt ? ttInput : handleInput;
      currentMode = mode;
      btnIg.classList.toggle('active', !toTt);
      btnTt.classList.toggle('active', toTt);
      showGroup.style.display = 'block';
      try { inp.focus({ preventScroll: true }); } catch (_) { inp.focus(); }
      hideGroup.style.display = 'none';
      const len = inp.value.length;
      inp.setSelectionRange?.(len, len);
      modalMainIcon.innerHTML = toTt ? ICONS.tt : ICONS.ig;
      updateTextsForRelease(activeRelease || resolveRelease());
    }
    [btnIg, btnTt].forEach(btn => {
      btn.addEventListener('mousedown', (e) => e.preventDefault());
    });
    btnIg.addEventListener('click', () => switchMode('ig'));
    btnTt.addEventListener('click', () => switchMode('tt'));

    // Gestion des entrées texte
    [handleInput, ttInput].forEach(inp => {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          inp.blur();
          submitPreSave();
        }
      });

      inp.addEventListener('input', () => {
        inp.classList.remove('error-input');
      });
    });

    // Pseudo saisi, nettoyé ('' si invalide)
    function readHandle() {
      if (currentMode === 'ig') return handleInput.value.trim().toLowerCase().replace(/^@/, '');
      // Pseudo TikTok : lettres, chiffres, « _ » et « . », 2 à 24 caractères (accepte un lien collé)
      const raw = ttInput.value.trim().toLowerCase()
        .replace(/^https?:\/\/(www\.|vm\.)?tiktok\.com\//, '').replace(/^@/, '').replace(/[/?#].*$/, '');
      return /^[a-z0-9._]{2,24}$/.test(raw) ? raw : '';
    }
    // Pseudo valide ? Sinon : champ en rouge, curseur dedans, le bouton tremble
    function canSubmit() {
      if (readHandle()) return true;
      const inputEl = currentMode === 'ig' ? handleInput : ttInput;
      inputEl.classList.add('error-input');
      inputEl.focus();
      modalSubmitBtn.style.animation = 'shake 0.4s ease';
      setTimeout(() => modalSubmitBtn.style.animation = '', 400);
      return false;
    }

    // Bouton « Me prévenir » : curseur à glisser (ou à toucher) sur téléphone
    // (slider.js) ; bouton classique à la souris. Glisser avec un pseudo
    // vide : la poignée revient et le champ tremble.
    let setSubmitLabel = (t) => { modalSubmitBtn.textContent = t; };
    if (window.MERILIA && window.MERILIA.actionSlider && window.MERILIA.CAN_SLIDE) {
      const slide = document.createElement('div');
      slide.id = 'modal-submit-btn';
      slide.className = 'modal-slide';
      slide.setAttribute('role', 'button');
      slide.setAttribute('tabindex', '0');
      slide.setAttribute('aria-label', 'Me prévenir');
      modalSubmitBtn.replaceWith(slide);
      modalSubmitBtn = slide;
      setSubmitLabel = window.MERILIA.actionSlider(slide, {
        label: 'Me prévenir', canOpen: canSubmit, onOpen: submitPreSave
      }).setLabel;
    } else {
      modalSubmitBtn.addEventListener('click', submitPreSave);
    }

    function submitPreSave() {
      if (!canSubmit()) return;
      const value = readHandle();

      setSubmitLabel('Envoi en cours…');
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
        // plus rien à écrire : le clavier se range (la carte se recentre seule)
        if (document.activeElement && modal.contains(document.activeElement)) document.activeElement.blur();
        modalMainIcon.style.display = 'none';
        modalContent.style.display = 'none';
        modalSuccess.style.display = 'block';
        renderListenCard(rel);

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
        }
      }, 600);
    }

    // Envoi de l'inscription au Google Sheet (voir sendSignup / outbox plus haut)
    function sendSignupNow(body) {
      deliver(outboxAdd(body));
    }

    // Fermeture
    // La page derrière la fenêtre est figée (iPhone : sinon elle glisse quand
    // le clavier s'ouvre), puis reprend exactement où elle était.
    let lockY = 0, locked = false;
    const TOUCH = window.matchMedia('(pointer: coarse)').matches;
    function lockScroll() {
      // seulement sur tactile : sur ordinateur, figer la page ferait sauter la barre de défilement
      if (locked || !TOUCH) return;
      locked = true;
      lockY = window.scrollY;
      Object.assign(document.body.style, { position: 'fixed', top: `-${lockY}px`, left: '0', right: '0', width: '100%' });
    }
    function unlockScroll() {
      if (!locked) return;
      locked = false;
      Object.assign(document.body.style, { position: '', top: '', left: '', right: '', width: '' });
      try { window.scrollTo({ top: lockY, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, lockY); }
    }

    // ── Clavier (téléphone) ──────────────────────────────────────
    // Hauteur réellement couverte par le clavier, lue à chaque changement de
    // la zone visible : la carte se recentre au-dessus (cf. --kb en CSS).
    function updateKb() {
      const vv = window.visualViewport;
      if (!vv || !modal.classList.contains('active')) return;
      const layoutH = document.documentElement.clientHeight || window.innerHeight;
      const kb = Math.max(0, Math.round(layoutH - vv.height - vv.offsetTop));
      card.style.setProperty('--kb', kb + 'px');
    }
    if (window.visualViewport) {
      let kbRaf = 0;
      const onViewport = () => {
        if (!kbRaf) kbRaf = requestAnimationFrame(() => { kbRaf = 0; updateKb(); });
      };
      window.visualViewport.addEventListener('resize', onViewport);
      window.visualViewport.addEventListener('scroll', onViewport);
    }

    // Le curseur reste dans le champ : toucher la carte (onglets, bouton,
    // texte…) ne ferme jamais le clavier
    card.addEventListener('mousedown', (e) => {
      if (!e.target.closest('input, textarea, select, a')) e.preventDefault();
    });

    function closeModal() {
      if (!modal.classList.contains('active')) return;
      // la carte s'efface sur place ; elle ne suit plus le clavier qui se range
      modal.classList.remove('active');
      if (document.activeElement && modal.contains(document.activeElement)) document.activeElement.blur();
      document.documentElement.classList.remove('modal-open');
      modal.setAttribute('aria-hidden', 'true');
      isBackdropClick = false;
      unlockScroll();
    }

    const btnClose = document.getElementById('modal-close');
    if (btnClose) btnClose.addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
    });

    // Carte « écouter le dernier titre sorti » (affichée après l'inscription)
    const listenCard = document.getElementById('listen-card');
    function renderListenCard(presaved) {
      const M = window.MERILIA;
      if (!listenCard || !M) return;
      const latest = M.releases().find(r =>
        (!presaved || r.id !== presaved.id) && M.isReleased(r) && M.availablePlatforms(r).length);
      if (!latest) { listenCard.hidden = true; listenCard.innerHTML = ''; return; }
      const esc = M.esc;
      const keys = ['spotify', 'apple', 'youtube', 'deezer', 'tidal', 'qobuz', 'amazon']
        .filter(k => M.linkFor(latest, k)).slice(0, 4);
      const btns = keys.map(k => {
        const p = M.PLATFORMS.find(x => x.key === k);
        const icon = k === 'apple' ? M.ICONS.appleNote : M.ICONS[k];
        return `<a class="listen-btn" data-platform="${k}" href="${esc(M.linkFor(latest, k))}" target="_blank" rel="noopener" aria-label="Écouter ${esc(latest.title)} sur ${esc(p.name)}">
            <span class="lb-icon">${icon}</span><span>${esc(p.short || p.name)}</span>
          </a>`;
      }).join('');
      const year = M.year(latest);
      listenCard.innerHTML = `
        <p class="listen-kicker">En attendant</p>
        <div class="listen-box">
          <a class="listen-hero" href="${esc(M.pageUrl(latest))}" aria-label="Ouvrir la page de ${esc(latest.title)}">
            <div class="listen-art" aria-hidden="true">
              <div class="listen-vinyl"><img ${M.coverAttrs(latest)} alt=""><i></i></div>
              <img class="listen-cover" ${M.coverAttrs(latest)} alt="">
            </div>
            <div class="listen-info">
              <span class="listen-tag"><span class="listen-eq"><i></i><i></i><i></i><i></i></span>Dernière sortie</span>
              <strong class="listen-title">${esc(latest.title)}</strong>
              <span class="listen-artist">${esc(M.artist)}${year ? ' · ' + year : ''}</span>
            </div>
            <span class="listen-page"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg></span>
          </a>
          <div class="listen-platforms" style="--n:${keys.length}">${btns}</div>
        </div>`;
      listenCard.querySelectorAll('.listen-btn').forEach(a => M.bindPlatform(a, latest, a.dataset.platform));
      listenCard.hidden = false;
    }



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
      breakFor.key = '';                                 // coupure recalculée à chaque ouverture (police chargée)
      updateTextsForRelease(activeRelease);

      // Si l'utilisateur s'est déjà inscrit pendant cette session, maintenir l'écran de validation
      if (isSubmitted) {
        modalMainIcon.style.display = 'none';
        modalContent.style.display = 'none';
        modalSuccess.style.display = 'block';
        showModal();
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
      setSubmitLabel('Me prévenir');
      modalSubmitBtn.style.opacity = '';
      modalSubmitBtn.style.pointerEvents = '';
      updateTextsForRelease(activeRelease);              // texte de l'onglet Instagram (remis par défaut)

      showModal();

      // Curseur dans le champ TOUT DE SUITE, pendant le tap : sur iPhone, Safari
      // n'ouvre le clavier que si le focus est donné pendant le geste lui-même
      // (un focus différé place le curseur mais laisse le clavier fermé).
      try { handleInput.focus({ preventScroll: true }); } catch (_) { handleInput.focus(); }
      const len = handleInput.value.length;
      handleInput.setSelectionRange?.(len, len);
    };

    function showModal() {
      card.style.setProperty('--kb', '0px');
      // Le style de départ est appliqué avant d'ajouter « active » : la
      // transition part toujours de la bonne position, dès la 1re image
      void card.offsetHeight;
      lockScroll();
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');
      updateKb();                                        // clavier déjà ouvert ? on se place au-dessus
      // le fond animé (grain, reflets) se met en pause derrière le voile
      document.documentElement.classList.add('modal-open');
    }

    window.addEventListener('resize', () => {
      if (modal.classList.contains('active') && !isSubmitted) updateTextsForRelease(activeRelease || resolveRelease());
    });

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
