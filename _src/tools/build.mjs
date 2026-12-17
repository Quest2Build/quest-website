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
  'RealEstate': 'buying-or-selling', 'Contact': 'contact', 'Project': 'walnut-white-quartz', 'VisionProject': 'room-with-a-view',
  'CatKitchens': 'kitchens', 'CatBaths': 'baths', 'CatWhole': 'whole-home', 'CatBasements': 'basements',
  'CatAdditions': 'additions', 'CatADUs': 'adus', 'CatDecks': 'decks',
};
const pageName = (stem) => NAME[stem] || stem.replace(/^P-/, '');
const blobMap = JSON.parse(fs.existsSync(path.join(OUT, 'img/blobs.json')) ? fs.readFileSync(path.join(OUT, 'img/blobs.json'), 'utf8') : '{}');

function rewrite(html) {
  html = html.replace(/(["'(])([A-Za-z0-9_-]+)\.dc\.html(#[^"')]*)?(["')])/g, (m, a, stem, hash, b) => {
    const n = pageName(stem);
    return a + (n === 'index' ? './' : n + '.html') + (hash || '') + b;
  });
  html = html.replace(/\/_blob\/([0-9a-f]{32})/g, (m, id) => blobMap[id] ? 'img/' + blobMap[id] : m);
  return html;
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
  const src = rewrite(fs.readFileSync(path.join(SRC, f), 'utf8'));
  const title = (src.match(/<title>([\s\S]*?)<\/title>/) || [, 'Quest Construction'])[1];
  const helmet = (src.match(/<helmet>([\s\S]*?)<\/helmet>/) || [, ''])[1];
  const xdc = (src.match(/<x-dc>([\s\S]*?)<\/x-dc>/) || [, ''])[1].replace(/<helmet>[\s\S]*?<\/helmet>/, '');
  const sm = src.match(/<script type="text\/x-dc" data-dc-script data-props='([^']*)'>([\s\S]*?)<\/script>/);
  const propsDecl = sm ? JSON.parse(sm[1].replace(/&apos;/g, "'")) : {};
  const classCode = sm ? sm[2] : 'class Component extends DCLogic {}';
  const props = {};
  for (const [k, v] of Object.entries(propsDecl)) if (!k.startsWith('$')) props[k] = v.default;
  let pre = '';
  try { pre = prerender(xdc, classCode, props); } catch (e) { report.push(`${f}: prerender failed: ${e.message}`); }
  const desc = (() => {
    const { document } = parseHTML(`<div>${pre}</div>`);
    const p = [...document.querySelectorAll('p')].map((x) => x.textContent.trim()).find((t) => t.length > 60);
    return p ? p.slice(0, 155).replace(/"/g, '&quot;') : 'Quest Construction — design + build remodeling in Lafayette, Louisville, Superior, Erie, Boulder, Broomfield and Gunbarrel, Colorado.';
  })();
  const out = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="icon" href="img/favicon.png">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png">
${helmet.trim()}
<style>template{display:none}</style>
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
console.log(files.length + ' pages');
console.log(report.join('\n'));
