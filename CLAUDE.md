# Quest Construction website (questconstructionltd.com)

LIVE since Dec 30 2026 at https://questconstructionltd.com (GitHub Pages, branch main, root; CNAME file in repo,
Enforce HTTPS on). The old preview address now forwards to the domain.

## How the site is built
- Source pages: `_src/project/*.dc.html` — copied from the design mockup artifact
  (https://claude.ai/artifact/115JNrAPdXSzVcv4muKWH4, files under project/). Images in `_src/project/img/`.
- Build: `cd _src/tools && npm install && node build.mjs ../project ../../` — writes one static .html per page to the
  repo root plus `dc-runtime.js` (a tiny renderer that keeps the mockup's animations, swipers and menus working),
  pre-rendering each page's HTML for search engines.
- Page names: see the NAME map in build.mjs (Main → index.html, CatKitchens → kitchens.html, P-blue-arch → blue-arch.html …).
- Images: copy `_src/project/img/*` to `img/` in the repo root. `/_blob/<id>` uploads from the artifact must be fetched
  with read_asset and listed in `img/blobs.json` ({id: filename}).

## Status (Dec 17 2026)
- All 50 pages built and published to the preview (repo root). All photos + 33 blob uploads are in `img/`
  (blobs mapped in `img/blobs.json`; logo = img/logo.png; favicon/apple-touch-icon made from it).
- Footer on every page has Contact, Hours and Areas we serve (main towns incl. Gunbarrel first). This was added
  directly to the `_src/project/*.dc.html` sources (div.q-info), so re-copying a page from the mockup drops it.
- Footer Contact block also links to our Instagram (quest_construction_ltd), added Dec 31 2026; also in the business JSON-LD (sameAs).
- Contact form posts to Web3Forms (api.web3forms.com/submit, public access key in Contact.dc.html, delivers to
  quest2build@gmail.com). 20s timeout; on failure it shows phone/email. FormSubmit was dropped (it hung).
- Search basics (Dec 17): build.mjs writes town-focused titles/descriptions (hand-written SEO map for main pages;
  project pages built from their Location + Scope), canonical + share (og) tags, business JSON-LD on home/about/contact,
  sitemap.xml and robots.txt. All absolute URLs use SITE (default https://questconstructionltd.com/). Hidden pages
  (additions, adus, decks) get noindex and stay out of the sitemap; remove them from HIDDEN when Jim shows them.
- Old Topline addresses (all 130 in its sitemap, Dec 28 2026) forward to the new pages: map in `_src/redirects.json`,
  build.mjs writes a small jump page at each old path (services/, galleries/, blog/, reviews/, team/, showcases/).
  Blog posts go to the matching category or Home. Still to do at the switch: Google Search Console + submit sitemap.
  Launch checklist: project file launch/launch-checklist.md.
- "Open to the Rafters" (Broomfield): finished, waiting on final photos. Keep the "Now building" status until new
  shots arrive, then add after-shots and swipers. Shot guide: https://claude.ai/artifact/5B2Fvp9cRoSUvwqWZMECMd
- A second job waiting on after-shots. Shot guide: https://claude.ai/artifact/7nVcRkQNxAuZdRgYd2ZwsW
- Still to add when photos come: three more jobs (a remodel, its basement, and one more); see the project notes.
- Dec 29 2026: `Partners.dc.html` → design-partner-projects.html lists every partner-designed project by type; the menu
  links to its sections under Design Partners. A new partner-designed project goes there as well as its category page.
  Menu "Reviews" and "Read all reviews" open our own reviews.html (`Reviews.dc.html`): the 36 Google reviews in full, first name
  + last initial, with a link to Google. New Google reviews are added there by hand (update the count in the intro and in build.mjs).
  A "See this project →" link (a.rv-l) sits under a review only when the job is confirmed; the match list stays in project memory. Baths order: The Spa House first, then Quiet White; Marble & Wood and Brass & Handmade Tile last.
  Hearth & Island is Whole Home only (not Kitchens or Baths).
  Renamed: open-to-the-rafters.html (was vaulted-great-room), deck-with-landing.html (was two-level-deck).
- Dec 30 2026: all project pages share one top (small label, title, details list, rounded photo). No "Back to ..." button and no
  Home / Projects / ... line on any page (Jim: it wastes the top space); the small label above the title links back.
- Dec 30 2026: homeowner-designed jobs added (two-tone-weave = kitchen and storm-gray = bath of one job, kept separate; gold-vein, emerald-wall, pebble-glass, cobalt-terracotta).
  Portrait before/after pairs on these use a taller frame (aspect-ratio 4 / 5 on div.ba). A new homeowner-designed project goes
  on its category page, Projects, and VisionKitchens or VisionBaths.
- Town map ("Where we've built"): on the Projects page, plus a small map on Home and Reviews that opens it full screen. All of it is
  in `_src/partials/town-map*`; build.mjs drops it into the pages and draws img/town-map.svg. One pin per job, bunched around its
  town in a made-up pattern. Never place a pin at a real address. Site projects are read from the cards on the Projects page. Jim's
  job counts go in TOWNS in town-map.js: jobs done or under way, then booked jobs not started (never count those as done; move them over
  when they start). Counts of Dec 30 2026: 94 done or under way, 8 coming up. A project in a new town needs a TOWNS row (the build warns).
- Photo adds: Jim drops pics and captions in the project; add them and tell him what changed.

## Launch (switched Dec 30 2026)
- GoDaddy now: A @ → 185.199.108/109/110/111.153, CNAME www → quest2build.github.io. Undo = A @ 34.150.148.237,
  CNAME www → questconstructionltd.com (Topline), and remove the CNAME file. The padlock only issued after Jim
  removed and re-saved the custom domain in GitHub Settings → Pages (a pushed CNAME file alone didn't start it).
- Topline exit (answered Dec 2026): month-to-month, no contract, no exit fee. The phone and email on the site are
  Jim's own, not Topline's.
- DNS: the domain stays in Jim's GoDaddy account; nameservers were never changed. Only two records point to Topline:
  the A record (@) and the CNAME (www). On switch day replace just those two with GitHub Pages (A @ → GitHub Pages
  IPs, CNAME www → quest2build.github.io) and set the custom domain in the repo. Leave MX and TXT records alone
  (they run Jim's email and verifications). Never touch GoDaddy without Jim at the keyboard.
- Before canceling Topline: get the old contact-form submissions exported. Photos and reviews are already Jim's.
- Google Business Profile: Jim is the primary owner. Two managers are probably Topline's; remove them after the
  switch, once Topline confirms which. Profile hours and the 16 service towns now match the site footer.
- After the switch: test the contact form, Google Search Console + submit sitemap.xml, then cancel Topline about a
  week later.

## Rules from Jim
- Main area (feature in headlines/project pages): Lafayette, Louisville, Superior, Erie, Boulder, Broomfield, Gunbarrel
  (Jim works a lot in Gunbarrel).
- Footer "Areas we serve" (all of these): Lafayette, Louisville, Superior, Boulder, Broomfield, Erie, Gunbarrel, Niwot,
  Westminster, Thornton, Northglenn, Frederick, Firestone, Dacono, Longmont, Arvada.
- Footer hours (from old site): Mon–Sat 7:00am–5:00pm, Sunday closed. Phone 720-539-2079, quest2build@gmail.com,
  880 Sparta Drive, Lafayette, CO 80026 (his own — not Topline's).
- Old Topline pages to redirect: Services, Galleries, Showcases, Reviews, Team, Blog.
- No client names/last names on the site; project nicknames + town only.
- Partner-designed wording; no designer names.
- Wording: Quest is "design + build" with partner designers (two contracts: client ↔ designer, client ↔ Quest).
  Never call Quest a design-build firm; use "design-build" only in comparison sentences (e.g. "the ease of a
  design-build firm, with an independent designer in your corner").
- No prices or ballpark budget numbers anywhere on the site.
- Never send emails for Jim; drafts only.
- Never switch the domain or touch GoDaddy without Jim there. Jim enters all passwords and verification codes himself.
- Golden is not in the service area.
- Every change must be undoable (its own commit/PR).
- Ask before publishing big changes; small photo adds are fine, then tell him what changed.
