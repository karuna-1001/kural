# TODO

Roadmap for the Thirukkural data + API + apps project, split into **Backend (BE)** and **Frontend (FE)** for easy assignment. Tick items (`- [x]`) as they land; add new ones under the right section and phase.

## Where it stands (2026-12-28)

Live: all 1330 kurals, the API on Render and a Tamil-first website on Vercel. They were built inside the first Express + NeDB repo, not the target monorepo below. The website is plain HTML/CSS/JS with pages for the kural of the day, a kural, an adhikaram, search and wallpapers, not the three-pane reader. The Decisions below are still the agreed target; two of them now need a fresh look:

- [ ] Decide: keep the current website, or still build the three-pane reader (FE Phases 1–3)
- [ ] Decide: keep Express + NeDB on Render, or still move to a Cloudflare Worker and pnpm workspaces (BE Phases 3–4)

## Decisions (shared)

- **Source vs output:** data lives in separate human-edited YAML files (one per work); a build step validates and compiles it into JSON outputs shaped per consumer (per-kural merged, per-language slices, per-work bundles, TRMNL payloads). `dist/` is generated, never hand-edited.
- **One file per work, not per language:** e.g. `translations/en/pope-1886.yml`. Every work is registered once in `works.yml` with author, year, edition, source, license, type, coverage, `primary` flag.
- **Licensing:** only public-domain or openly licensed works. Do not import Mu. Varadarasan, Solomon Pappaiya, Kalaignar, P.S. Sundaram, etc. without permission. Do not scrape sites with no stated license (e.g. thirukkural.com, thirukural.ai).
- **Media** (audio/image/video) is stored outside git (R2/S3 or external hosts); git holds metadata manifests only.
- **Hierarchy:** 3 paal, 133 adhikaram are fixed. Iyal grouping varies by commentator — model it as switchable scheme data (`structure/iyal-<scheme>.yml`), default Parimelazhagar (9 iyals: 4 / 3 / 2).
- **Repo shape:** monorepo — `data/`, `packages/{schema,build,sdk}`, `apps/{api,web,trmnl}`.
- **Web UI:** three-pane, Gmail-like (left: paal radios → iyal list → adhikaram list; middle: the 10 kurals; right: detail pane). Interface language is **Tamil first**; all UI strings in `messages/ta.json`, English later.
- **API filtering:** small defaults + `available` index; callers pick with `lang=`, `works=`, `include=`, `fields=`.
- **TRMNL:** one kural per screen, changes at most every 6 hours (`per_day` = 1 | 2 | 4), chosen deterministically: `slot = floor(local_hours / (24/per_day))`, `kural = (slot * 7919) mod 1330 + 1`.

## FE ↔ BE contract

FE depends on these BE outputs. Agree their shape first (Phase 1 schemas); none of these exist yet. The current website uses `/kurals.json`, `/api/couplets/search`, `/api/translators` and `/api/chapters` instead.

| BE output | Used by FE for |
|---|---|
| `dist/catalog.json` | Sidebar (paal / iyal / adhikaram), language and translator dropdowns |
| `GET /api/adhikaram/{n}?fields=number,text` | Middle list of 10 kurals |
| `GET /api/kural/{n}?lang=&works=&include=` (with `available`) | Right detail pane |
| `GET /api/trmnl?per_day=&tz=&lang=` | TRMNL Liquid templates |
| `packages/sdk` | Typed client for all of the above |

---

# Backend (BE)

## BE Phase 0 — Fix current repo

- [x] Fix startup crash: open the NeDB file once, in `src/db.js`
- [x] Move `/search` above `/:number` in `src/routes/couplets.js` (`/chapters` and `/sections` were removed)
- [x] Escape user input before `new RegExp(...)` in `/search` (crash + ReDoS)
- [x] Apply the `division` filter in `/search` (parsed but ignored)
- [x] Validate `page` (≥1) and `limit` (1–100)
- [x] Use translator ids from the data files (Hindi and Tamil authors had empty ids)
- [x] Fix hierarchy data: 9 iyals, 133 adhikaram, consistent ranges
- [ ] Add a `/health` route outside the rate limit and point `healthCheckPath` in `render.yaml` at it (now `/api/couplets`, which is rate limited)
- [x] Count each visitor's requests apart on Render (`src/middleware/visitor.js`); limit raised to 1000 an hour
- [ ] Make sure the limits won't block TRMNL, whose shared servers fetch for many users
- [x] Get the live site up again and correct the README URL (now `kural-api-43sh.onrender.com`)
- [x] Clean README: new data layout, current response fields (`translator_id`; no `tamil_explanation` or `keywords`), `/api/translators`, placeholder clone URL
- [ ] Remove unused code and data: `data/couplets/*.yml` (keep its `keywords` first), `coupletSchema.js` and `joi`, `dotenv`
- [ ] Keep `npm test` out of `.claude/worktrees/` (`testPathIgnorePatterns` and `modulePathIgnorePatterns` in `jest.config.js`)

## BE Phase 1 — Schema and data layout

- [x] Split translations and commentaries into one file per work (`data/translations/{lang}/`)
- [ ] Finish the target layout: `works.yml`, `text/kural.yml`, `structure/` (paal, iyal schemes, adhikaram with `names: {ta, en}`), `translations/{lang}/{work}.yml`, `commentaries/{lang}/{work}.yml`, `transliterations/`, `media/*.yml`
- [ ] Add `schemaVersion` and `coverage` to every file
- [ ] Write JSON Schemas for each file type (validate YAML in CI); generate TypeScript types for FE
- [ ] Move the existing data (1330 couplets in two forms, 6 works) into the target layout as fixtures
- [ ] Publish the FE ↔ BE contract shapes (catalog, adhikaram list, kural detail with `available`)

## BE Phase 2 — Data collection

- [ ] **Rights, live now:** the API publicly serves `pssundaram1990` and `varadarasan1965` (kurals 1–2 only), which the licensing decision rules out without permission: get it or remove them. `chakravarti1965` needs a rights check
- [x] Import 1330 Tamil kurals from tk120404/thirukkural (Apache-2.0), corrected; add the traditional form from Tamil Wikisource (CC BY-SA 4.0)
- [ ] Add transliteration; credit every source in `works.yml`
- [x] Compare the text with Project Madurai and Tamil Wikisource; record sources and changes in `data/couplets-text-notes.md`
- [x] Complete G.U. Pope's verse and the Drew & Lazarus prose (1886, public domain) from Project Madurai; 671–680 from tk120404
- [x] Add Parimelazhagar's meaning of every kural from Tamil Wikisource (CC BY-SA 4.0)
- [ ] Add Parimelazhagar's longer notes (விளக்கம்)
- [ ] Survey public-domain translations in other languages (Wikipedia "Tirukkural translations" list; author life + 60 years in India)

## BE Phase 3 — Build pipeline

- [ ] Rewrite `scripts/build-db.js` as `packages/build`: validate → join by kural number → emit `dist/`
  - `dist/catalog.json` (structure, languages, works)
  - `dist/kural/NNNN/{core,index,<lang>,<lang>-commentary,media}.json`
  - `dist/works/{lang}/{work}.json`
  - `dist/trmnl/…`
- [ ] CI: schema validation, numbers 1–1330, `license` + `source` required, coverage report
- [x] Jest tests for the current API, website, pictures and data
- [ ] ESLint + Prettier config; Jest tests for the new build output

## BE Phase 4 — API and hosting

- [ ] Restructure into pnpm workspaces (+ optional Turborepo); retire Express + NeDB once `apps/api` is live
- [ ] `apps/api` Cloudflare Worker: compose responses from `dist/` slices; `lang` / `works` / `include` / `fields`; `Accept-Language` fallback
- [ ] `GET /api/adhikaram/{n}` list endpoint
- [ ] Normalize query params for CDN cache keys; gzip/brotli
- [x] `GET /api/chapters` (the whole hierarchy) and `GET /api/wallpaper` (PNG of a kural, any size, 16 greys for e-ink)
- [ ] `/api/trmnl?per_day=1|2|4&tz=…&lang=…` with `next_change_at`; `Cache-Control` until then
- [ ] `packages/sdk`: typed client generated from the schemas
- [ ] Deploy `dist/` (R2 / Pages) and the Worker; tag data releases (`data-vX.Y.Z`)

## BE Phase 5 — Media and growth

- [ ] Set up R2/S3 for media; media manifest schema; add Tamil recitation audio (own or clearly licensed)
- [ ] Search index covering every language (`/api/couplets/search` skips Hindi) and `/api/search`
- [ ] Data for later features: simplified/kids works, word-by-word meanings, related kurals
- [ ] Contributor guide: adding a language / work, license rules; CODEOWNERS per language folder
- [ ] Consider collaborating with nramc/thirukkural-api instead of duplicating effort

---

# Frontend (FE)

## FE — Current website (`web/`)

- [x] Kural of the day, kural, adhikaram and search pages; Tamil interface with an English switch, text in `web/messages/`
- [x] Commentary and translations from the API; easy and traditional spelling
- [x] Wallpapers with sharing as PNG, PDF and PowerPoint, QR codes and link previews
- [x] Website themes, home-screen install and offline copy
- [x] Deploy the website on Vercel, apart from the API
- [ ] Improve the wallpaper design and elements (in progress in its own session)
- [ ] Try the live site on a real phone, in Safari, without internet, and as a WhatsApp link preview
- [ ] Return "not found" for unknown addresses: `/nothing` on Vercel was seen opening the normal page

## FE Phase 1 — Setup (three-pane reader; see the decision at the top)

- [ ] Scaffold `apps/web` (Astro or Next.js, static generation) inside the monorepo
- [ ] i18n setup: Tamil default, all strings in `messages/ta.json`, `<html lang="ta">`, locale-prefixed URLs (`/ta/...`)
- [ ] Load Noto Sans Tamil; base layout tokens; test widths with real Tamil labels
- [ ] Fixture data matching the FE ↔ BE contract

## FE Phase 2 — Three-pane reader

- [ ] Left sidebar: paal radios → iyal list → adhikaram list, driven by `catalog.json`
- [ ] Middle pane: 10 kurals of the selected adhikaram (2-line preview, available-language tags, prev/next adhikaram)
- [ ] Right detail pane: Tamil text, transliteration, translation (language + translator dropdowns), commentary (commentator dropdown), media, credits/license, prev/next, share, close
- [ ] Empty states from `available` (e.g. "இன்னும் மொழிபெயர்ப்பு இல்லை" + contribute link)
- [ ] Filter state in the URL (`/ta/kural/1?lang=en&works=pope-1886`) so links are shareable
- [ ] Responsive: one pane at a time on mobile (sidebar → list → detail)

## FE Phase 3 — Integrate with API

- [ ] Replace fixtures with `packages/sdk` calls once BE Phase 4 is live
- [ ] Pre-render the text of 1330 kural pages for speed and SEO (`dist/` has a page for each now, but only its title and preview tags differ)
- [ ] Audio player for recitations (after BE media)
- [ ] Search UI (after BE search index)

## FE Phase 4 — TRMNL recipe

- [ ] Liquid templates for full / half / quadrant layouts using `/api/trmnl`
- [ ] Decide whether to use `kural-bg.png` (1872×1404 statue drawing) as the background; record its source and license
- [ ] Load Noto Sans Tamil in the template; verify on a real e-ink render
- [ ] Recipe form fields: per day (1 / 2 / 4), timezone, translation; publish the recipe

## FE Phase 5 — Later

- [x] English interface (`web/messages/en.json`)
- [ ] Separate English addresses (`/en/...`)
- [ ] Kids mode (simplified works), word-by-word meanings, related kurals views
- [ ] Iyal scheme switcher in the sidebar

---

## Tracking

- [ ] Move this list to GitHub Issues + milestones once contributors join (labels `be`, `fe`, `data`, `trmnl`; `brew install gh`)
