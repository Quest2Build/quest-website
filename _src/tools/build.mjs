// Build static site from design-canvas .dc.html pages.
// usage: node build.mjs <srcProjectDir> <outDir>
import fs from 'fs';
import path from 'path';
import { parseHTML } from 'linkedom';
import vm from 'vm';

const [,, SRC, OUT] = process.argv;
const runtimeSrc = fs.readFileSync(new URL('./dc-runtime.js', import.meta.url), 'utf8');

const NAME = {
  'Main': 'index', 'About': 'about', 'Designers': 'design-partners', 'Projects': 'projects', 'Now': 'now-building',
  'Vision': 'your-vision', 'VisionKitchens': 'your-vision-kitchens', 'VisionBaths': 'your-vision-baths',
  'RealEstate': 'buying-or-selling', 'Reviews': 'reviews', 'Contact': 'contact', 'Project': 'walnut-white-quartz', 'VisionProject': 'room-with-a-view',
  'CatKitchens': 'kitchens', 'CatBaths': 'baths', 'CatWhole': 'whole-home', 'CatBasements': 'basements',
  'Partners': 'design-partner-projects', 'CatAdditions': 'additions', 'CatADUs': 'adus', 'CatDecks': 'decks',
};
const pageName = (stem) => NAME[stem] || stem.replace(/^P-/, '');

// --- Search basics -------------------------------------------------------
// SITE is the address the site will live at after the domain switch. Canonical links, the sitemap and share
// images use it, so search engines treat the github.io preview as a copy, not a second site.
const SITE = (process.env.SITE || 'https://questconstructionltd.com/').replace(/\/?$/, '/');
const BRAND = 'Quest Construction';
const MAIN_TOWNS = 'Lafayette, Louisville, Superior, Erie, Boulder, Broomfield and Gunbarrel';
// Pages that are hidden from the menus (showHidden) stay out of search until Jim turns them on.
const HIDDEN = new Set(['additions', 'adus', 'decks']);
// Hand-written titles/descriptions for the main pages. Project pages are built from their Location + Scope.
const SEO = {
  index: ['Design + Build Remodeling in Lafayette, Louisville & Boulder, CO | Quest Construction',
    `Kitchen, bath, basement and whole-home remodeling by Quest Construction, a design + build remodeler serving ${MAIN_TOWNS}, Colorado.`],
  about: ['About Quest Construction | Remodeling Contractor in Lafayette, CO',
    `Meet Quest Construction, a Lafayette, Colorado remodeling contractor building kitchens, baths and basements across ${MAIN_TOWNS}.`],
  contact: ['Schedule a Remodeling Consultation | Quest Construction, Lafayette, CO',
    `Call or text 720-539-2079 or send a message to plan your remodel. Serving ${MAIN_TOWNS}, Colorado.`],
  reviews: ['Client Reviews | Quest Construction, Lafayette, CO',
    'Read all 36 Google reviews of Quest Construction, in full: kitchens, baths, basements and whole-home remodels in Boulder County and nearby.'],
  'design-partners': ['Design Partners | Quest Construction, Lafayette, CO',
    'Quest Construction builds with partner designers and with homeowners who bring their own design, across Boulder County and the north Denver suburbs.'],
  'design-partner-projects': ['Partner-Designed Remodels in Boulder County, CO | Quest Construction',
    'Kitchens, baths, basements and whole-home remodels designed with an independent partner designer and built by Quest Construction.'],
  projects: ['Remodeling Projects in Boulder County, CO | Quest Construction',
    `Finished kitchens, baths, basements and whole-home remodels by Quest Construction in ${MAIN_TOWNS}, Colorado.`],
  'now-building': ['Now Building: Current Remodels | Quest Construction',
    'See the remodels Quest Construction is building right now in Lafayette, Broomfield, Erie and nearby Colorado towns.'],
  'your-vision': ['Your Vision – Our Build | Quest Construction',
    'Bring your own design and Quest Construction will build it. Kitchen and bath remodeling in Lafayette, Louisville, Boulder and nearby towns.'],
  'your-vision-kitchens': ['Your Kitchen Design, Built | Quest Construction',
    'Homeowner-designed kitchens built by Quest Construction in Lafayette, Louisville, Boulder and nearby Colorado towns.'],
  'your-vision-baths': ['Your Bathroom Design, Built | Quest Construction',
    'Homeowner-designed bathrooms built by Quest Construction in Lafayette, Louisville, Boulder and nearby Colorado towns.'],
  'buying-or-selling': ['Remodeling for Buyers and Sellers | Quest Construction, Lafayette, CO',
    'Buying or selling a home in Boulder County? Quest Construction helps with pre-sale updates and post-purchase remodels.'],
  kitchens: ['Kitchen Remodeling in Lafayette, Louisville & Boulder, CO | Quest Construction',
    `Custom kitchen remodels by Quest Construction in ${MAIN_TOWNS}, Colorado. See finished kitchens and schedule a consultation.`],
  baths: ['Bathroom Remodeling in Lafayette, Louisville & Boulder, CO | Quest Construction',
    `Bathroom remodels by Quest Construction in ${MAIN_TOWNS}, Colorado: curbless showers, tile, vanities and more.`],
  'whole-home': ['Whole-Home Remodeling in Lafayette, Superior & Boulder, CO | Quest Construction',
    `Whole-home remodels by Quest Construction in ${MAIN_TOWNS}, Colorado.`],
  basements: ['Basement Finishing in Lafayette, Superior & Erie, CO | Quest Construction',
    `Basement finishing by Quest Construction in ${MAIN_TOWNS}, Colorado: wet bars, guest suites, egress windows and baths.`],
  additions: ['Home Additions in Lafayette & Boulder County, CO | Quest Construction', `Home additions by Quest Construction in ${MAIN_TOWNS}, Colorado.`],
  adus: ['ADUs in Lafayette & Boulder County, CO | Quest Construction', `Accessory dwelling units by Quest Construction in ${MAIN_TOWNS}, Colorado.`],
  decks: ['Decks in Lafayette & Boulder County, CO | Quest Construction', `Decks by Quest Construction in ${MAIN_TOWNS}, Colorado.`],
};
const SCOPE_WORD = { Kitchens: 'Kitchen Remodel', Baths: 'Bathroom Remodel', Basements: 'Basement Finish',
  'Whole Home': 'Whole-Home Remodel', Decks: 'Deck', Additions: 'Addition', ADUs: 'ADU' };
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const unesc = (t) => String(t).replace(/&amp;/g, '&');
// On phones the photo viewer uses the full width, with the arrows under the photo.
const VIEWER_CSS = `\n<style>@media (max-width: 700px){[aria-label="Photo viewer"]{padding:84px 8px 130px !important;}[aria-label="Photo viewer"] .lbbtn:not([aria-label^="Close"]){top:auto !important;bottom:56px;transform:none !important;}}</style>`;
const BUSINESS = {
  '@context': 'https://schema.org', '@type': 'GeneralContractor', '@id': SITE + '#business',
  name: 'Quest Construction Ltd.', url: SITE, logo: SITE + 'img/logo.png', image: SITE + 'img/logo.png',
  telephone: '+1-720-539-2079', email: 'quest2build@gmail.com',
  address: { '@type': 'PostalAddress', streetAddress: '880 Sparta Drive', addressLocality: 'Lafayette', addressRegion: 'CO', postalCode: '80026', addressCountry: 'US' },
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '07:00', closes: '17:00' }],
  areaServed: ['Lafayette', 'Louisville', 'Superior', 'Erie', 'Boulder', 'Broomfield', 'Gunbarrel', 'Niwot', 'Westminster', 'Thornton',
    'Northglenn', 'Frederick', 'Firestone', 'Dacono', 'Longmont', 'Arvada'].map((n) => ({ '@type': 'City', name: n + ', CO' })),
  sameAs: ['https://www.instagram.com/quest_construction_ltd/'],
};
const sitemap = [];
const blobMap = JSON.parse(fs.existsSync(path.join(OUT, 'img/blobs.json')) ? fs.readFileSync(path.join(OUT, 'img/blobs.json'), 'utf8') : '{}');

function rewrite(html) {
  html = html.replace(/(["'(])([A-Za-z0-9_-]+)\.dc\.html(#[^"')]*)?(["')])/g, (m, a, stem, hash, b) => {
    const n = pageName(stem);
    return a + (n === 'index' ? './' : n + '.html') + (hash || '') + b;
  });
  html = html.replace(/\/_blob\/([0-9a-f]{32})/g, (m, id) => blobMap[id] ? 'img/' + blobMap[id] : m);
  return html;
}

// The town map on the Projects page lists the same projects as the cards on that page, read from the cards themselves.
function townProjects(src) {
  const { document } = parseHTML(`<div>${src.replace(/<sc-if[\s\S]*?<\/sc-if>/g, '')}</div>`);
  return [...document.querySelectorAll('article')].filter((a) => a.querySelector('h2') && a.querySelector('p')).map((a) => {
    const bits = a.querySelector('p').textContent.split('·').map((t) => t.trim());
    return { name: a.querySelector('h2').textContent.trim(), href: a.querySelector('a').getAttribute('href'),
      img: a.querySelector('img').getAttribute('src'), town: bits[bits.length - 1],
      type: bits[0] + (a.querySelector('.pill') ? ' · Now building' : '') };
  });
}

// The town map is one set of files in _src/partials, dropped into any page that has these markers:
//   TOWN_MAP_CSS, TOWN_MAP_JS, and TOWN_MAP (the map in the page) or TOWN_MAP_THUMB + TOWN_MAP_FULL (small map that opens full screen).
const partial = (f) => fs.readFileSync(path.join(SRC, '..', 'partials', f), 'utf8').trim();
function addTownMap(src) {
  return src.replace('/*TOWN_MAP_CSS*/', () => partial('town-map.css'))
    .replace('/*TOWN_MAP_JS*/', () => partial('town-map.js'))
    .replace('<!--TOWN_MAP_THUMB-->', () => partial('town-map-thumb.html'))
    .replace('<!--TOWN_MAP_FULL-->', () => partial('town-map-full.html'))
    .replace('<!--TOWN_MAP-->', () => partial('town-map.html'));
}
// The small map picture is drawn from the finished Projects page, so its pins always match.
function writeTownMapPicture(html) {
  const svg = parseHTML(`<div>${html}</div>`).document.querySelector('.tm-box svg');
  const shapes = [...svg.querySelectorAll('path')].map((p) => {
    const pin = p.getAttribute('class') === 'tm-pin', fill = p.getAttribute('fill');
    if (fill === 'none') return '';
    return `<path fill="${pin ? fill : '#E6E1D8'}" stroke="${pin ? p.getAttribute('stroke') : '#FFFFFF'}" stroke-width="${pin ? 1.6 : 2}"${pin ? ` transform="${p.getAttribute('transform')}"` : ''} fill-rule="evenodd" d="${p.getAttribute('d')}"/>`;
  });
  fs.writeFileSync(path.join(OUT, 'img/town-map.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="310 215 680 510"><rect x="0" y="0" width="1000" height="959" fill="#F5F3EF"/>${shapes.join('')}</svg>\n`);
}

function prerender(templateHTML, classCode, props) {
  const { window, document } = parseHTML(`<!doctype html><html><head></head><body><div id="r"></div><template id="t">${templateHTML}</template></body></html>`);
  const ctx = { window, document, console, Promise, Object, Array, Math, Number, String, JSON, setTimeout: () => 0, clearTimeout: () => {}, queueMicrotask: (f) => Promise.resolve().then(f) };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(runtimeSrc, ctx);
  ctx.DCLogic = window.DCLogic; ctx.__dcMount = window.__dcMount;
  const Component = vm.runInContext(`(function(){ ${classCode}; return Component; })()`, ctx);
  const tpl = document.getElementById('t');
  const target = document.getElementById('r');
  ctx.__dcMount({ document, Component, template: tpl.content || tpl, target, props, live: false });
  return target.innerHTML.replace(/<!--(if|for)-->/g, '');
}

fs.mkdirSync(OUT, { recursive: true });
const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.dc.html'));
const report = [];
for (const f of files) {
  const stem = f.replace('.dc.html', '');
  const src = rewrite(addTownMap(fs.readFileSync(path.join(SRC, f), 'utf8')));
  const title = (src.match(/<title>([\s\S]*?)<\/title>/) || [, 'Quest Construction'])[1];
  const helmet = (src.match(/<helmet>([\s\S]*?)<\/helmet>/) || [, ''])[1];
  const xdc = (src.match(/<x-dc>([\s\S]*?)<\/x-dc>/) || [, ''])[1].replace(/<helmet>[\s\S]*?<\/helmet>/, '');
  const sm = src.match(/<script type="text\/x-dc" data-dc-script data-props='([^']*)'>([\s\S]*?)<\/script>/);
  const propsDecl = sm ? JSON.parse(sm[1].replace(/&apos;/g, "'")) : {};
  let classCode = sm ? sm[2] : 'class Component extends DCLogic {}';
  if (classCode.includes('/*TOWN_PROJECTS*/[]')) {
    const list = townProjects(rewrite(fs.readFileSync(path.join(SRC, 'Projects.dc.html'), 'utf8')));
    for (const p of list) if (!classCode.includes(`['${p.town}',`)) report.push(`${f}: "${p.name}" is in ${p.town}, which is not in the map's TOWNS list`);
    classCode = classCode.replace('/*TOWN_PROJECTS*/[]', () => JSON.stringify(list));
  }
  const props = {};
  for (const [k, v] of Object.entries(propsDecl)) if (!k.startsWith('$')) props[k] = v.default;
  let pre = '';
  try { pre = prerender(xdc, classCode, props); } catch (e) { report.push(`${f}: prerender failed: ${e.message}`); }
  const name = pageName(stem);
  if (name === 'projects' && pre) writeTownMapPicture(pre);
  const { document: pdoc } = parseHTML(`<div>${pre}</div>`);
  const firstP = [...pdoc.querySelectorAll('p')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).find((t) => t.length > 60) || '';
  // Project pages: read "Location" and "Scope" from the details list.
  const ptext = (pdoc.querySelector("div") || pdoc.documentElement).textContent.replace(/\s+/g, ' ');
  let loc = (ptext.match(/Location\s*([A-Z][A-Za-z ]+?), CO/) || [])[1];
  let scope = (ptext.match(/Scope\s*([A-Za-z ,]+?)\s*Completed/) || [])[1];
  if (name === 'walnut-white-quartz') { loc = loc || 'Superior'; scope = scope || 'Kitchens'; }
  // The one-line summary under the page heading.
  const h1 = pdoc.querySelector('h1');
  let lead = h1 && h1.nextElementSibling && h1.nextElementSibling.tagName === 'P' ? h1.nextElementSibling.textContent.replace(/\s+/g, ' ').trim() : '';
  if (lead.length < 20) lead = firstP;
  const pageTitle = unesc(title.replace(/^Quest Construction\s*[—-]\s*/, ''));
  let seoTitle, desc;
  if (SEO[name]) [seoTitle, desc] = SEO[name];
  else if (loc && scope) {
    const kind = SCOPE_WORD[scope.split(',')[0].trim()] || 'Remodel';
    seoTitle = `${pageTitle} | ${kind} in ${loc}, CO | ${BRAND}`;
    desc = `${pageTitle}: a ${kind.toLowerCase()} in ${loc}, Colorado by ${BRAND}. ${lead}`;
  } else {
    seoTitle = `${pageTitle} | ${BRAND}`;
    desc = firstP || `${BRAND}: design-build remodeling in ${MAIN_TOWNS}, Colorado.`;
  }
  if (desc.length > 160) desc = desc.slice(0, 157).replace(/\s+\S*$/, '') + '…';
  const url = SITE + (name === 'index' ? '' : name + '.html');
  const img = [...pdoc.querySelectorAll('img')].map((i) => i.getAttribute('src')).find((u) => u && /^img\/.*\.jpe?g$/i.test(u)) || 'img/b-417c1c5990.jpg';
  const hidden = HIDDEN.has(name);
  if (!hidden) sitemap.push(url);
  const ld = (name === 'index' || name === 'contact' || name === 'about') ? `\n<script type="application/ld+json">${JSON.stringify(BUSINESS)}</script>` : '';
  const head = `<title>${esc(seoTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">${hidden ? '\n<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${BRAND}">
<meta property="og:title" content="${esc(seoTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE + img}">
<meta name="twitter:card" content="summary_large_image">${ld}`;
  const out = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head}
<link rel="icon" href="img/favicon.png">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png">
${helmet.trim()}
<style>template{display:none}</style>${xdc.includes('aria-label="Photo viewer"') ? VIEWER_CSS : ''}
</head>
<body>
<div id="dc-root">${pre}</div>
<template id="dc-tpl">${xdc}</template>
<script src="dc-runtime.js"></script>
<script>
${classCode}
(function(){var r=document.getElementById('dc-root');var t=document.getElementById('dc-tpl');r.innerHTML='';window.__dcMount({document:document,Component:Component,template:t.content,target:r,props:${JSON.stringify(props)},live:true});})();
</script>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, pageName(stem) + '.html'), out);
}
fs.copyFileSync(new URL('./dc-runtime.js', import.meta.url), path.join(OUT, 'dc-runtime.js'));

// Forwards from the old Topline site's addresses (from its sitemap, Dec 2026) to the new pages. GitHub Pages can't do
// server redirects, so each old address gets a tiny page that jumps to the new one (and tells Google where it moved).
const redirFile = path.join(SRC, '..', 'redirects.json');
if (fs.existsSync(redirFile)) {
  const redirects = JSON.parse(fs.readFileSync(redirFile, 'utf8'));
  for (const [oldPath, target] of Object.entries(redirects)) {
    const [page, hash] = target.split('#');
    const parts = oldPath.split('/').filter(Boolean);
    const up = '../'.repeat(parts.length);
    const file = (page === 'index' ? '' : page + '.html') + (hash ? '#' + hash : '');
    const rel = (up || './') + file;
    const abs = SITE + (page === 'index' ? '' : page + '.html');
    const dir = path.join(OUT, ...parts);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Quest Construction</title>
<link rel="canonical" href="${abs}">
<meta http-equiv="refresh" content="0; url=${rel}">
<script>location.replace(${JSON.stringify(rel)} + location.search);</script>
</head><body><p>This page has moved. <a href="${rel}">Continue to Quest Construction</a>.</p></body></html>
`);
  }
  console.log(Object.keys(redirects).length + ' old addresses forwarded');
}
const today = new Date().toISOString().slice(0, 10);
sitemap.sort((a, b) => (a === SITE ? -1 : b === SITE ? 1 : a.localeCompare(b)));
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(files.length + ' pages, ' + sitemap.length + ' in sitemap');
console.log(report.join('\n'));
