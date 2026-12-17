# Quest Construction website (questconstructionltd.com)

Live preview: https://quest2build.github.io/quest-website/ (GitHub Pages, branch main, root).

## How the site is built
- Source pages: `_src/project/*.dc.html` — copied from the design mockup artifact
  (https://claude.ai/artifact/115JNrAPdXSzVcv4muKWH4, files under project/). Images in `_src/project/img/`.
- Build: `cd _src/tools && npm install && node build.mjs ../project ../../` — writes one static .html per page to the
  repo root plus `dc-runtime.js` (a tiny renderer that keeps the mockup's animations, swipers and menus working),
  pre-rendering each page's HTML for search engines.
- Page names: see the NAME map in build.mjs (Main → index.html, CatKitchens → kitchens.html, P-blue-arch → blue-arch.html …).
- Images: copy `_src/project/img/*` to `img/` in the repo root. `/_blob/<id>` uploads from the artifact must be fetched
  with read_asset and listed in `img/blobs.json` ({id: filename}).

## Status (Dec 16 2026)
- Hosting + push tested OK.
- Engine (build.mjs + dc-runtime.js) renders all 49 pages; not yet published.
- Photos: 51 of ~181 copied into `_src/project/img`; remaining batches are listed in `_src/tools/batches.json`
  (batch 0 done). Blob uploads (~33, incl. logo 95c7b4655490b4f224a0bd52c25af0a4) not fetched yet.

## Rules from Jim
- No client names/last names on the site; project nicknames + town only.
- Partner-designed wording; no designer names.
- Ask before publishing big changes; small photo adds are fine, then tell him what changed.
