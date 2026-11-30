/**
 * MERILIA - Fluid Page Transitions Engine
 * Gère le fondu d'entrée, de sortie et le préchargement des images de fond.
 */
(function () {
  let leaving = false;

  // 1. Préchargement des covers (après le chargement de la page, pour ne pas la ralentir)
  window.addEventListener('load', function () {
    const releases = (window.CONFIG && window.CONFIG.releases) || [];
    releases.slice(0, 4).forEach(function (r) {
      if (!r.cover) return;
      const img = new Image();
      // miniature affichée sur le site (la pochette d'origine sert aux partages)
      img.src = String(r.cover).replace(/(\.[a-z0-9]+)(\?|$)/i, '_sm$1$2');
    });
  });

  // 2. Entrée : le contenu apparaît avec son animation (le fond est déjà là)
  function showPage() {
    leaving = false;
    // tout de suite : la page redevient touchable dès son affichage (retour
    // arrière compris), sans attendre la prochaine image
    document.body.classList.remove('page-leaving');
    requestAnimationFrame(() => document.body.classList.add('page-loaded'));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showPage);
  } else {
    showPage();
  }

  // Retour arrière / historique du navigateur (page gardée en mémoire)
  window.addEventListener('pageshow', (e) => { if (e.persisted) showPage(); });

  // 3. Sortie : le contenu s'efface, puis on change de page (durée = transitions.css)
  const LEAVE_MS = 220;
  function go(href) {
    if (leaving) return;
    leaving = true;
    document.body.classList.remove('page-loaded');
    document.body.classList.add('page-leaving');
    setTimeout(() => { leaving = false; window.location.href = href; }, LEAVE_MS);
  }
  window.meriliaGo = go; // utilisé par les pages pour leurs navigations en JS

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href]');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href) return;

    // Ignorer les liens externes, les ancres, les téléchargements et les nouveaux onglets
    if (
      link.target === '_blank' ||
      link.hasAttribute('download') ||
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('#') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href.startsWith('javascript:')
    ) {
      return;
    }

    e.preventDefault();
    go(href);
  });
})();
