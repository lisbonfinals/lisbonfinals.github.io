import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = 'https://www.lisbonfinals.com';
// Date du dernier commit qui a touché la page source (EN) : sert de lastmod pour EN/PT/FR.
// Le workflow doit faire un checkout avec l'historique (fetch-depth: 0), sinon toutes les pages auraient la date du jour.
function gitDate(file) {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { cwd: root, encoding: 'utf8' }).trim() || '2026-08-16';
  } catch {
    return '2026-08-16';
  }
}

const pages = ['index.html', 'data.html', 'archive.html', 'noise-report.html', 'log.html', 'about.html', 'host-a-node.html'];

const localizedMeta = {
  en: {
    'index.html': ['Lisbon Finals — Every plane over my Lisbon terrace', 'An autonomous terrace station in Lisbon photographing aircraft and recording local noise, vibration and air-quality observations.'],
    'data.html': ['Data — Lisbon Finals · LPPT Intelligence', 'Live flight detections and independent local acoustic observations below the Lisbon Airport approach corridor.'],
    'archive.html': ['Archive — Lisbon Finals', 'Explore the Lisbon Finals historical dataset by aircraft, airline, night operations, noise, vibration and air quality.'],
    'noise-report.html': ['Noise Report — Lisbon Finals', 'Monthly independent acoustic observations from one Lisbon terrace below the LPPT approach corridor.'],
    'log.html': ["Captain's Log — Lisbon Finals", 'Technical updates, field notes and rare aircraft observations from the Lisbon Finals terrace station.'],
    'about.html': ['About — Lisbon Finals', 'How the independent Lisbon Finals terrace station detects, photographs and measures aircraft.'],
    'host-a-node.html': ['Host a Node — Lisbon Finals', 'Live below a flight path? Discover what it takes to host an independent Finals Network observation node.']
  },
  pt: {
    'index.html': ['Lisbon Finals — Cada avião sobre uma varanda em Lisboa', 'Uma estação autónoma numa varanda em Lisboa que fotografa aeronaves e regista localmente ruído, vibração e qualidade do ar.'],
    'data.html': ['Dados — Lisbon Finals · Observação LPPT', 'Detecções de voos e observações acústicas locais independentes sob o corredor de aproximação do Aeroporto de Lisboa.'],
    'archive.html': ['Arquivo — Lisbon Finals', 'Explora o histórico do Lisbon Finals por aeronave, companhia, operações nocturnas, ruído, vibração e qualidade do ar.'],
    'noise-report.html': ['Relatório de Ruído — Lisbon Finals', 'Observações acústicas mensais independentes a partir de uma varanda sob o corredor de aproximação LPPT.'],
    'log.html': ['Diário do Capitão — Lisbon Finals', 'Actualizações técnicas, notas de campo e observações raras da estação Lisbon Finals.'],
    'about.html': ['Sobre o projecto — Lisbon Finals', 'Como a estação independente Lisbon Finals detecta, fotografa e mede aeronaves a partir de uma varanda em Lisboa.'],
    'host-a-node.html': ['Instalar um nó — Lisbon Finals', 'Vives sob um corredor aéreo? Descobre o que é necessário para instalar um nó independente da Finals Network.']
  },
  fr: {
    'index.html': ['Lisbon Finals — Chaque avion au-dessus de ma terrasse', 'Une station autonome installée sur une terrasse à Lisbonne qui photographie les avions et mesure localement bruit, vibrations et qualité de l’air.'],
    'data.html': ['Données — Lisbon Finals · Observatoire LPPT', 'Détections de vols et observations acoustiques locales indépendantes sous le couloir d’approche de l’aéroport de Lisbonne.'],
    'archive.html': ['Archives — Lisbon Finals', 'Explore les observations historiques de Lisbon Finals par avion, compagnie, opérations nocturnes, bruit, vibrations et qualité de l’air.'],
    'noise-report.html': ['Rapport de bruit — Lisbon Finals', 'Observations acoustiques mensuelles indépendantes depuis une terrasse sous le couloir d’approche LPPT.'],
    'log.html': ['Journal du Capitaine — Lisbon Finals', 'Mises à jour techniques, notes de terrain et observations rares de la station Lisbon Finals.'],
    'about.html': ['À propos — Lisbon Finals', 'Comment la station indépendante Lisbon Finals détecte, photographie et mesure les avions depuis une terrasse à Lisbonne.'],
    'host-a-node.html': ['Héberger un nœud — Lisbon Finals', 'Tu habites sous un couloir aérien ? Découvre ce qu’il faut pour installer un nœud indépendant de la Finals Network.']
  }
};

const esc = value => String(value ?? '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

const slugify = value => String(value || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

function pagePath(lang, file) {
  const suffix = file === 'index.html' ? '' : file;
  return lang === 'en' ? `/${suffix}` : `/${lang}/${suffix}`;
}

function replaceMeta(html, lang, file) {
  const [title, description] = localizedMeta[lang][file];
  const url = base + pagePath(lang, file);
  return html
    .replace(/<html lang="[^"]+">/, `<html lang="${lang === 'pt' ? 'pt-PT' : lang}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`)
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(title)}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(description)}">`);
}

async function buildLocalizedPages() {
  for (const lang of ['pt', 'fr']) {
    const out = path.join(root, lang);
    await fs.mkdir(out, { recursive: true });
    for (const file of pages) {
      const source = await fs.readFile(path.join(root, file), 'utf8');
      await fs.writeFile(path.join(out, file), replaceMeta(source, lang, file));
    }
  }
}

// Labels match the filter_* translations already used on log.html — keep in sync.
const CAT_META = {
  en: {
    fix:       { emoji: '🛠️', label: 'Fix' },
    capture:   { emoji: '📸', label: 'Capture' },
    hardware:  { emoji: '⚙️', label: 'Hardware' },
    rare:      { emoji: '✈️', label: 'Rare Find' },
    stats:     { emoji: '📊', label: 'Stats' },
    note:      { emoji: '📝', label: 'Note' },
    milestone: { emoji: '🏆', label: 'Milestone' }
  },
  pt: {
    fix:       { emoji: '🛠️', label: 'Fix' },
    capture:   { emoji: '📸', label: 'Captura' },
    hardware:  { emoji: '⚙️', label: 'Hardware' },
    rare:      { emoji: '✈️', label: 'Raro' },
    stats:     { emoji: '📊', label: 'Stats' },
    note:      { emoji: '📝', label: 'Nota' },
    milestone: { emoji: '🏆', label: 'Marco' }
  },
  fr: {
    fix:       { emoji: '🛠️', label: 'Fix' },
    capture:   { emoji: '📸', label: 'Capture' },
    hardware:  { emoji: '⚙️', label: 'Matériel' },
    rare:      { emoji: '✈️', label: 'Rare' },
    stats:     { emoji: '📊', label: 'Stats' },
    note:      { emoji: '📝', label: 'Note' },
    milestone: { emoji: '🏆', label: 'Étape' }
  }
};

// Reused across chromeNav() (article chrome) and the journal article template.
const NAV_LABELS = {
  en: { live: 'Live', data: 'Data', archive: 'Archive', compare: 'Compare', noise: 'Noise Report', log: "Captain's Log", about: 'About' },
  pt: { live: 'Ao Vivo', data: 'Dados', archive: 'Arquivo', compare: 'Comparar', noise: 'Relatório de Ruído', log: 'Diário do Capitão', about: 'Sobre' },
  fr: { live: 'En Direct', data: 'Données', archive: 'Archives', compare: 'Comparer', noise: 'Rapport de Bruit', log: 'Journal du Capitaine', about: 'À propos' }
};

const JOURNAL_CHROME = {
  en: { backLink: "← Captain's Log", allEntries: 'All Entries', captainSig: 'The Captain', allEntriesFooter: '← All entries' },
  pt: { backLink: '← Diário do Capitão', allEntries: 'Todas as Entradas', captainSig: 'O Capitão', allEntriesFooter: '← Todas as entradas' },
  fr: { backLink: '← Journal du Capitaine', allEntries: 'Toutes les Entrées', captainSig: 'Le Capitaine', allEntriesFooter: '← Toutes les entrées' }
};

function chromeStyles() {
  return `:root{--black:#07090d;--dark:#0a0d12;--dark2:#0d1117;--border:#1e2530;--amber:#f5a623;--white:#f0ede8;--sans:'Syne',sans-serif;--mono:'JetBrains Mono',monospace;--serif:'Instrument Serif',serif}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--dark);color:var(--white);font-family:var(--sans);overflow-x:hidden}
a:focus-visible,button:focus-visible{outline:2px solid var(--amber);outline-offset:4px}
nav{position:fixed;top:0;left:0;right:0;z-index:100;padding:20px 48px;display:flex;align-items:center;justify-content:space-between;background:linear-gradient(to bottom,rgba(7,9,13,.98),transparent);backdrop-filter:blur(4px)}
.nav-logo{display:flex;align-items:center;gap:10px;text-decoration:none}
.nav-dot{width:28px;height:28px;border:1.5px solid var(--amber);border-radius:50%;display:flex;align-items:center;justify-content:center;position:relative}
.nav-dot::after{content:'';width:10px;height:12px;background:var(--amber);position:absolute;top:50%;left:50%;transform:translate(-50%,-60%) rotate(-20deg);clip-path:polygon(50% 0%,65% 85%,50% 72%,35% 85%)}
.nav-wordmark{font-size:13px;font-family:var(--mono);font-weight:500;letter-spacing:.12em;color:var(--white);text-transform:uppercase}
.nav-wordmark span{color:var(--amber)}
.nav-links{display:flex;gap:36px;list-style:none;margin-left:auto}
.nav-links a{font-family:var(--mono);font-size:11px;font-weight:500;letter-spacing:.12em;text-transform:uppercase;color:rgba(240,237,232,.55);text-decoration:none;transition:color .2s}
.nav-links a:hover,.nav-links a.nav-active{color:var(--amber)}
.nav-clock-wrap{display:flex;align-items:center;gap:14px;margin-left:36px;padding-left:20px;border-left:1px solid rgba(245,166,35,.12)}
.nav-clock{font-family:var(--mono);font-size:10px;letter-spacing:.1em;color:rgba(245,166,35,.45);white-space:nowrap}
.nav-clock-tz{font-size:8px;letter-spacing:.12em;color:rgba(245,166,35,.22);text-transform:uppercase;margin-left:5px}
.nav-burger{display:none;flex-direction:column;gap:5px;background:none;border:none;cursor:pointer;padding:4px;margin-left:12px}
.nav-burger span{display:block;width:22px;height:1.5px;background:var(--white);border-radius:2px}
.nav-drawer{display:none;flex-direction:column;gap:32px;position:fixed;inset:0;z-index:99;background:rgba(7,9,13,.97);backdrop-filter:blur(12px);align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity .25s}
.nav-drawer.open{display:flex;opacity:1;pointer-events:all}
.nav-drawer a{font-family:var(--mono);font-size:14px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:rgba(240,237,232,.6);text-decoration:none;transition:color .2s}
.nav-drawer a:hover{color:var(--white)}
@media (max-width:1150px){.nav-links{display:none}.nav-burger{display:flex}}
@media (max-width:640px){nav{padding-left:20px;padding-right:20px}.nav-clock-wrap{margin-left:auto;padding-left:14px;gap:8px}.nav-clock{display:none}}
.page-footer{border-top:1px solid var(--border);padding:32px 48px;max-width:1200px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
.footer-left{font-family:var(--mono);font-size:9px;color:rgba(240,237,232,.28);letter-spacing:.08em}
.footer-back{font-family:var(--mono);font-size:10px;color:var(--amber);text-decoration:none;letter-spacing:.08em}
.footer-back:hover{text-decoration:underline}
@media(max-width:640px){.page-footer{padding:24px 20px}}
.article-shell{width:min(760px,calc(100% - 40px));margin:0 auto;padding:150px 0 90px}
.back-link{display:inline-block;font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:rgba(240,237,232,.4);text-decoration:none;margin-bottom:28px;transition:color .2s}
.back-link:hover{color:var(--amber)}
.article-kicker{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:20px}
.article-date{font-family:var(--mono);font-size:10px;letter-spacing:.1em;color:rgba(240,237,232,.33)}
.log-cat{font-family:var(--mono);font-size:9px;letter-spacing:.1em;text-transform:uppercase;padding:3px 9px;border-radius:3px;border:1px solid rgba(240,237,232,0.1);color:rgba(240,237,232,0.5)}
.log-cat-fix{border-color:rgba(96,165,250,.3);color:#93c5fd}
.log-cat-capture{border-color:rgba(52,211,153,.3);color:#6ee7b7}
.log-cat-hardware{border-color:rgba(251,146,60,.3);color:#fdb57a}
.log-cat-rare{border-color:rgba(245,166,35,.4);color:var(--amber)}
.log-cat-stats{border-color:rgba(167,139,250,.3);color:#c4b5fd}
.log-cat-note{border-color:rgba(240,237,232,.15);color:rgba(240,237,232,.5)}
.log-cat-milestone{background:var(--amber);border-color:var(--amber);color:#000;font-weight:800;letter-spacing:.18em}
.article-title{font-family:var(--sans);font-weight:800;font-size:clamp(32px,5.5vw,52px);line-height:1.1;letter-spacing:-.02em;color:var(--white)}
.article-rule{height:1px;background:var(--border);margin:32px 0 40px}
.article-body{font-family:var(--sans);font-size:16px;line-height:1.85;color:rgba(240,237,232,.68)}
.article-body p{margin:0 0 24px}
.article-body p:last-child{margin-bottom:0}
.article-sig{margin-top:48px;padding-top:24px;border-top:1px solid var(--border);font-family:var(--mono);font-size:10.5px;letter-spacing:.08em;color:rgba(240,237,232,.33)}
.method-note{margin-top:24px;padding:18px 20px;border-left:2px solid var(--amber);color:rgba(240,237,232,.45);font-size:13px;line-height:1.7;background:rgba(245,166,35,.03)}
.metric-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:var(--border);border:1px solid var(--border);margin:0 0 40px}
.metric-grid div{background:var(--dark2);padding:22px 16px}
.metric-grid b{display:block;font-family:var(--mono);font-size:26px;font-weight:500;color:var(--amber)}
.metric-grid span{display:block;font-family:var(--mono);font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:rgba(240,237,232,.35);margin-top:8px}
@media(max-width:640px){.metric-grid{grid-template-columns:repeat(2,1fr)}.article-shell{padding:130px 0 70px}}
.dl-btn{display:inline-flex;align-items:center;gap:8px;font-family:var(--mono);font-size:11px;letter-spacing:.06em;color:var(--amber);background:transparent;border:1px solid rgba(245,166,35,.3);border-radius:3px;padding:10px 18px;text-decoration:none;margin-top:28px;transition:border-color .2s,background .2s}
.dl-btn:hover{border-color:rgba(245,166,35,.6);background:rgba(245,166,35,.06)}
.log-all-wrap{margin-bottom:36px}
.log-all-label{font-family:var(--mono);font-size:9px;letter-spacing:.2em;text-transform:uppercase;color:rgba(240,237,232,.28);padding-bottom:10px;display:flex;align-items:center;gap:12px}
.log-all-label::before{content:'';width:20px;height:1px;background:rgba(240,237,232,.15);flex-shrink:0}
.log-all-strip{overflow-x:auto;display:flex;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
.log-all-strip::-webkit-scrollbar{height:2px}
.log-all-strip::-webkit-scrollbar-thumb{background:rgba(245,166,35,.3)}
.log-all-item{flex-shrink:0;min-width:150px;max-width:190px;padding:14px 18px;border-right:1px solid var(--border);text-decoration:none;transition:background .2s}
.log-all-item:hover{background:rgba(245,166,35,.04)}
.log-all-item.active{background:rgba(245,166,35,.07);border-bottom:2px solid var(--amber)}
.log-all-item-date{font-family:var(--mono);font-size:9px;color:rgba(240,237,232,.33);margin-bottom:5px}
.log-all-item.active .log-all-item-date{color:var(--amber)}
.log-all-item-title{font-family:var(--serif);font-style:italic;font-size:12px;color:rgba(240,237,232,.5);line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.log-all-item.active .log-all-item-title{color:var(--white)}`;
}

// journalHref(lang, slug) -> /journal/<slug>.html (en) or /pt/journal/<slug>.html (pt/fr)
function journalHref(lang, slug) {
  const prefix = lang === 'en' ? '' : `/${lang}`;
  return `${prefix}/journal/${slug}.html`;
}

function entryTitle(entry, lang) {
  if (lang === 'pt' && entry.title_pt) return entry.title_pt;
  if (lang === 'fr' && entry.title_fr) return entry.title_fr;
  return entry.title;
}

function entryBody(entry, lang) {
  if (lang === 'pt' && entry.body_pt) return entry.body_pt;
  if (lang === 'fr' && entry.body_fr) return entry.body_fr;
  return entry.body;
}

// hreflang alternates for a journal article: English plus every language that
// really has a translation (an untranslated pt/fr copy falls back to English
// text, so it is not announced as a translation).
function journalAlternates(entry, slug) {
  const langs = [['en', 'en']];
  if (entry.body_pt) langs.push(['pt', 'pt-PT']);
  if (entry.body_fr) langs.push(['fr', 'fr']);
  if (langs.length < 2) return '';
  return langs.map(([lang, code]) => `<link rel="alternate" hreflang="${code}" href="${base}${journalHref(lang, slug)}">`).join('\n')
    + `\n<link rel="alternate" hreflang="x-default" href="${base}${journalHref('en', slug)}">\n`;
}

function entriesStrip(entriesWithSlug, activeSlug, lang) {
  const chrome = JOURNAL_CHROME[lang];
  const items = entriesWithSlug.map(({ entry, slug }) =>
    `<a class="log-all-item${slug === activeSlug ? ' active' : ''}" href="${journalHref(lang, slug)}">
      <div class="log-all-item-date">${esc(entry.date)}</div>
      <div class="log-all-item-title">${esc(entryTitle(entry, lang))}</div>
    </a>`).join('');
  return `<div class="log-all-wrap">
  <div class="log-all-label">${esc(chrome.allEntries)}</div>
  <div class="log-all-strip">${items}</div>
</div>`;
}

function chromeNav(activeHref, lang) {
  const nav = NAV_LABELS[lang];
  const links = [
    [pagePath(lang, 'index.html'), nav.live], [pagePath(lang, 'data.html'), nav.data], [pagePath(lang, 'archive.html'), nav.archive],
    [pagePath(lang, 'compare.html'), nav.compare], [pagePath(lang, 'noise-report.html'), nav.noise],
    [pagePath(lang, 'log.html'), nav.log], [pagePath(lang, 'about.html'), nav.about]
  ];
  const navLinks = links.map(([href, label]) =>
    `<li><a href="${href}"${href === activeHref ? ' class="nav-active"' : ''}>${label}</a></li>`).join('');
  const drawerLinks = links.map(([href, label]) => `<a href="${href}" onclick="closeDrawer()">${label}</a>`).join('\n  ');
  return `<nav aria-label="Primary navigation">
  <a href="${pagePath(lang, 'index.html')}" class="nav-logo"><div class="nav-dot"></div><span class="nav-wordmark">LISBON <span>FINALS</span></span></a>
  <ul class="nav-links">${navLinks}</ul>
  <div class="nav-clock-wrap"><span class="nav-clock" id="nav-clock">00:00:00<span class="nav-clock-tz">LIS</span></span></div>
  <button class="nav-burger" id="nav-burger" aria-label="Open menu" aria-controls="nav-drawer" aria-expanded="false"><span></span><span></span><span></span></button>
</nav>
<div class="nav-drawer" id="nav-drawer" aria-label="Mobile navigation">
  ${drawerLinks}
</div>`;
}

function chromeScript() {
  return `document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
const drawer = document.getElementById('nav-drawer');
function closeDrawer() {
  drawer.classList.remove('open');
  document.getElementById('nav-burger')?.setAttribute('aria-expanded', 'false');
}
document.getElementById('nav-burger').addEventListener('click', () => {
  const open = drawer.classList.toggle('open');
  document.getElementById('nav-burger')?.setAttribute('aria-expanded', open ? 'true' : 'false');
});
(function navClock(){
  const el = document.getElementById('nav-clock');
  if (!el) return;
  function tick(){
    const now = new Date();
    const s = now.toLocaleTimeString('pt-PT',{timeZone:'Europe/Lisbon',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
    el.innerHTML = s + '<span class="nav-clock-tz">LIS</span>';
  }
  tick();
  setInterval(tick, 1000);
})();`;
}

function articleTemplate(entry, slug, entriesWithSlug, lang) {
  const chrome = JOURNAL_CHROME[lang];
  const logHref = pagePath(lang, 'log.html');
  const title = entryTitle(entry, lang);
  const body = entryBody(entry, lang);
  const url = `${base}${journalHref(lang, slug)}`;
  const description = (body || title).replace(/\s+/g, ' ').slice(0, 158);
  const paragraphs = String(body || '').split(/\n\n|\n/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('\n');
  const cat = CAT_META[lang][entry.category] || { emoji: '📝', label: entry.category || 'Field note' };
  const schema = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title,
    datePublished: `${entry.date}T${entry.time || '12:00'}:00+01:00`, dateModified: `${entry.date}T${entry.time || '12:00'}:00+01:00`,
    mainEntityOfPage: url, url, author: { '@type': 'Person', name: chrome.captainSig },
    publisher: { '@type': 'Organization', name: 'Lisbon Finals', url: `${base}/` },
    articleSection: entry.category || 'field note', inLanguage: lang === 'pt' ? 'pt-PT' : lang, spatialCoverage: 'Lisbon, Portugal'
  }).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="${lang === 'pt' ? 'pt-PT' : lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} — Lisbon Finals</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
${journalAlternates(entry, slug)}<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=JetBrains+Mono:wght@300;400;500&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site-core.css"><script src="/site-core.js"><\/script>
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}">
<script type="application/ld+json">${schema}<\/script>
<style>${chromeStyles()}</style></head><body>
${chromeNav(logHref, lang)}
<main class="article-shell">
${entriesStrip(entriesWithSlug, slug, lang)}
<a href="${logHref}" class="back-link">${chrome.backLink}</a>
<div class="article-kicker"><span class="log-cat log-cat-${esc(entry.category || 'note')}">${cat.emoji} ${esc(cat.label)}</span><span class="article-date">${esc(entry.date)}${entry.time ? ' ' + esc(entry.time) : ''}</span></div>
<h1 class="article-title">${esc(title)}</h1><div class="article-rule"></div>
<article class="article-body">${paragraphs}</article>
<div class="article-sig">— ${esc(chrome.captainSig)} · 38°45'N · 009°09'W · Lisbon, Portugal</div>
</main>
<footer class="page-footer"><span class="footer-left">LISBON FINALS · lisbonfinals.com</span><a href="${logHref}" class="footer-back">${chrome.allEntriesFooter}</a></footer>
<script>${chromeScript()}
document.querySelector('.log-all-item.active')?.scrollIntoView({inline:'center',block:'nearest'});<\/script>
</body></html>`;
}

// Notes de correction par rapport (27 sept 2026 : audit des compagnies).
const REPORT_NOTES_EN = {
 "2026-05": "<b>Correction note (27 Sept 2026).</b> Airline attributions across the whole archive were audited against public aircraft registries and the callsigns each aircraft broadcast, and about 2,000 flights were reassigned to their real airline. The noise figures in this report are unaffected; only the airline rankings (and the airline table in the PDF) were computed before the fix. For example, TAP Air Portugal's count also included Azores Airlines flights, whose code was missing. In particular, \"Austrian Airlines\" on this month's quietest-airlines podium was in fact Swiss-registered aircraft (mostly easyJet Switzerland): no real Austrian Airlines flight was ever recorded. Details: Archive, Data Quality tab.",
 "2026-06": "<b>Correction note (27 Sept 2026).</b> Airline attributions across the whole archive were audited against public aircraft registries and the callsigns each aircraft broadcast, and about 2,000 flights were reassigned to their real airline. The noise figures in this report are unaffected; only the airline rankings (and the airline table in the PDF) were computed before the fix. For example, TAP Air Portugal's count also included Azores Airlines flights, whose code was missing. Details: Archive, Data Quality tab.<br><br><b>Second correction (1 Oct 2026), June 2026 report.</b> The peak noise values above about 105 dB recorded in June 2026 (highest: 124.1 dB) could not be verified. On 1 October 2026 we found that the sound meter occasionally records a single-reading electrical spike that is not an aircraft. In June 2026 the station did not yet keep the independent second-by-second log needed to check them, so these June 2026 peaks should be read as likely artefacts. The June 2026 averages are barely affected; a few June 2026 alerts may also be inflated. The June 2026 PDF is left unchanged.",
 "2026-07": "<b>Correction note (27 Sept 2026).</b> Airline attributions across the whole archive were audited against public aircraft registries and the callsigns each aircraft broadcast, and about 2,000 flights were reassigned to their real airline. The noise figures in this report are unaffected; only the airline rankings (and the airline table in the PDF) were computed before the fix. For example, TAP Air Portugal's count also included Azores Airlines flights, whose code was missing. Details: Archive, Data Quality tab.<br><br><b>Second correction (1 Oct 2026), July 2026 report.</b> The peak noise values above about 105 dB recorded in July 2026 (highest: 122.3 dB) could not be verified. On 1 October 2026 we found that the sound meter occasionally records a single-reading electrical spike that is not an aircraft. In July 2026 the station did not yet keep the independent second-by-second log needed to check them, so these July 2026 peaks should be read as likely artefacts. The July 2026 averages are barely affected; a few July 2026 alerts may also be inflated. The July 2026 PDF is left unchanged.",
 "2026-08": "<b>Correction note (27 Sept 2026).</b> Airline attributions across the whole archive were audited against public aircraft registries and the callsigns each aircraft broadcast, and about 2,000 flights were reassigned to their real airline. The noise figures in this report are unaffected; only the airline rankings (and the airline table in the PDF) were computed before the fix. For example, TAP Air Portugal's count also included Azores Airlines flights, whose code was missing. Details: Archive, Data Quality tab.<br><br><b>Second correction (1 Oct 2026), August 2026 report.</b> The peak noise values above about 105 dB recorded in August 2026 (highest: 124.2 dB) could not be verified. On 1 October 2026 we found that the sound meter occasionally records a single-reading electrical spike that is not an aircraft. In August 2026 the station did not yet keep the independent second-by-second log needed to check them, so these August 2026 peaks should be read as likely artefacts. The August 2026 averages are barely affected; a few August 2026 alerts may also be inflated. The August 2026 PDF is left unchanged.",
 "2026-09": "<b>First report after the airline audit.</b> On 26–27 September 2026 about 2,000 flights across the archive were reassigned to their real airline (an old rule guessed the airline from the radio address, which is allocated by country, not by airline). This report uses the corrected data. Helicopters and military aircraft are now excluded from airline rankings. Details: Archive, Data Quality tab.",
  "2026-10": "<b>Measurement note.</b> From 13 to 23 October the sound meter read too low (a loose contact in the microphone cable, then a replacement cable with a faulty ground), most strongly on 16–19 October: loud events and alerts in that period are undercounted, and the values were not corrected. On 24 October the station moved into its new enclosure with a two-point calibration (94.0 / 113.8 dB). Details: Archive, Data Quality tab.",
  "2026-11": "<b>Reading this month.</b> From 8 to 21 November the wind kept Lisbon in its northerly configuration, so almost every aircraft over the station was <b>taking off</b> rather than landing. Here a departure is about 7 dB quieter than an arrival (median 85.1 against 92.1 dB in November), which explains the lower average and the fewer night alerts: they are almost all arrivals. Landings returned on 22 November. On 11 November a storm cut airport traffic (145 flights captured instead of about 300). From 26 to 28 November a flight-inspection aircraft (DA62 EI-TCN) made repeated low passes, mostly at night; it is not an airline and is left out of the airline rankings. 3 isolated peaks far above the continuous recording (including 106.4 dB on 29 November) are treated as sensor glitches. Details: Archive, Data Quality tab.<br><br><b>Added on 1 January 2027.</b> While preparing the December report, we found that levels read about 2 dB too low from 29 October to 11 November, compared with the same aircraft types in the days just after our calibration of 24 October. They returned to normal on 12 November, the day after the storm. The air was very dry during the first week, but this does not explain all of it, and the cause is not confirmed. The average level and the night alerts of early November are therefore probably underestimated, in addition to the effect of the take-offs described above. The values have not been corrected.",
  "2026-12": "<b>Reading this month.</b> The radio receiver that identifies the aircraft failed twice at the end of December: 27, 28, 29, 30 and 31 December are incomplete (30 December: no flight), so flights and alerts are undercounted. The noise recording kept running. Night alerts rose from 158 to 424. More arrivals passed over the station at night (857 against 544), which explains about a third of the rise. Much of the rest comes from November itself: from 29 October to 11 November, the same aircraft types read about 2 dB lower than in the days before, for a reason we have not confirmed. December landings are less than 1 dB above the level measured just after our calibration of 24 October. The peak of the month (106.6 dB on 16 December) is 12 dB above the continuous recording of the same pass: read it with caution. Details: Archive, Data reliability tab.",
};
function reportTemplate(report, slug) {
  const url = `${base}/reports/${slug}.html`;
  const month = report.month_name || slug;
  const description = `Independent Lisbon Finals acoustic report for ${month} ${report.year}: ${report.total_flights} observed flights, ${report.avg_db} dB average and ${report.night_flights} night operations.`;
  const schema = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Report', name: `Lisbon Finals Noise Report — ${month} ${report.year}`,
    datePublished: report.generated_at, url, description, inLanguage: 'en',
    publisher: { '@type': 'Organization', name: 'Lisbon Finals', url: `${base}/` },
    spatialCoverage: { '@type': 'Place', name: 'Lisbon, Portugal' },
    isBasedOn: `${base}/data.html`
  }).replaceAll('<', '\\u003c');
  const insight = String(report.insight || '').replace(/<(?!\/?strong\b)[^>]*>/gi, '');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Noise Report — ${esc(month)} ${report.year} · Lisbon Finals</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=JetBrains+Mono:wght@300;400;500&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site-core.css"><script src="/site-core.js"><\/script>
<meta property="og:type" content="article"><meta property="og:title" content="Noise Report — ${esc(month)} ${report.year}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}">
<script type="application/ld+json">${schema}<\/script>
<style>${chromeStyles()}</style></head><body>
${chromeNav('/noise-report.html', 'en')}
<main class="article-shell">
<a href="/noise-report.html" class="back-link">← Noise Reports</a>
<div class="article-kicker"><span class="article-date">LPPT Lisbon · Independent monthly observation</span></div>
<h1 class="article-title">Noise Report <em style="font-family:var(--serif);font-weight:400;font-style:italic;color:rgba(240,237,232,.5)">${esc(month)} ${report.year}</em></h1>
<div class="article-rule"></div>
<section class="metric-grid"><div><b>${Number(report.total_flights || 0).toLocaleString('en')}</b><span>Observed flights</span></div><div><b>${esc(report.avg_db)} dB</b><span>Average SPL reading</span></div><div><b>${esc(report.max_db)} dB</b><span>Highest reading</span></div><div><b>${Number(report.night_flights || 0).toLocaleString('en')}</b><span>Night operations</span></div></section>
<article class="article-body"><p>${insight}</p></article>
${REPORT_NOTES_EN[`${report.year}-${String(report.month).padStart(2,'0')}`] ? `<p class="method-note" style="border-left-color:#818cf8">${REPORT_NOTES_EN[`${report.year}-${String(report.month).padStart(2,'0')}`]}</p>` : ''}
<p class="method-note">Independent observations from one fixed residential terrace. These figures are not official airport totals or certified airport noise mapping.</p>
${report.pdf_url ? `<a class="dl-btn" href="${esc(report.pdf_url)}" target="_blank" rel="noopener noreferrer">Download the complete PDF report →</a>` : ''}
<div class="article-sig">Lisbon Finals · Local evidence · CC BY 4.0</div>
</main>
<footer class="page-footer"><span class="footer-left">LISBON FINALS · lisbonfinals.com</span><a href="/noise-report.html" class="footer-back">← All reports</a></footer>
<script>${chromeScript()}<\/script>
</body></html>`;
}

async function readJson(argument, fallbackUrl) {
  if (argument) return JSON.parse(await fs.readFile(argument, 'utf8'));
  const response = await fetch(fallbackUrl);
  if (!response.ok) throw new Error(`${fallbackUrl}: ${response.status}`);
  return response.json();
}

async function buildContent() {
  const journalData = await readJson(process.argv[2], 'https://gist.githubusercontent.com/lisbonfinals/2edb053ac9f9c91047c1b36f706d302c/raw/journal.json');
  const stats = await readJson(process.argv[3], 'https://gist.githubusercontent.com/lisbonfinals/2edb053ac9f9c91047c1b36f706d302c/raw/lisbon_finals.json');
  const entries = Array.isArray(journalData) ? journalData : journalData.entries || [];
  const reports = stats.reports || [];
  const journalOut = path.join(root, 'journal');
  const reportsOut = path.join(root, 'reports');
  await fs.mkdir(journalOut, { recursive: true });
  await fs.mkdir(reportsOut, { recursive: true });

  // Slug is always derived from the English title — one canonical slug shared
  // by the en/pt/fr copies of a given article.
  const entriesWithSlug = entries.map(entry => ({ entry, slug: `${entry.date}-${slugify(entry.title)}` }));
  const journalPages = [];   // all languages, for sitemap.xml
  const journalPagesEn = []; // English only, for feed.xml
  for (const { entry, slug } of entriesWithSlug) {
    await fs.writeFile(path.join(journalOut, `${slug}.html`), articleTemplate(entry, slug, entriesWithSlug, 'en'));
    const enPage = { loc: `${base}/journal/${slug}.html`, lastmod: entry.date, entry, slug };
    journalPages.push(enPage);
    journalPagesEn.push(enPage);
    for (const lang of ['pt', 'fr']) {
      const langOut = path.join(root, lang, 'journal');
      await fs.mkdir(langOut, { recursive: true });
      await fs.writeFile(path.join(langOut, `${slug}.html`), articleTemplate(entry, slug, entriesWithSlug, lang));
      journalPages.push({ loc: `${base}${journalHref(lang, slug)}`, lastmod: entry.date, entry, slug });
    }
  }
  const reportPages = [];
  for (const report of reports) {
    const slug = `${report.year}-${String(report.month).padStart(2, '0')}`;
    await fs.writeFile(path.join(reportsOut, `${slug}.html`), reportTemplate(report, slug));
    reportPages.push({ loc: `${base}/reports/${slug}.html`, lastmod: String(report.generated_at || '').slice(0, 10) || `${report.year}-${String(report.month).padStart(2, '0')}-01` });
  }

  const latestEntry = entries.reduce((max, e) => (e.date > max ? e.date : max), '');
  const mainUrls = pages.flatMap(file => {
    let lastmod = gitDate(file);
    if (file === 'log.html' && latestEntry > lastmod) lastmod = latestEntry;
    return [
      { loc: base + (file === 'index.html' ? '/' : `/${file}`), lastmod },
      ...['pt', 'fr'].map(lang => ({ loc: base + pagePath(lang, file), lastmod }))
    ];
  });
  const allUrls = [...mainUrls, ...journalPages, ...reportPages];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls.map(item => `  <url><loc>${esc(item.loc)}</loc><lastmod>${item.lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  await fs.writeFile(path.join(root, 'sitemap.xml'), sitemap);

  const feedEntries = journalPagesEn.slice(0, 20).map(({ entry, loc }) => `<entry><title>${esc(entry.title)}</title><link href="${loc}"/><id>${loc}</id><updated>${entry.date}T${entry.time || '12:00'}:00+01:00</updated><summary>${esc(String(entry.body || '').replace(/\s+/g, ' ').slice(0, 280))}</summary></entry>`).join('\n');
  await fs.writeFile(path.join(root, 'feed.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom"><title>Lisbon Finals — Captain's Log</title><link href="${base}/feed.xml" rel="self"/><link href="${base}/log.html"/><id>${base}/log.html</id><updated>${entries[0]?.date || '2026-08-16'}T${entries[0]?.time || '12:00'}:00+01:00</updated>${feedEntries}</feed>\n`);
}

await buildLocalizedPages();
await buildContent();
console.log('Built 14 localized pages, static journal/report pages, sitemap.xml and feed.xml');
