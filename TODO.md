# TODO

Roadmap for the Thirukkural data + API + apps project, split into **Backend (BE)** and **Frontend (FE)** for easy assignment. Tick items (`- [x]`) as they land; add new ones under the right section and phase.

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

FE depends on these BE outputs. Agree their shape first (Phase 1 schemas); until they exist, FE builds against fixtures generated from the 2 sample couplets.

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

- [ ] Move `/search`, `/chapters`, `/sections` above `/:number` in `src/routes/couplets.js` (currently all return 400)
- [ ] Escape user input before `new RegExp(...)` in `/search` (crash + ReDoS)
- [ ] Apply the `division` filter in `/search` (parsed but ignored)
- [ ] Validate `page` (≥1) and `limit` (1–100)
- [ ] Add a `/` route so Render's `healthCheckPath: /` passes
- [ ] Fix hierarchy data: `sections.yml` / `divisions.yml` ranges and README "133 sections" (see iyal decision)
- [ ] Clean README: single license (ISC vs MIT), drop stale `/api/kural/*` endpoints, fix escaped backticks and placeholder clone URL

## BE Phase 1 — Schema and data layout

- [ ] Draft new layout: `works.yml`, `text/kural.yml`, `structure/` (paal, iyal schemes, adhikaram with `names: {ta, en}`), `translations/{lang}/{work}.yml`, `commentaries/{lang}/{work}.yml`, `transliterations/`, `media/*.yml`
- [ ] Add `schemaVersion` and `coverage` to every file
- [ ] Write JSON Schemas for each file type (validate YAML in CI); generate TypeScript types for FE
- [ ] Migrate the 2 existing couplets into the new layout as fixtures
- [ ] Publish the FE ↔ BE contract shapes (catalog, adhikaram list, kural detail with `available`)

## BE Phase 2 — Data collection

- [ ] Import 1330 Tamil kurals + transliteration from tk120404/thirukkural (Apache-2.0); credit in `works.yml`
- [ ] Spot-check text against a Project Madurai / Tamil Digital Library edition; record the edition
- [ ] Add G.U. Pope (1886) English translation (public domain)
- [ ] Add Parimelazhagar commentary (public domain)
- [ ] Survey public-domain translations in other languages (Wikipedia "Tirukkural translations" list; author life + 60 years in India)

## BE Phase 3 — Build pipeline

- [ ] Rewrite `scripts/build-db.js` as `packages/build`: validate → join by kural number → emit `dist/`
  - `dist/catalog.json` (structure, languages, works)
  - `dist/kural/NNNN/{core,index,<lang>,<lang>-commentary,media}.json`
  - `dist/works/{lang}/{work}.json`
  - `dist/trmnl/…`
- [ ] CI: schema validation, numbers 1–1330, `license` + `source` required, coverage report
- [ ] ESLint + Prettier config; Jest tests for build output and API

## BE Phase 4 — API and hosting

- [ ] Restructure into pnpm workspaces (+ optional Turborepo); retire Express + NeDB once `apps/api` is live
- [ ] `apps/api` Cloudflare Worker: compose responses from `dist/` slices; `lang` / `works` / `include` / `fields`; `Accept-Language` fallback
- [ ] `GET /api/adhikaram/{n}` list endpoint
- [ ] Normalize query params for CDN cache keys; gzip/brotli
- [ ] `/api/trmnl?per_day=1|2|4&tz=…&lang=…` with `next_change_at`; `Cache-Control` until then
- [ ] `packages/sdk`: typed client generated from the schemas
- [ ] Deploy `dist/` (R2 / Pages) and the Worker; tag data releases (`data-vX.Y.Z`)

## BE Phase 5 — Media and growth

- [ ] Set up R2/S3 for media; media manifest schema; add Tamil recitation audio (own or clearly licensed)
- [ ] Search index (Tamil + translations) and `/api/search`
- [ ] Data for later features: simplified/kids works, word-by-word meanings, related kurals
- [ ] Contributor guide: adding a language / work, license rules; CODEOWNERS per language folder
- [ ] Consider collaborating with nramc/thirukkural-api instead of duplicating effort

---

# Frontend (FE)

## FE Phase 1 — Setup (can start now with fixtures)

- [ ] Scaffold `apps/web` (Astro or Next.js, static generation) inside the monorepo
- [ ] i18n setup: Tamil default, all strings in `messages/ta.json`, `<html lang="ta">`, locale-prefixed URLs (`/ta/...`)
- [ ] Load Noto Sans Tamil; base layout tokens; test widths with real Tamil labels
- [ ] Fixture data from the 2 sample couplets matching the FE ↔ BE contract

## FE Phase 2 — Three-pane reader

- [ ] Left sidebar: paal radios → iyal list → adhikaram list, driven by `catalog.json`
- [ ] Middle pane: 10 kurals of the selected adhikaram (2-line preview, available-language tags, prev/next adhikaram)
- [ ] Right detail pane: Tamil text, transliteration, translation (language + translator dropdowns), commentary (commentator dropdown), media, credits/license, prev/next, share, close
- [ ] Empty states from `available` (e.g. "இன்னும் மொழிபெயர்ப்பு இல்லை" + contribute link)
- [ ] Filter state in the URL (`/ta/kural/1?lang=en&works=pope-1886`) so links are shareable
- [ ] Responsive: one pane at a time on mobile (sidebar → list → detail)

## FE Phase 3 — Integrate with API

- [ ] Replace fixtures with `packages/sdk` calls once BE Phase 4 is live
- [ ] Pre-render 1330 kural pages for speed and SEO
- [ ] Audio player for recitations (after BE media)
- [ ] Search UI (after BE search index)

## FE Phase 4 — TRMNL recipe

- [ ] Liquid templates for full / half / quadrant layouts using `/api/trmnl`
- [ ] Load Noto Sans Tamil in the template; verify on a real e-ink render
- [ ] Recipe form fields: per day (1 / 2 / 4), timezone, translation; publish the recipe

## FE Phase 5 — Later

- [ ] English interface (`messages/en.json`, `/en/...`)
- [ ] Kids mode (simplified works), word-by-word meanings, related kurals views
- [ ] Iyal scheme switcher in the sidebar

---

## Tracking

- [ ] Move this list to GitHub Issues + milestones once contributors join (labels `be`, `fe`, `data`, `trmnl`; `brew install gh`)
