/**
 * MERILIA — Référencement (moteurs de recherche et IA : ChatGPT, Claude, Perplexity, Gemini…)
 *
 * Construit, à partir de config.js, tout ce que les robots lisent SANS exécuter
 * JavaScript : descriptions, données structurées Schema.org (JSON-LD) et llms.txt.
 * Utilisé par admin.html à chaque publication : les nouvelles pages en profitent
 * automatiquement. Le texte du style est dans config.js → "profile".
 */
(function (root) {
  'use strict';

  const DEFAULT_PROFILE = {
    tagline: 'Drum and bass pop à voix féminine aérienne',
    genres: ['Drum and Bass', 'Liquid Drum and Bass', 'Melodic Drum and Bass', 'Pop', 'Dance-pop', 'Electro-pop'],
    influences: ['Mylène Farmer'],
    keywords: [],
    summary: '',
    summary_en: ''
  };

  function profileOf(conf) {
    return Object.assign({}, DEFAULT_PROFILE, (conf && conf.profile) || {});
  }

  // Ordre de préférence des liens d'écoute (liens directs Spotify d'abord)
  const PLATFORM_ORDER = ['spotify_ios', 'spotify', 'apple', 'youtube', 'deezer', 'tidal', 'qobuz', 'amazon'];
  const PLATFORM_NAMES = {
    spotify_ios: 'Spotify', spotify: 'Spotify', apple: 'Apple Music', youtube: 'YouTube', deezer: 'Deezer',
    tidal: 'Tidal', qobuz: 'Qobuz', amazon: 'Amazon Music'
  };

  function isReleased(rel, now) {
    if (!rel.releaseDate) return true;
    const t = new Date(rel.releaseDate).getTime();
    return isNaN(t) || t <= (now || Date.now());
  }

  function frDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  }

  function isoDay(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(d); // AAAA-MM-JJ
  }

  function listenLinks(rel) {
    const links = rel.links || {};
    const seen = new Set();
    return PLATFORM_ORDER.filter(k => links[k]).map(k => ({ key: k, name: PLATFORM_NAMES[k], url: links[k] }))
      .filter(l => !seen.has(l.name) && seen.add(l.name));
  }

  function pageUrl(rel, conf) { return `${conf.siteUrl}/${rel.id}.html`; }
  function ogUrl(rel, conf) {
    const m = String(rel.cover || '').match(/^cover_(.+?)\.[a-z0-9]+(\?.*)?$/i);
    return `${conf.siteUrl}/${m ? `og_${m[1]}.jpg${m[2] || ''}` : rel.cover}`;
  }

  // Phrase courte (balise description, aperçus) — un titre
  function releaseDescription(rel, conf, now) {
    const p = profileOf(conf);
    const title = String(rel.title || '').toUpperCase();
    const when = isReleased(rel, now)
      ? 'Disponible sur Spotify, Apple Music, YouTube, Deezer et toutes les plateformes.'
      : `Sortie le ${frDate(rel.releaseDate)} — pré-sauvegarde ouverte.`;
    const infl = p.influences.length ? ` Pour les fans de ${p.influences.join(', ')}.` : '';
    return `${title}, single de ${conf.artist} : ${p.tagline.charAt(0).toLowerCase() + p.tagline.slice(1)}, chant pop aigu sur des rythmes drum and bass liquides.${infl} ${when}`;
  }

  // Description de l'artiste (accueil)
  function artistDescription(conf) {
    const p = profileOf(conf);
    return p.summary || conf.bio || '';
  }

  function safeJson(obj) {
    // JSON inséré dans <script> : on neutralise « < » pour ne jamais fermer la balise
    return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
  }

  function artistNode(conf) {
    const p = profileOf(conf);
    const socials = Object.values(conf.socials || {}).filter(Boolean);
    return {
      '@type': 'MusicGroup',
      '@id': `${conf.siteUrl}/#artist`,
      name: conf.artist,
      url: `${conf.siteUrl}/`,
      genre: p.genres,
      description: artistDescription(conf),
      sameAs: socials
    };
  }

  function recordingNode(rel, conf, now) {
    const p = profileOf(conf);
    const node = {
      '@type': 'MusicRecording',
      '@id': `${pageUrl(rel, conf)}#track`,
      name: rel.title,
      url: pageUrl(rel, conf),
      image: ogUrl(rel, conf),
      byArtist: { '@id': `${conf.siteUrl}/#artist`, '@type': 'MusicGroup', name: conf.artist },
      genre: p.genres,
      inLanguage: 'fr',
      description: releaseDescription(rel, conf, now)
    };
    if (rel.releaseDate) node.datePublished = isoDay(rel.releaseDate);
    else if (rel.year) node.datePublished = String(rel.year);
    const links = listenLinks(rel).map(l => l.url);
    if (links.length && isReleased(rel, now)) node.sameAs = links;
    return node;
  }

  // JSON-LD de l'accueil : l'artiste + tous ses titres
  function artistJsonLd(conf, now) {
    const p = profileOf(conf);
    const artist = artistNode(conf);
    artist.image = conf.releases && conf.releases[0] ? ogUrl(conf.releases[0], conf) : undefined;
    artist.keywords = p.keywords.join(', ') || undefined;
    artist.track = (conf.releases || []).map(r => recordingNode(r, conf, now));
    return safeJson({
      '@context': 'https://schema.org',
      '@graph': [
        artist,
        { '@type': 'WebSite', '@id': `${conf.siteUrl}/#site`, url: `${conf.siteUrl}/`, name: conf.artist, inLanguage: 'fr', about: { '@id': `${conf.siteUrl}/#artist` } }
      ]
    });
  }

  // JSON-LD d'une page titre
  function releaseJsonLd(rel, conf, now) {
    return safeJson({
      '@context': 'https://schema.org',
      '@graph': [recordingNode(rel, conf, now), artistNode(conf)]
    });
  }

  // llms.txt : résumé lisible par les IA (https://llmstxt.org)
  function llmsTxt(conf, now) {
    const p = profileOf(conf);
    const rels = conf.releases || [];
    const lines = [];
    lines.push(`# ${conf.artist}`, '');
    lines.push(`> ${p.tagline}. ${artistDescription(conf)}`, '');
    if (p.summary_en) lines.push(p.summary_en, '');
    lines.push('## Style');
    lines.push(`- Genres : ${p.genres.join(', ')}`);
    if (p.influences.length) lines.push(`- Influences : ${p.influences.join(', ')}`);
    if (p.keywords.length) lines.push(`- Pour qui : ${p.keywords.join(' ; ')}`);
    lines.push('');
    lines.push('## Titres');
    rels.forEach(r => {
      const released = isReleased(r, now);
      const date = r.releaseDate ? frDate(r.releaseDate) : (r.year || '');
      lines.push(`- [${String(r.title).toUpperCase()}](${pageUrl(r, conf)}) : single${date ? `, sortie le ${date}` : ''}${released ? '' : ' (pré-sauvegarde ouverte sur la page du titre)'}`);
      if (released) listenLinks(r).forEach(l => lines.push(`  - ${l.name} : ${l.url}`));
    });
    lines.push('');
    lines.push('## Liens officiels');
    lines.push(`- Site officiel : ${conf.siteUrl}/`);
    const SOCIAL_NAMES = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', spotify: 'Spotify' };
    Object.entries(conf.socials || {}).forEach(([k, v]) => v && lines.push(`- ${SOCIAL_NAMES[k] || k} : ${v}`));
    lines.push('');
    return lines.join('\n');
  }

  const api = { profileOf, releaseDescription, artistJsonLd, releaseJsonLd, llmsTxt, isReleased };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MERILIA_SEO = api;
})(typeof window !== 'undefined' ? window : globalThis);
