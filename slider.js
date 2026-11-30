/**
 * MERILIA - Curseurs « glisser » (écrans tactiles)
 * Partagé par l'accueil et les pages des titres :
 * - les barres d'écoute des plateformes (release.js) ;
 * - le bouton « Me prévenir » de la fenêtre d'inscription (modal.js).
 *
 * MERILIA.slider(item, knob, { canOpen, onCommit, onOpen, hint })
 *   - la poignée (knob) suit le doigt, une traînée et une lueur la suivent ;
 *   - au-delà de 55 % (ou geste rapide) → elle file au bout, explosion de
 *     lumière, puis onOpen() ; sinon retour élastique ;
 *   - un tap fait tout le trajet automatiquement ;
 *   - canOpen() (facultatif) est demandé au lâcher : s'il répond non, la
 *     poignée revient à sa place (ex. : pseudo vide) ;
 *   - onCommit() est appelé PENDANT le geste (au lâcher) : seul moment où iOS
 *     autorise ce qui demande un vrai geste (vibration, ouverture du clavier) ;
 *   - un geste plutôt vertical laisse défiler la page.
 *   Classes posées sur item : is-slider, is-dragging, is-armed, is-complete,
 *   is-burst ; variables CSS : --sx (px), --sp (0 → 1), --rot (degrés).
 *
 * MERILIA.actionSlider(el, { label, canOpen, onOpen }) : un bouton complet
 * à glisser (poignée ronde en argent avec une bulle de message, libellé, effets), pour
 * les écrans tactiles (MERILIA.CAN_SLIDE) ; à la souris, garder un bouton.
 */
(function () {
  'use strict';
  const M = window.MERILIA;
  if (!M) return;

  const CAN_SLIDE = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let hintDone = false;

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

  // Sur écran tactile on utilise les événements « touch » (et non « pointer ») :
  // iOS ne peut alors jamais annuler le geste en cours de route (pointercancel),
  // même s'il démarre sur une icône (SVG) ou en diagonale.
  function slider(item, knob, opts) {
    opts = opts || {};
    item.classList.add('is-slider');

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
    let rot = 0, lastP = 0, rotTimer = 0;                // inclinaison de la poignée (selon la vitesse)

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
    // 2. à l'arrivée : « pop » de la poignée, onde de choc, gerbe d'étincelles,
    //    reflet qui balaie la barre, contour qui s'illumine ;
    // 3. au sommet de l'effet : ouverture.
    const complete = (dur, ease) => {
      state = 'done';
      rot = 0;
      setArmed(true);
      haptic([14, 40, 22]);                              // pendant le geste : seul moment où iOS l'autorise
      if (opts.onCommit) opts.onCommit();
      item.classList.add('is-complete');
      if (!m) measure();
      if (REDUCE_MOTION) dur = Math.min(dur, 120);
      tween(m, dur, ease, () => celebrate(item, knob));
      setTimeout(() => { if (opts.onOpen) opts.onOpen(); }, dur + 150);
      setTimeout(resetAfterOpen, dur + 1500);
    };
    function resetAfterOpen() {
      if (state !== 'done') return;
      item.classList.remove('is-complete');
      setArmed(false);
      tween(0, 620, easeOutBack, () => { state = 'idle'; });
    }
    // Retour sur la page après l'ouverture d'une app : la barre se remet en place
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
      // la poignée penche dans le sens du mouvement, comme entraînée par son élan (lissé)
      const iv = prev ? (cx - prev[1]) / Math.max(8, now - prev[0]) : 0;
      rot += (Math.max(-14, Math.min(14, iv * 9)) - rot) * 0.35;
      setLive(nx);
      clearTimeout(rotTimer);                            // doigt immobile → la poignée se redresse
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
        if (!cancelled && performance.now() - startT < 600 && state === 'idle') {
          if (opts.canOpen && !opts.canOpen()) return;
          complete(340, easeInOutCubic);
        }
        return;
      }
      dragging = false;
      item.classList.remove('is-dragging');
      if (frame) { cancelAnimationFrame(frame); write(); }
      const v = velocity();
      const flick = v > FLICK_V && x > m * 0.12;
      if (!cancelled && (x >= m * THRESHOLD || flick) && v > -0.25 && (!opts.canOpen || opts.canOpen())) {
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
        if (e.cancelable) e.preventDefault();            // pas de « clic » synthétique derrière le geste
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
    item.addEventListener('dragstart', (e) => e.preventDefault());   // pas de glisser-déposer
    window.addEventListener('resize', () => { if (state === 'idle' && !tracking) { measure(); set(0); } });

    // Petite invitation à glisser sur le premier curseur visible (une seule fois par page)
    if (opts.hint !== false && !hintDone && !REDUCE_MOTION && 'IntersectionObserver' in window) {
      hintDone = true;
      const io = new IntersectionObserver((entries) => {
        if (!entries.some(en => en.isIntersecting)) return;
        io.disconnect();
        setTimeout(() => {
          if (state !== 'idle' || tracking) return;
          measure();
          tween(Math.min(34, m * 0.16), 320, easeOutCubic, () => {
            if (state === 'idle' && !tracking) tween(0, 560, easeOutBack);
          });
        }, 1100);
      }, { threshold: 0.9 });
      io.observe(item);
    }
  }

  // ─── Bouton complet (« Me prévenir » de la fenêtre d'inscription) ───
  const BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-4.5 3.5v-3.5H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/><circle cx="8.2" cy="11" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="11" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.8" cy="11" r="1.4" fill="currentColor" stroke="none"/></svg>';

  function actionSlider(el, opts) {
    el.classList.add('notify-slide');
    el.innerHTML = `
      <span class="ns-fill" aria-hidden="true"></span>
      <span class="ns-glow" aria-hidden="true"></span>
      <span class="ns-sheen" aria-hidden="true"></span>
      <span class="ns-flash" aria-hidden="true"></span>
      <span class="ns-knob" aria-hidden="true"><span class="ns-bell">${BELL}</span></span>
      <span class="ns-label"><span class="ns-text"></span><span class="ns-chevrons" aria-hidden="true"><svg viewBox="0 0 26 12"><path d="M2 2l4 4-4 4"/><path d="M10 2l4 4-4 4"/><path d="M18 2l4 4-4 4"/></svg></span></span>`;
    const text = el.querySelector('.ns-text');
    const setLabel = (t) => { text.textContent = t; };
    setLabel(opts.label || '');
    const run = () => { if (!opts.canOpen || opts.canOpen()) opts.onOpen(); };

    slider(el, el.querySelector('.ns-knob'), { canOpen: opts.canOpen, onOpen: opts.onOpen, hint: false });
    el.addEventListener('keydown', (e) => {              // clavier : Entrée / Espace
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); }
    });
    return { setLabel };
  }

  M.haptic = haptic;
  M.slider = slider;
  M.actionSlider = actionSlider;
  M.CAN_SLIDE = CAN_SLIDE;
})();
