/**
 * MERILIA — Ambiance commune à toutes les pages (va avec ambient.css)
 *
 * - Lueur du fond dessinée pixel par pixel avec un léger bruit (dithering) :
 *   un dégradé CSS aussi sombre n'a que quelques nuances → cercles visibles.
 * - Masque du grain : 15 % au cœur de la lueur → 3,5 % dans le noir des bords.
 * - Ombres de repos + aura de survol tramées sur les pochettes et les cartes
 *   (les box-shadow très sombres font aussi des bandes).
 *
 * À inclure juste après les blocs .bg-ambient / .bg-noise du <body>.
 */
(function () {
  'use strict';

  // ─── RÉGLAGES ───────────────────────────────────────────
  const BG = [6, 6, 8];              // noir du fond (--bg)
  const GLOW = [110, 123, 182];      // gris bleuté
  const GLOW_ALPHA = 0.07;           // intensité de la lueur
  const GLOW_RADIUS = 0.9;           // rayon de la lueur (1 = taille d'origine ; -10 %)
  const GRAIN_EDGE = 0.233;          // grain des bords / grain du centre (3,5 % / 15 %)

  // Éléments qui reçoivent l'ombre tramée (home + pages des morceaux)
  const AURA_SELECTOR = [
    '.hero-artwork-frame', '.release-card',                   // home
    '.cover-circle', '.previous-release-card', '.promo-card', // pages des morceaux
  ].join(', ');

  // Éléments à fond uni qui prennent en temps réel la couleur moyenne de ce qu'il
  // y a derrière eux (lueur + grain moyen), avec `white` de blanc par-dessus —
  // même rendu qu'un fond rgba(255,255,255,white) flouté, sans le flou qui
  // transformait le grain animé en taches qui clignotaient.
  // La couleur est posée dans --live-bg (et --live-bg-hover pour le survol) :
  // c'est le CSS de chaque élément qui l'utilise.
  const LIVE_FILL = [
    { sel: '.cd-box', white: 0.03 }, // cases du compte à rebours
    { sel: '.hc-box', white: 0.03 }, // mini compte à rebours de l'accueil
    // (option hoverWhite: couleur au survol, dans --live-bg-hover)
  ];
  const GRAIN_OPACITY = 0.15;        // opacité du grain au centre (cf. ambient.css)
  const GRAIN_MEAN = 93.5;           // couleur moyenne prémultipliée du grain (≈ 187 × 0,5)
  const GRAIN_MEAN_ALPHA = 0.5;      // opacité moyenne de la texture du grain

  // Dernier fond calculé, gardé pour les fonds « en temps réel »
  const bgState = { data: null, w: 0, h: 0, dpr: 1, mask: null, mw: 0, mh: 0, ms: 4 };

  const tri = () => Math.random() + Math.random() - 1; // bruit triangulaire ±1

  // Table de bruit triangulaire tirée une fois : bien plus rapide que deux
  // Math.random() par pixel. Chaque ligne y démarre à un endroit au hasard,
  // donc aucun motif répété n'est visible.
  const NOISE_SIZE = 1 << 16, NOISE_MASK = NOISE_SIZE - 1;
  const NOISE = new Float32Array(NOISE_SIZE);
  for (let k = 0; k < NOISE_SIZE; k++) NOISE[k] = tri();

  // Ombres tramées : calculées à cette densité max (ce sont de grands flous,
  // pas besoin de la pleine définition des écrans Retina — 4× moins de calcul)
  const AURA_MAX_DPR = 1;

  // ─── LUEUR DU FOND + MASQUE DU GRAIN ────────────────────
  function setupBackground() {
    const amb = document.querySelector('.bg-ambient');
    if (!amb) return;
    let cv = amb.querySelector('.bg-canvas');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.className = 'bg-canvas';
      amb.appendChild(cv);
    }
    const ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) return;

    function draw() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(window.innerWidth * dpr);
      const h = Math.round(window.innerHeight * dpr);
      if (!w || !h) return;
      cv.width = w; cv.height = h;
      const size = Math.min(Math.max(320, window.innerWidth * 0.8), 700); // même taille que l'orbe CSS
      const cx = w / 2;
      const cy = (-0.15 * window.innerHeight + size / 2) * dpr;
      const sigma = (size * 0.32 + 50) * GLOW_RADIUS * dpr;                // ≈ dégradé 70 % + flou 80px
      const inv = 1 / (sigma * sigma);
      const img = ctx.createImageData(w, h);
      const d = img.data;
      // La gaussienne se sépare : exp(-(dx²+dy²)) = exp(-dx²) × exp(-dy²).
      // On calcule une fois par colonne et par ligne au lieu d'une fois par pixel.
      const ex = new Float32Array(w);
      for (let x = 0; x < w; x++) ex[x] = Math.exp(-(x - cx) * (x - cx) * inv);
      const dr = GLOW[0] - BG[0], dg = GLOW[1] - BG[1], db = GLOW[2] - BG[2];
      let i = 0;
      for (let y = 0; y < h; y++) {
        const ay = GLOW_ALPHA * Math.exp(-(y - cy) * (y - cy) * inv);
        let k = (Math.random() * NOISE_SIZE) | 0;
        for (let x = 0; x < w; x++, i += 4) {
          const a = ay * ex[x];
          const n = NOISE[k++ & NOISE_MASK];
          d[i]     = BG[0] + dr * a + n;
          d[i + 1] = BG[1] + dg * a + n;
          d[i + 2] = BG[2] + db * a + n;
          d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      amb.classList.add('has-canvas');
      Object.assign(bgState, { data: d, w, h, dpr });

      // Masque du grain : même courbe gaussienne que la lueur, calculé en petit
      // (1/4) puis étiré — la courbe est lisse, l'agrandissement ne crée pas de paliers.
      const noise = document.querySelector('.bg-noise');
      if (!noise) return;
      const MS = 4, mw = Math.ceil(w / dpr / MS), mh = Math.ceil(h / dpr / MS);
      const md = new Uint8ClampedArray(mw * mh * 4); // masque en mémoire, pour les fonds « en temps réel »
      const mcx = cx / dpr / MS, mcy = cy / dpr / MS, minv = 1 / Math.pow(sigma / dpr / MS, 2);
      for (let y = 0, j = 0; y < mh; y++) {
        for (let x = 0; x < mw; x++, j += 4) {
          const v = Math.exp(-((x - mcx) ** 2 + (y - mcy) ** 2) * minv);
          md[j + 3] = (GRAIN_EDGE + (1 - GRAIN_EDGE) * v) * 255 + Math.random() - 0.5;
        }
      }
      // Masque appliqué en dégradé CSS (et non en image) : il est prêt dès la première
      // image de la page — une image se décode en différé, et pendant ce temps le
      // grain disparaissait puis réapparaissait (petit flash à chaque changement de page).
      const sc = sigma / dpr, gx = cx / dpr, gy = cy / dpr;
      const stops = [];
      for (let k = 0; k <= 3.001; k += 0.2) {
        const a = GRAIN_EDGE + (1 - GRAIN_EDGE) * Math.exp(-k * k);
        stops.push(`rgba(0,0,0,${a.toFixed(4)}) ${(k * sc).toFixed(1)}px`);
      }
      noise.style.setProperty('--grain-mask', `radial-gradient(circle at ${gx.toFixed(1)}px ${gy.toFixed(1)}px, ${stops.join(', ')})`);
      noise.classList.add('has-mask');
      Object.assign(bgState, { mask: md, mw, mh, ms: MS });
      updateLiveFills();
    }

    let t = 0, lastW = window.innerWidth;
    window.addEventListener('resize', () => {
      // ignore les petits changements de hauteur (barre d'adresse mobile)
      if (Math.abs(window.innerWidth - lastW) < 2 && t) return;
      clearTimeout(t);
      t = setTimeout(() => { lastW = window.innerWidth; draw(); }, 150);
    });
    draw();
  }

  // ─── FONDS « EN TEMPS RÉEL » ────────────────────────────
  // Le fond est fixe et les éléments défilent : à chaque scroll, on recalcule
  // la moyenne de ce qui se trouve derrière chacun d'eux.
  function averageBehind(rect) {
    const { data, w, h, dpr, mask, mw, mh, ms } = bgState;
    if (!data) return null;
    const x0 = Math.max(0, Math.floor(rect.left * dpr)), x1 = Math.min(w, Math.ceil(rect.right * dpr));
    const y0 = Math.max(0, Math.floor(rect.top * dpr)), y1 = Math.min(h, Math.ceil(rect.bottom * dpr));
    if (x1 <= x0 || y1 <= y0) return null;
    const step = Math.max(1, Math.round(3 * dpr)); // échantillonnage léger : le fond est lisse
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = y0; y < y1; y += step) {
      for (let x = x0; x < x1; x += step) {
        const i = (y * w + x) * 4;
        r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
      }
    }
    r /= n; g /= n; b /= n;
    // grain moyen par-dessus, selon le masque au centre de l'élément
    let op = GRAIN_OPACITY * GRAIN_EDGE;
    if (mask) {
      const mx = Math.min(mw - 1, Math.max(0, Math.floor((rect.left + rect.width / 2) / ms)));
      const my = Math.min(mh - 1, Math.max(0, Math.floor((rect.top + rect.height / 2) / ms)));
      op = GRAIN_OPACITY * (mask[(my * mw + mx) * 4 + 3] / 255);
    }
    const k = 1 - GRAIN_MEAN_ALPHA * op;
    return [r * k + GRAIN_MEAN * op, g * k + GRAIN_MEAN * op, b * k + GRAIN_MEAN * op];
  }

  function updateLiveFills() {
    const mix = (c, white) => {
      const [r, g, b] = c.map(v => Math.min(255, Math.round(v * (1 - white) + 255 * white)));
      return `rgb(${r}, ${g}, ${b})`;
    };
    LIVE_FILL.forEach(({ sel, white, hoverWhite }) => {
      document.querySelectorAll(sel).forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return; // hors écran
        const c = averageBehind(rect);
        if (!c) return;
        // on n'écrit que si la couleur change (pas de recalcul de style inutile en défilant)
        const bg = mix(c, white);
        if (el.__liveBg !== bg) { el.__liveBg = bg; el.style.setProperty('--live-bg', bg); }
        if (hoverWhite != null) {
          const hb = mix(c, hoverWhite);
          if (el.__liveBgHover !== hb) { el.__liveBgHover = hb; el.style.setProperty('--live-bg-hover', hb); }
        }
      });
    });
  }

  let fillRaf = 0;
  const scheduleLiveFills = () => {
    if (fillRaf) return;
    fillRaf = requestAnimationFrame(() => { fillRaf = 0; updateLiveFills(); });
  };
  window.addEventListener('scroll', scheduleLiveFills, { passive: true });
  window.addEventListener('resize', scheduleLiveFills);

  // ─── OMBRES TRAMÉES (pochettes, cartes) ─────────────────
  // Ombre de repos = box-shadow d'origine de la pochette de la home ;
  // survol = aura claire seule, ajoutée par-dessus.
  const PAD = 110, SHADOW_BG = 20; // SHADOW_BG ≈ luminosité du fond derrière les éléments
  const STATES = {
    rest:  { shadow: { y: 16, blur: 40, a: 0.70 }, glow: { blur: 35, a: 0.10, c: [200, 200, 230] } },
    hover: { shadow: { y: 0, blur: 1, a: 0 },      glow: { blur: 45, a: 0.05, c: [220, 220, 255] } },
  };
  // Pochette ronde des pages des morceaux : son aura d'origine
  // (box-shadow: 0 0 40px rgba(200,200,220,.18), 0 10px 30px rgba(0,0,0,.5)), pas d'effet au survol.
  const COVER_STATES = {
    rest:  { shadow: { y: 10, blur: 30, a: 0.50 }, glow: { blur: 40, a: 0.18, c: [200, 200, 220] } },
    hover: { shadow: { y: 0, blur: 1, a: 0 },      glow: { blur: 1, a: 0, c: [0, 0, 0] } },
  };
  const statesFor = (el) => (el.matches('.cover-circle') ? ['cover', COVER_STATES] : ['card', STATES]);
  const auraCache = new Map(); // même taille = mêmes images (les cartes se partagent le calcul)
  const auraDone = new WeakSet();

  const erfc = (x) => { // approximation d'Abramowitz-Stegun
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  };
  const sdRect = (px, py, w, h, r) => { // distance au rectangle arrondi
    const qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };

  function renderAura(st, w, h, dpr, radius) {
    const W = Math.round((w + PAD * 2) * dpr), H = Math.round((h + PAD * 2) * dpr);
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    const img = ctx.createImageData(W, H);
    const d = img.data;
    const kS = 1 / (st.shadow.blur / 2 * Math.SQRT2), kG = 1 / (st.glow.blur / 2 * Math.SQRT2);
    const gc = st.glow.c;
    let i = 0;
    for (let y = 0; y < H; y++) {
      const py = y / dpr - PAD - h / 2;
      let k = (Math.random() * NOISE_SIZE) | 0;
      for (let x = 0; x < W; x++, i += 4, k++) {
        const px = x / dpr - PAD - w / 2;
        const dist = sdRect(px, py, w, h, radius);
        if (dist <= 0) continue;                              // comme box-shadow : rien sous l'élément
        const s = st.shadow.a * 0.5 * erfc(sdRect(px, py - st.shadow.y, w, h, radius) * kS);
        const g = st.glow.a * 0.5 * erfc(dist * kG);
        const a = s + g * (1 - s);                            // ombre noire par-dessus le halo
        if (a <= 0) continue;
        const f = (g * (1 - s)) / a;                          // part du halo clair dans le pixel
        const cr = gc[0] * f, cg = gc[1] * f, cb = gc[2] * f;
        // bruit d'opacité ≈ ±1 niveau à l'écran, quelle que soit la couleur
        // (limité dans les zones presque transparentes, sinon on devinerait le bord de l'image)
        const amp = Math.min(1.2 * 255 / Math.max(Math.abs(cg - SHADOW_BG), 12), 1 + a * 255 * 3);
        d[i] = cr; d[i + 1] = cg; d[i + 2] = cb;
        d[i + 3] = a * 255 + NOISE[k & NOISE_MASK] * amp;
      }
    }
    ctx.putImageData(img, 0, 0);
    // Image encodée hors du fil principal (toBlob) et servie par une URL blob:
    // plus léger qu'une longue URL data: en base64
    return new Promise((resolve) => {
      if (!cv.toBlob) { resolve(cv.toDataURL('image/png')); return; }
      cv.toBlob(b => resolve(b ? URL.createObjectURL(b) : cv.toDataURL('image/png')), 'image/png');
    });
  }

  function setupAura(el) {
    if (auraDone.has(el)) return;
    auraDone.add(el);

    function draw() {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, AURA_MAX_DPR);
      const rcss = getComputedStyle(el).borderTopLeftRadius || '0';
      let radius = parseFloat(rcss) || 0;
      if (rcss.trim().endsWith('%')) radius = Math.min(w, h) * radius / 100; // ex. pochette ronde (50 %)
      radius = Math.min(radius, Math.min(w, h) / 2);
      const [kind, st] = statesFor(el);
      const key = [kind, w, h, radius, dpr].join('x');
      if (!auraCache.has(key)) {
        const r = renderAura(st.rest, w, h, dpr, radius), hv = renderAura(st.hover, w, h, dpr, radius);
        if (!r || !hv) return;
        // les éléments de même taille partagent les mêmes images (même pendant le calcul)
        auraCache.set(key, Promise.all([r, hv]));
      }
      const token = ++drawToken;
      auraCache.get(key).then(([rest, hover]) => {
        if (token !== drawToken) return; // l'élément a changé de taille entre-temps
        el.style.setProperty('--aura-pad', PAD + 'px');
        el.style.setProperty('--aura-rest', `url(${rest})`);
        el.style.setProperty('--aura-hover', `url(${hover})`);
        el.classList.add('has-aura');
      });
    }
    let drawToken = 0;

    // Recalcule si la taille de l'élément change (fenêtre, police chargée, etc.)
    let t = 0, last = el.offsetWidth + 'x' + el.offsetHeight;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const now = el.offsetWidth + 'x' + el.offsetHeight;
        if (now !== last) { last = now; draw(); }
      }, 150);
    };
    if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(el);
    else window.addEventListener('resize', onResize);
    draw();
  }

  // ─── GRAIN CALÉ SUR LES PIXELS DE L'ÉCRAN ───────────────
  // Sur téléphone (écrans 2,625×, 3×…), la texture SVG étirée à « 100vh / 2 »
  // tombait entre deux pixels : les jointures des carreaux formaient de fins
  // traits verticaux qui bougeaient avec le grain. On dessine donc la texture
  // une fois, à une taille entière en pixels réels, et chaque saut du grain
  // se fait d'un nombre entier de pixels réels : aucun ré-échantillonnage.
  function setupGrain() {
    const noise = document.querySelector('.bg-noise');
    if (!noise || !window.Image) return;
    const dpr = window.devicePixelRatio || 1;
    const tile = Math.max(256, Math.round(Math.max(window.innerHeight, 400) / 2 * dpr)); // px réels
    // Même image que la texture CSS (ambient.css) : d'une page à l'autre elle est déjà
    // en mémoire, donc la texture définitive est dessinée AVANT le premier affichage.
    const cssTex = getComputedStyle(noise, '::before').backgroundImage;
    const m = /^url\(["']?(.*?)["']?\)$/.exec(cssTex || '');
    if (!m) return;
    const snap = v => Math.round(v * dpr) / dpr;
    const steps = [[0, 0], [-23, 31], [41, -17], [-48, -36], [19, 47], [-31, 11], [52, 27], [-9, -50]];
    const style = document.createElement('style');
    style.textContent = `@keyframes grainShiftPx {${steps.map(([x, y], i) =>
      `${i * 12.5}%{transform:translate3d(${snap(x)}px,${snap(y)}px,0)}`).join('')}}`;
    document.head.appendChild(style);

    // La texture est posée dans un <canvas> (dessin immédiat, aucune image à décoder)
    // et on ne masque l'ancienne texture CSS que dans la même image : jamais de trou.
    const grain = document.createElement('canvas');
    grain.className = 'grain-canvas';
    grain.setAttribute('aria-hidden', 'true');
    let tileCanvas = null;
    const paint = () => {
      if (!tileCanvas) return;
      const pad = snap(60);
      const W = Math.round((window.innerWidth + 2 * pad) * dpr), H = Math.round((window.innerHeight + 2 * pad) * dpr);
      if (grain.width !== W || grain.height !== H) { grain.width = W; grain.height = H; }
      Object.assign(grain.style, { left: `-${pad}px`, top: `-${pad}px`, width: `${W / dpr}px`, height: `${H / dpr}px` });
      const g = grain.getContext('2d');
      g.fillStyle = g.createPattern(tileCanvas, 'repeat');
      g.fillRect(0, 0, W, H);
      if (!grain.parentNode) noise.appendChild(grain);
      noise.classList.add('has-tile');
    };
    let rt = 0;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(paint, 150); });

    const img = new Image();
    const build = (now) => {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = tile;
        c.getContext('2d').drawImage(img, 0, 0, tile, tile);
        tileCanvas = c;
        if (now) paint(); else requestAnimationFrame(paint);
      } catch (_) { /* canvas indisponible : on garde la texture CSS */ }
    };
    img.src = m[1];
    if (img.complete && img.naturalWidth) build(true);  // déjà en mémoire : tout de suite
    else img.onload = () => build(false);               // 1re visite : dès qu'elle est prête
  }

  function scanAuras(root) {
    if (root.nodeType !== 1) return;
    if (root.matches(AURA_SELECTOR)) setupAura(root);
    root.querySelectorAll(AURA_SELECTOR).forEach(setupAura);
  }

  setupBackground();
  setupGrain();

  // Les cartes sont souvent créées en JS après le chargement : on les guette.
  const startAuras = () => {
    scanAuras(document.body);
    updateLiveFills();
    if ('MutationObserver' in window) {
      new MutationObserver((muts) => {
        muts.forEach(m => m.addedNodes.forEach(scanAuras));
        scheduleLiveFills(); // nouvelles cases (le compte à rebours est créé en JS)
      }).observe(document.body, { childList: true, subtree: true });
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startAuras);
  else startAuras();

  window.MERILIA_AMBIENT = { setupAura };
})();
