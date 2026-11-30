/**
 * MERILIA - Page titre (gabarit unique)
 * Chaque page <titre>.html contient <body data-release="id"> et charge ce script.
 * - Avant la date de sortie : compte à rebours + pre-save (modal.js)
 * - À 0 : la page bascule toute seule sur les liens d'écoute
 * - En dessous : redirections vers les autres titres (depuis config.js)
 */
(function () {
  'use strict';

  const M = window.MERILIA;
  const esc = M.esc;
  const ICONS = M.ICONS;
  const MAX_OTHER_CARDS = 3; // au-delà, le lien "Site Officiel & Discographie" prend le relais

  const releaseId = document.body.dataset.release;
  const root = document.getElementById('release-root');
  let countdownTimer = null;

  // Flèche diagonale ↗ = « ouvrir une page » (même icône que sur la home)
  function arrowSvg(size) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>`;
  }

  function divider(label) {
    return `
      <div class="section-divider">
        <div class="line"></div>
        <span class="badge">${esc(label)}</span>
        <div class="line"></div>
      </div>`;
  }

  // ─── HERO ────────────────────────────────────────────────────
  function heroHtml(rel, released) {
    const cover = `
      <div class="cover-circle">
        <img ${M.coverAttrs(rel)} alt="${esc(M.artist)} - ${esc(rel.title)}" id="cover-img">
      </div>
      <div class="artist-brand"><h1 class="artist-name artist-logo" id="artist-name"><span class="sr-only">${esc(M.artist)}</span></h1></div>
      <p class="track-title" id="track-title">${esc(rel.title)}</p>`;

    if (!released) {
      // même style épuré que l'accueil : date en petites lettres, compte à rebours
      // aux chiffres fins qui roulent (sans cases)
      const date = M.releaseDateLabel(rel);
      return `
        <p class="release-kicker" id="release-badge"><span class="release-kicker-line"></span><span>PROCHAIN SINGLE</span><span class="release-kicker-line"></span></p>
        ${cover}
        <p class="headline headline-date">${date ? `SORTIE LE ${esc(date.toUpperCase())}` : 'BIENTÔT DISPONIBLE'}</p>
        <div class="countdown hx-countdown" id="countdown" aria-live="off">
          ${['d', 'h', 'm', 's'].map((k, i) => `
            ${i ? '<span class="hx-sep" aria-hidden="true"><i></i><i></i></span>' : ''}
            <span class="hx-unit">
              <span class="cd-box hx-box"><span class="hx-digits" id="cd-${k}"><span class="hx-slot"></span><span class="hx-slot"></span></span></span>
              <span class="hx-label">${{ d: 'Jours', h: 'Heures', m: 'Min', s: 'Sec' }[k]}</span>
            </span>`).join('')}
        </div>
        <div class="cta-wrap">
          <button class="cta-btn" id="cta-btn" type="button">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
            </svg>
            <span>PRÉ-SAUVEGARDER "${esc(rel.title.toUpperCase())}"</span>
          </button>
        </div>`;
    }

    const order = ['spotify', 'apple', 'youtube', 'deezer', 'tidal', 'qobuz', 'amazon'];
    const platforms = order
      .map(k => M.PLATFORMS.find(p => p.key === k))
      .filter(p => M.linkFor(rel, p.key));
    const itemHtml = p => `
            <div class="platform-item" data-platform="${p.key}" id="btn-${p.key}" role="button" tabindex="0" aria-label="Écouter sur ${p.name}" style="cursor:pointer;">
              <div class="platform-icon-box">
                <div class="platform-icon">
                  ${p.key === 'apple' ? ICONS.appleNote : ICONS[p.key]}
                </div>
              </div>
              <div class="platform-name">${p.name}</div>
              <span class="platform-item-action">ÉCOUTER</span>
            </div>`;
    const MAIN_COUNT = 4;
    const main = platforms.slice(0, MAIN_COUNT), more = platforms.slice(MAIN_COUNT);
    const list = platforms.length
      ? `<div class="platform-list">
          ${main.map(itemHtml).join('')}
          ${more.length ? `
          <div class="platform-more" id="platform-more" hidden>
            ${more.map(itemHtml).join('')}
          </div>
          <button type="button" class="platform-more-btn" id="platform-more-btn" aria-expanded="false" aria-controls="platform-more">
            <span>Autres plateformes</span>
            <span class="platform-more-names">${more.map(p => esc(p.short || p.name)).join(' · ')}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          </button>` : ''}
        </div>`
      : `<p class="links-pending">Le titre vient de sortir 🔥<br>Les liens d'écoute arrivent dans quelques instants.</p>`;

    return `
      ${cover}
      <p class="headline">ÉCOUTER MAINTENANT</p>
      ${list}`;
  }

  // ─── AUTRES TITRES ───────────────────────────────────────────
  function promoCardHtml(other) {
    const upcoming = !M.isReleased(other);
    return `
      <a href="${esc(M.pageUrl(other))}" class="promo-card" aria-label="Découvrir ${esc(other.title)}">
        <div class="promo-header">
          <div class="promo-cover-thumb">
            <img ${M.coverAttrs(other)} alt="${esc(M.artist)} - ${esc(other.title)}">
          </div>
          <div class="promo-info">
            <span class="promo-tag">${upcoming ? 'BIENTÔT DISPONIBLE' : 'NOUVEAU SINGLE'}</span>
            <h2 class="promo-title">${esc(other.title)}</h2>
            <p class="promo-subtitle">${esc(M.artist)}</p>
          </div>
        </div>
        <div class="promo-btn">${upcoming ? 'PRE-SAVE' : 'ÉCOUTER'}</div>
      </a>`;
  }

  function previousCardHtml(other) {
    const pills = ['spotify', 'youtube', 'deezer', 'apple']
      .filter(k => M.linkFor(other, k))
      .map(k => {
        const p = M.PLATFORMS.find(x => x.key === k);
        const icon = k === 'apple'
          ? ICONS.appleNote.replace('stroke-width="2.5"', 'stroke-width="2.2"')
          : ICONS[k];
        return `
          <a href="${esc(M.linkFor(other, k))}" target="_blank" class="platform-pill" data-platform="${k}" data-release="${esc(other.id)}">
            <div class="platform-pill-icon">${icon}</div>
            <span class="platform-pill-name">${p.short || p.name}</span>
            <span class="platform-pill-action">ÉCOUTER</span>
          </a>`;
      }).join('');

    return `
      <section class="previous-release-card" aria-label="Écouter le titre ${esc(other.title)}">
        <a href="${esc(M.pageUrl(other))}" class="prev-header-link" title="Ouvrir la page du titre ${esc(other.title)}">
          <div class="prev-cover-thumb">
            <img ${M.coverAttrs(other)} alt="${esc(M.artist)} - ${esc(other.title)}">
          </div>
          <div class="prev-info">
            <span class="prev-tag">SINGLE</span>
            <h2 class="prev-title">${esc(other.title)}</h2>
            <p class="prev-subtitle">${esc(M.artist)}</p>
          </div>
          <div class="prev-action-btn">
            <span>PAGE</span>
            ${arrowSvg(12)}
          </div>
        </a>
        ${pills ? `<div class="prev-platforms-grid">${pills}</div>` : ''}
      </section>`;
  }

  function othersHtml(rel, released) {
    const all = M.releases(); // du plus récent au plus ancien
    const myIndex = all.findIndex(r => r.id === rel.id);
    let html = '';

    // 1. Le titre le plus récent du site (si ce n'est pas celui-ci) → carte promo en haut
    const newest = myIndex > 0 ? all[0] : null;
    if (newest) {
      html += divider(M.isReleased(newest) ? 'DERNIÈRE SORTIE' : 'À VENIR')
        + `<div class="card-row">${promoCardHtml(newest)}</div>`;
    }

    // 2. Les autres titres déjà sortis → cartes avec liens d'écoute directs
    const previous = all
      .filter(r => r.id !== rel.id && r !== newest && M.isReleased(r))
      .slice(0, MAX_OTHER_CARDS);

    // Un seul titre de section pour tous les autres titres sortis
    if (previous.length) html += divider(released ? 'AUSSI DISPONIBLE' : `EN ATTENDANT ${rel.title.toUpperCase()}`);
    if (previous.length) html += `<div class="card-row">${previous.map(previousCardHtml).join('')}</div>`;

    return html;
  }

  function footerHtml() {
    const s = M.config.socials || {};
    return `
      <a href="index.html" class="site-link-card" aria-label="Visiter le site officiel de ${esc(M.artist)}">
        <span>Site Officiel &amp; Discographie</span>
        ${arrowSvg(14)}
      </a>

      <footer class="footer">
        <div class="social-links">
          ${s.instagram ? `<a href="${esc(s.instagram)}" class="social-link" target="_blank" rel="noopener" aria-label="Instagram">
            <svg class="social-icon" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
            <span>Instagram</span>
          </a>` : ''}
          ${s.tiktok ? `<a href="${esc(s.tiktok)}" class="social-link" target="_blank" rel="noopener" aria-label="TikTok">
            <svg class="social-icon" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.9-.32-1.98-.23-2.81.36-.54.38-.89.98-1.03 1.64-.14.65-.01 1.34.33 1.91.43.72 1.21 1.2 2.04 1.24.89.07 1.83-.23 2.45-.88.6-.61.85-1.48.83-2.33-.03-4.75-.01-9.51-.02-14.26z"/></svg>
            <span>TikTok</span>
          </a>` : ''}
        </div>
      </footer>`;
  }

  // ─── COMPORTEMENTS ───────────────────────────────────────────
  // Écrans tactiles : les barres d'écoute deviennent des curseurs « glisser pour écouter »
  const CAN_SLIDE = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sliderHintDone = false;

  function bindPlatformList(rel) {
    root.querySelectorAll('.platform-item').forEach(btn => {
      const key = btn.dataset.platform;
      btn.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          M.openPlatform(rel, key, btn);
        }
      });
      if (CAN_SLIDE) setupSlider(btn, rel, key);
      else btn.addEventListener('click', () => M.openPlatform(rel, key, btn));
    });

    root.querySelectorAll('.platform-pill').forEach(pill => {
      const other = M.byId(pill.dataset.release);
      if (other) M.bindPlatform(pill, other, pill.dataset.platform);
    });
  }

  /**
   * Vibration : Android → navigator.vibrate ; iPhone (iOS 18+) → astuce de
   * l'interrupteur natif (<input type="checkbox" switch>), dont le basculement
   * produit un vrai retour haptique. Ne marche que pendant un geste réel.
   */
  const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let hapticLabel = null;
  function haptic(pattern) {
    const ua = navigator.userActivation;
    if (navigator.vibrate) {
      if (!ua || ua.hasBeenActive) { try { navigator.vibrate(pattern); } catch (_) {} }
      return;
    }
    if (!IS_IOS) return;
    try {
      if (!hapticLabel) {
        hapticLabel = document.createElement('label');
        hapticLabel.setAttribute('aria-hidden', 'true');
        hapticLabel.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('switch', '');
        input.tabIndex = -1;
        hapticLabel.appendChild(input);
        document.body.appendChild(hapticLabel);
      }
      hapticLabel.click();
    } catch (_) {}
  }

  /**
   * Explosion de lumière à l'arrivée de la poignée : onde de choc + gerbe
   * d'étincelles (calque fixe au-dessus de la page, animé uniquement en
   * transform / opacity → fluide), reflet et halo sur la barre (classes CSS).
   */
  function celebrate(item, knob) {
    item.classList.remove('is-burst');
    void item.offsetWidth;                               // relance l'animation CSS
    item.classList.add('is-burst');
    setTimeout(() => item.classList.remove('is-burst'), 900);
    if (REDUCE_MOTION || !Element.prototype.animate) return;

    const r = knob.getBoundingClientRect();
    const burst = document.createElement('div');
    burst.className = 'slide-burst';
    burst.setAttribute('aria-hidden', 'true');
    burst.style.left = (r.left + r.width / 2) + 'px';
    burst.style.top = (r.top + r.height / 2) + 'px';

    const ring = document.createElement('i');
    ring.className = 'slide-burst-ring';
    burst.appendChild(ring);
    ring.animate([
      { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0.9 },
      { transform: 'translate(-50%, -50%) scale(3.4)', opacity: 0 }
    ], { duration: 620, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)', fill: 'forwards' });

    const N = 14;
    for (let i = 0; i < N; i++) {
      const s = document.createElement('i');
      s.className = i % 3 === 0 ? 'slide-spark is-long' : 'slide-spark';
      burst.appendChild(s);
      const a = (i / N) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const d = 38 + Math.random() * 46;
      const deg = a * 180 / Math.PI;
      s.animate([
        { transform: `translate(-50%, -50%) rotate(${deg}deg) translateX(6px) scale(1)`, opacity: 1 },
        { transform: `translate(-50%, -50%) rotate(${deg}deg) translateX(${d * 0.7}px) scale(0.9)`, opacity: 1, offset: 0.45 },
        { transform: `translate(-50%, -50%) rotate(${deg}deg) translateX(${d}px) scale(0)`, opacity: 0 }
      ], { duration: 520 + Math.random() * 260, easing: 'cubic-bezier(0.12, 0.8, 0.3, 1)', fill: 'forwards' });
    }
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 1000);
  }

  /**
   * Curseur « glisser pour écouter » (mobile) :
   * - la case de l'icône suit le doigt à la frame près, une traînée blanche la suit ;
   * - le geste peut partir de N'IMPORTE OÙ sur la barre (icône comprise) ;
   * - au-delà de 55 % (ou avec un geste rapide vers la droite) → la poignée file
   *   au bout et ouvre ; sinon elle revient avec un petit rebond élastique ;
   * - un tap fait tout le trajet automatiquement puis ouvre ;
   * - un geste plutôt vertical laisse défiler la page normalement.
   * Sur écran tactile on utilise les événements « touch » (et non « pointer ») :
   * iOS ne peut alors jamais annuler le geste en cours de route (pointercancel),
   * même s'il démarre sur l'icône (SVG) ou en diagonale.
   */
  function setupSlider(item, rel, key) {
    const knob = item.querySelector('.platform-icon-box');
    if (!knob) return;
    item.classList.add('is-slider');
    const action = item.querySelector('.platform-item-action');
    if (action) action.innerHTML = 'GLISSER<span class="slide-chevrons" aria-hidden="true">›››</span>';
    // Calques décoratifs (aucun ne capte le toucher) : traînée, lueur qui suit
    // la poignée, reflet qui balaie la barre et halo du contour à l'ouverture
    const layer = (cls) => {
      const el = document.createElement('div');
      el.className = cls;
      el.setAttribute('aria-hidden', 'true');
      return el;
    };
    item.prepend(layer('slide-fill'), layer('slide-glow'), layer('slide-sheen'), layer('slide-flash'));

    const THRESHOLD = 0.55;     // part de la course au-delà de laquelle on ouvre au lâcher
    const SLOP = 4;             // px avant de décider : glisser ou défiler
    const FLICK_V = 0.45;       // px/ms : geste rapide vers la droite = ouverture
    const TICKS = [0.25, 0.8];  // petits crans ressentis en glissant (+ le seuil)
    const easeOutCubic = k => 1 - Math.pow(1 - k, 3);
    const easeInOutCubic = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    const easeOutBack = k => { const c1 = 1.3, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };

    let x = 0, raf = 0, frame = 0, state = 'idle';       // idle | drag | done
    let tracking = false, dragging = false, armed = false;
    let startX = 0, startY = 0, startT = 0, baseX = 0, m = 0;
    let samples = [];                                    // [t, x] récents, pour la vitesse
    let rot = 0, lastP = 0, rotTimer = 0;                              // inclinaison de l'icône (selon la vitesse)

    // Course de la poignée : mesurée une fois par geste (pas de mise en page à chaque image)
    const measure = () => {
      const cs = getComputedStyle(knob);
      m = Math.max(0, item.clientWidth - knob.offsetWidth - parseFloat(cs.marginLeft) * 2);
      return m;
    };
    const write = () => {
      frame = 0;
      const p = m > 0 ? Math.max(0, Math.min(1, x / m)) : 0;
      item.style.setProperty('--sx', x.toFixed(2) + 'px');
      item.style.setProperty('--sp', p.toFixed(4));
      item.style.setProperty('--rot', rot.toFixed(2));
    };
    const set = (nx) => { x = nx; if (frame) { cancelAnimationFrame(frame); frame = 0; } write(); };
    // Pendant le glissé : une seule écriture par image, quelle que soit la fréquence du doigt
    const setLive = (nx) => { x = nx; if (!frame) frame = requestAnimationFrame(write); };

    const tween = (to, dur, ease, done) => {
      cancelAnimationFrame(raf);
      const from = x, t0 = performance.now();
      if (REDUCE_MOTION) dur = Math.min(dur, 120);
      const step = (t) => {
        const k = Math.min(1, Math.max(0, (t - t0) / dur));
        set(from + (to - from) * ease(k));
        if (k < 1) raf = requestAnimationFrame(step);
        else { raf = 0; if (done) done(); }
      };
      raf = requestAnimationFrame(step);
    };
    const setArmed = (on) => {
      if (on === armed) return;
      armed = on;
      item.classList.toggle('is-armed', on);
      if (on) haptic(10);
    };

    const springBack = () => {
      setArmed(false);
      rot = 0;
      tween(0, 520, easeOutBack, () => { state = 'idle'; });
    };

    // Ouverture, en trois temps (comme l'ouverture d'un booster de cartes) :
    // 1. au lâcher : vibration, la poignée file au bout ;
    // 2. à l'arrivée : « pop » de l'icône, onde de choc, gerbe d'étincelles,
    //    reflet qui balaie la barre, contour qui s'illumine ;
    // 3. au sommet de l'effet : la plateforme s'ouvre.
    const complete = (dur, ease) => {
      state = 'done';
      rot = 0;
      setArmed(true);
      haptic([14, 40, 22]);                              // pendant le geste : seul moment où iOS l'autorise
      item.classList.add('is-complete');
      if (!m) measure();
      if (REDUCE_MOTION) dur = Math.min(dur, 120);
      tween(m, dur, ease, () => celebrate(item, knob));
      setTimeout(() => M.openPlatform(rel, key, item, { swipe: true }), dur + 150);
      setTimeout(resetAfterOpen, dur + 1500);
    };
    function resetAfterOpen() {
      if (state !== 'done') return;
      item.classList.remove('is-complete');
      setArmed(false);
      tween(0, 620, easeOutBack, () => { state = 'idle'; });
    }
    // Retour sur la page après l'ouverture de l'app : la barre se remet en place
    window.addEventListener('pageshow', () => { if (state === 'done') resetAfterOpen(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state === 'done') setTimeout(resetAfterOpen, 250);
    });

    // ── Le geste, indépendant de la source (doigt ou souris) ──
    const begin = (cx, cy) => {
      if (state === 'done') return false;
      cancelAnimationFrame(raf); raf = 0;                // reprend la poignée en vol
      tracking = true; dragging = false;
      startX = cx; startY = cy; startT = performance.now();
      baseX = Math.max(0, x);
      samples = [[startT, cx]];
      measure();
      lastP = m > 0 ? x / m : 0;
      return true;
    };
    // Renvoie true quand le geste nous appartient (on bloque alors le défilement)
    const move = (cx, cy) => {
      if (!tracking) return false;
      const dx = cx - startX, dy = cy - startY;
      if (!dragging) {
        const ax = Math.abs(dx), ay = Math.abs(dy);
        if (ay > SLOP && ay > ax) { tracking = false; return false; }   // défilement vertical
        if (ax <= SLOP) return false;                    // pas encore décidé : on laisse faire la page
        dragging = true; state = 'drag';
        startX = cx;                                     // pas de saut : la poignée part d'ici
        baseX = Math.max(0, x);
        item.classList.add('is-dragging');
      }
      const raw = baseX + (cx - startX);
      // résistance élastique aux deux extrémités
      const nx = raw < 0 ? raw * 0.22 : raw > m ? m + (raw - m) * 0.22 : raw;
      const now = performance.now();
      const prev = samples[samples.length - 1];
      samples.push([now, cx]);
      while (samples.length > 2 && now - samples[0][0] > 90) samples.shift();
      // l'icône penche dans le sens du mouvement, comme entraînée par son élan (lissé)
      const iv = prev ? (cx - prev[1]) / Math.max(8, now - prev[0]) : 0;
      rot += (Math.max(-14, Math.min(14, iv * 9)) - rot) * 0.35;
      setLive(nx);
      clearTimeout(rotTimer);                            // doigt immobile → l'icône se redresse
      rotTimer = setTimeout(() => { if (dragging) { rot = 0; setLive(x); } }, 70);
      // petits crans en avançant
      const p = m > 0 ? nx / m : 0;
      for (const t of TICKS) if (lastP < t && p >= t) haptic(5);
      lastP = p;
      setArmed(nx >= m * THRESHOLD);
      return true;
    };
    const velocity = () => {
      if (samples.length < 2) return 0;
      const a = samples[0], b = samples[samples.length - 1];
      // doigt immobile avant de lâcher : pas d'élan
      if (performance.now() - b[0] > 80) return 0;
      return (b[1] - a[1]) / Math.max(1, b[0] - a[0]);
    };
    const end = (cancelled) => {
      if (!tracking) return;
      tracking = false;
      if (!dragging) {
        // tap : la poignée fait le trajet toute seule
        if (!cancelled && performance.now() - startT < 600 && state === 'idle') complete(340, easeInOutCubic);
        return;
      }
      dragging = false;
      item.classList.remove('is-dragging');
      if (frame) { cancelAnimationFrame(frame); write(); }
      const v = velocity();
      const flick = v > FLICK_V && x > m * 0.12;
      if (!cancelled && (x >= m * THRESHOLD || flick) && v > -0.25) {
        const remaining = Math.max(0, m - x) / (m || 1);
        complete(130 + remaining * 200, easeOutCubic);
      } else {
        state = 'idle';
        springBack();
      }
    };

    if ('ontouchstart' in window) {
      let touchId = null;
      const own = (list) => { for (const t of list) if (t.identifier === touchId) return t; return null; };
      item.addEventListener('touchstart', (e) => {
        if (touchId !== null) {                          // deuxième doigt : on annule proprement
          touchId = null; end(true); return;
        }
        const t = e.changedTouches[0];
        if (begin(t.clientX, t.clientY)) touchId = t.identifier;
      }, { passive: true });
      item.addEventListener('touchmove', (e) => {
        const t = touchId === null ? null : own(e.changedTouches);
        if (!t) return;
        if (move(t.clientX, t.clientY)) { if (e.cancelable) e.preventDefault(); }
        else if (!tracking) touchId = null;
      }, { passive: false });
      item.addEventListener('touchend', (e) => {
        if (touchId === null || !own(e.changedTouches)) return;
        touchId = null; end(false);
      });
      item.addEventListener('touchcancel', (e) => {
        if (touchId === null || !own(e.changedTouches)) return;
        touchId = null; end(true);
      });
    } else {
      // Écran tactile sans événements « touch » (rare) : événements pointer
      item.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (begin(e.clientX, e.clientY)) { try { item.setPointerCapture(e.pointerId); } catch (_) {} }
      });
      item.addEventListener('pointermove', (e) => { move(e.clientX, e.clientY); });
      item.addEventListener('pointerup', () => end(false));
      item.addEventListener('pointercancel', () => end(true));
    }
    item.addEventListener('contextmenu', (e) => e.preventDefault()); // pas de menu à l'appui long
    item.addEventListener('dragstart', (e) => e.preventDefault());   // pas de glisser-déposer de l'icône
    window.addEventListener('resize', () => { if (state === 'idle' && !tracking) { measure(); set(0); } });

    // Petite invitation à glisser sur la première barre visible (une seule fois)
    if (!sliderHintDone && !REDUCE_MOTION && 'IntersectionObserver' in window) {
      sliderHintDone = true;
      const io = new IntersectionObserver((entries) => {
        if (!entries.some(en => en.isIntersecting)) return;
        io.disconnect();
        setTimeout(() => {
          if (state !== 'idle' || tracking) return;
          measure();
          tween(22, 300, easeOutCubic, () => {
            if (state === 'idle' && !tracking) tween(0, 560, easeOutBack);
          });
        }, 900);
      }, { threshold: 0.9 });
      io.observe(item);
    }
  }

  // « Autres plateformes » : déplie les plateformes secondaires
  function bindMorePlatforms() {
    const btn = document.getElementById('platform-more-btn');
    const more = document.getElementById('platform-more');
    if (!btn || !more) return;
    btn.addEventListener('click', () => {
      more.hidden = false;
      requestAnimationFrame(() => more.classList.add('is-open'));
      btn.setAttribute('aria-expanded', 'true');
      btn.remove();
      updateActionVisibility();
      const first = more.querySelector('.platform-item');
      if (first) first.focus({ preventScroll: true });
    });
  }

  // Masque "ÉCOUTER" quand la place manque
  function updateActionVisibility() {
    root.querySelectorAll('.platform-item').forEach(item => {
      const nameEl = item.querySelector('.platform-name');
      const actionEl = item.querySelector('.platform-item-action');
      const iconBox = item.querySelector('.platform-icon-box');
      if (!nameEl || !actionEl) return;
      const cs = iconBox ? getComputedStyle(iconBox) : null;
      const iconW = iconBox ? iconBox.offsetWidth + parseInt(cs.marginLeft) + parseInt(cs.marginRight) : 90;
      const available = item.clientWidth - iconW;
      item.classList.toggle('hide-action', available < nameEl.scrollWidth + actionEl.scrollWidth + 28 + 16 + 8);
    });
    // Petits boutons des autres titres : « ÉCOUTER » s'affiche partout ou nulle
    // part. Il faut que, sur chaque bouton, il tienne en gardant au moins
    // l'écart normal (celui des boutons) avec le nom de la plateforme ; sinon on le cache sur tous
    // (jamais le nom de la plateforme).
    const pills = [...root.querySelectorAll('.platform-pill')];
    pills.forEach(p => p.classList.remove('hide-action')); // mesure avec « ÉCOUTER » affiché
    const fits = pills.every(pill => {
      const icon = pill.querySelector('.platform-pill-icon');
      const name = pill.querySelector('.platform-pill-name');
      const action = pill.querySelector('.platform-pill-action');
      if (!name || !action) return true;
      if (getComputedStyle(action).display === 'none') return false;
      const cs = getComputedStyle(pill);
      const gap = parseFloat(cs.columnGap || cs.gap) || 0;
      const needed = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) +
        (icon ? icon.offsetWidth + gap : 0) + name.scrollWidth + gap + action.scrollWidth + 2;
      return pill.clientWidth >= needed;
    });
    pills.forEach(p => p.classList.toggle('hide-action', !fits));
  }
  // la police peut finir de charger après le premier calcul
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => updateActionVisibility());

  // Compte à rebours : chaque chiffre qui change roule vers le haut (comme l'accueil)
  function startCountdown(rel) {
    const target = M.releaseTime(rel);
    const slots = {};
    ['d', 'h', 'm', 's'].forEach(k => {
      const el = document.getElementById('cd-' + k);
      slots[k] = el ? [...el.children] : [];
    });
    const cd = document.getElementById('countdown');
    const shown = {};
    let first = true;
    const setDigit = (slot, ch, animate) => {
      if (!slot) return;
      const old = slot.lastElementChild;
      if (old && old.textContent === ch) return;
      const n = document.createElement('span');
      n.className = 'hx-d';
      n.textContent = ch;
      if (animate && old) {
        n.classList.add('in');
        old.classList.add('out');
        old.addEventListener('animationend', () => old.remove(), { once: true });
        setTimeout(() => old.remove(), 900);           // filet de sécurité (onglet en arrière-plan)
      } else if (old) old.remove();
      slot.appendChild(n);
    };

    function tick() {
      const diff = target - Date.now();
      if (diff <= 0) {
        clearInterval(countdownTimer);
        render(); // bascule automatique sur les liens d'écoute
        return;
      }
      const vals = {
        d: String(Math.floor(diff / 864e5)).padStart(2, '0'),
        h: String(Math.floor((diff % 864e5) / 36e5)).padStart(2, '0'),
        m: String(Math.floor((diff % 36e5) / 6e4)).padStart(2, '0'),
        s: String(Math.floor((diff % 6e4) / 1e3)).padStart(2, '0')
      };
      for (const k in vals) {
        if (vals[k] === shown[k]) continue;
        [...vals[k]].forEach((ch, i) => setDigit(slots[k][i], ch, !first && !document.hidden));
        shown[k] = vals[k];
      }
      first = false;
      if (cd) cd.setAttribute('aria-label', `Sortie dans ${+vals.d} jours, ${+vals.h} heures et ${+vals.m} minutes`);
    }

    tick();
    // calé sur le changement de seconde
    clearInterval(countdownTimer);
    countdownTimer = setTimeout(() => { tick(); countdownTimer = setInterval(tick, 1000); }, 1000 - (Date.now() % 1000) + 15);
  }

  function bindPreSave(rel) {
    const ctaBtn = document.getElementById('cta-btn');
    if (!ctaBtn) return;
    ctaBtn.addEventListener('click', function (e) {
      const r = document.createElement('span');
      r.classList.add('ripple');
      const rect = this.getBoundingClientRect();
      const sz = Math.max(rect.width, rect.height);
      r.style.width = r.style.height = sz + 'px';
      r.style.left = (e.clientX - rect.left - sz / 2) + 'px';
      r.style.top = (e.clientY - rect.top - sz / 2) + 'px';
      this.appendChild(r);
      r.addEventListener('animationend', () => r.remove());
      // ouverture immédiate (pendant le tap) : sur iPhone, le clavier s'ouvre aussitôt
      if (window.openPreSaveModal) window.openPreSaveModal(rel);
    });
  }

  // ─── MODALE TIKTOK ───────────────────────────────────────────
  function setupTikTok(rel, released) {
    if (!M.isTikTok) return;
    const ttModal = document.getElementById('tt-modal');
    if (!ttModal) return;
    const full = `${M.artist.toUpperCase()} - ${rel.title.toUpperCase()}`;
    document.getElementById('tt-modal-heading').textContent = released ? 'Prêt à écouter ' : 'Prêt(e) pour ';
    document.getElementById('tt-track-name-title').textContent = `'${rel.title.toUpperCase()}'`;
    document.getElementById('tt-track-display').textContent = full;

    if (ttModal.dataset.bound) return;
    ttModal.dataset.bound = '1';

    const close = () => {
      ttModal.classList.remove('active');
      ttModal.setAttribute('aria-hidden', 'true');
    };
    setTimeout(() => {
      ttModal.classList.add('active');
      ttModal.setAttribute('aria-hidden', 'false');
    }, 800);

    document.getElementById('tt-modal-close').addEventListener('click', close);
    ttModal.addEventListener('click', e => { if (e.target === ttModal) close(); });

    const copyBtn = document.getElementById('tt-copy-btn');
    const copyText = document.getElementById('tt-copy-text');
    copyBtn.addEventListener('click', () => {
      M.copyText(full).then(() => {
        copyBtn.classList.add('copied');
        copyText.textContent = 'Copié ! ✅';
        if (window.navigator.vibrate) window.navigator.vibrate([40, 40]);
        setTimeout(() => {
          copyBtn.classList.remove('copied');
          copyText.textContent = 'Copier le titre';
        }, 3000);
      });
    });
  }

  // ─── RENDU ───────────────────────────────────────────────────
  function render() {
    const rel = M.byId(releaseId);
    if (!rel) {
      window.location.replace('index.html');
      return;
    }

    const released = M.isReleased(rel);
    // même nom que celui écrit dans la page par l'admin (pas de changement visible),
    // mis à jour seulement le jour de la sortie (Pre-Save Single → Écouter maintenant)
    const tabTitle = `${M.artist} - ${String(rel.title).toUpperCase()} | ${released ? 'Écouter maintenant' : 'Pre-Save Single'}`;
    if (document.title !== tabTitle) document.title = tabTitle;
    root.classList.toggle('is-upcoming', !released);
    root.innerHTML = heroHtml(rel, released) + othersHtml(rel, released) + footerHtml();
    balanceCardRows();

    bindPlatformList(rel);
    bindMorePlatforms();
    if (!released) {
      bindPreSave(rel);
      startCountdown(rel);
    }
    setupTikTok(rel, released);
    setTimeout(updateActionVisibility, 200);
  }

  /**
   * Ordinateur : les cadres d'une même section s'alignent côte à côte,
   * toujours symétriques — le moins de rangées possible, réparties à égalité
   * (jamais 3 + 1 : plutôt 2 + 2 ; une rangée incomplète reste centrée).
   * Téléphone : une colonne, comme avant.
   */
  const CARD_W = 432, CARD_GAP = 16;
  function balanceCardRows() {
    const room = document.documentElement.clientWidth - 48;
    root.querySelectorAll('.card-row').forEach(row => {
      const n = row.children.length;
      const fit = Math.min(2, Math.floor((room + CARD_GAP) / (CARD_W + CARD_GAP))); // 2 cadres max par ligne
      if (window.innerWidth <= 600 || n < 2 || fit < 2) {
        row.classList.remove('is-wide');
        row.style.width = '';
        return;
      }
      const rows = Math.ceil(n / fit);
      const cols = Math.ceil(n / rows);
      row.classList.add('is-wide');
      row.style.width = `${cols * CARD_W + (cols - 1) * CARD_GAP}px`;
    });
  }

  window.addEventListener('resize', () => { balanceCardRows(); updateActionVisibility(); });
  render();
})();
