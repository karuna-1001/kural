# TODO

Roadmap for the Thirukkural data + API + apps project. Tick items (`- [x]`) as they land; add new ones under the right phase.

## Decisions

- **Source vs output:** data lives in separate human-edited YAML files (one per work); a build step validates and compiles it into JSON outputs shaped per consumer (per-kural merged, per-language slices, per-work bundles, TRMNL payloads). `dist/` is generated, never hand-edited.
- **One file per work, not per language:** e.g. `translations/en/pope-1886.yml`. Every work is registered once in `works.yml` with author, year, edition, source, license, type, coverage, `primary` flag.
- **Licensing:** only public-domain or openly licensed works. Do not import Mu. Varadarasan, Solomon Pappaiya, Kalaignar, P.S. Sundaram, etc. without permission. Do not scrape sites with no stated license (e.g. thirukkural.com, thirukural.ai).
- **Media** (audio/image/video) is stored outside git (R2/S3 or external hosts); git holds metadata manifests only.
- **Hierarchy:** 3 paal, 133 adhikaram are fixed. Iyal grouping varies by commentator — model it as switchable scheme data (`structure/iyal-<scheme>.yml`), default Parimelazhagar (9 iyals: 4 / 3 / 2).
- **Repo shape:** monorepo — `data/`, `packages/{schema,build,sdk}`, `apps/{api,web,trmnl}`.
- **Web UI:** three-pane, Gmail-like (left: paal radios → iyal list → adhikaram list; middle: the 10 kurals; right: detail pane). Interface language is **Tamil first**; all UI strings in `messages/ta.json`, English later.
- **API filtering:** small defaults + `available` index; callers pick with `lang=`, `works=`, `include=`, `fields=`.
- **TRMNL:** one kural per screen, changes at most every 6 hours (`per_day` = 1 | 2 | 4), chosen deterministically: `slot = floor(local_hours / (24/per_day))`, `kural = (slot * 7919) mod 1330 + 1`.

## Phase 0 — Fix current repo

- [ ] Move `/search`, `/chapters`, `/sections` above `/:number` in `src/routes/couplets.js` (currently all return 400)
- [ ] Escape user input before `new RegExp(...)` in `/search` (crash + ReDoS)
- [ ] Apply the `division` filter in `/search` (parsed but ignored)
- [ ] Validate `page` (≥1) and `limit` (1–100)
- [ ] Add a `/` route so Render's `healthCheckPath: /` passes
- [ ] Fix hierarchy data: `sections.yml` / `divisions.yml` ranges and README "133 sections" (see iyal decision above)
- [ ] Clean README: single license (ISC vs MIT), drop stale `/api/kural/*` endpoints, fix escaped backticks and placeholder clone URL

## Phase 1 — Schema and data layout

- [ ] Draft new layout: `works.yml`, `text/kural.yml`, `structure/` (paal, iyal schemes, adhikaram with `names: {ta, en}`), `translations/{lang}/{work}.yml`, `commentaries/{lang}/{work}.yml`, `transliterations/`, `media/*.yml`
- [ ] Add `schemaVersion` and `coverage` to every file
- [ ] Write JSON Schemas for each file type (validate YAML in CI)
- [ ] Migrate the 2 existing couplets into the new layout as fixtures

## Phase 2 — Data collection

- [ ] Import 1330 Tamil kurals + transliteration from tk120404/thirukkural (Apache-2.0); credit in `works.yml`
- [ ] Spot-check text against a Project Madurai / Tamil Digital Library edition; record the edition
- [ ] Add G.U. Pope (1886) English translation (public domain)
- [ ] Add Parimelazhagar commentary (public domain)
- [ ] Survey public-domain translations in other languages (Wikipedia "Tirukkural translations" list; author life + 60 years in India)

## Phase 3 — Build pipeline

- [ ] Rewrite `scripts/build-db.js` as `packages/build`: validate → join by kural number → emit `dist/`
  - `dist/catalog.json` (structure, languages, works — feeds UI dropdowns)
  - `dist/kural/NNNN/{core,index,<lang>,<lang>-commentary,media}.json`
  - `dist/works/{lang}/{work}.json`
  - `dist/trmnl/…`
- [ ] CI: schema validation, numbers 1–1330, `license` + `source` required, coverage report
- [ ] ESLint + Prettier config; Jest tests for build output and API

## Phase 4 — TRMNL recipe

- [ ] `/api/trmnl?per_day=1|2|4&tz=…&lang=…` with `next_change_at`; `Cache-Control` until then
- [ ] Host on a Cloudflare Worker (or always-on Render instance — free tier sleeps)
- [ ] Liquid templates for full / half / quadrant layouts; load Noto Sans Tamil; verify on a real e-ink render
- [ ] Publish recipe with fields: per day, timezone, translation

## Phase 5 — Monorepo, API, web UI

- [ ] Restructure into pnpm workspaces (+ optional Turborepo); retire Express + NeDB once `apps/api` is live
- [ ] `apps/api` Worker: compose responses from `dist/` slices; normalize query for CDN cache
- [ ] `apps/web` (Astro or Next.js, static generation): three-pane UI, Tamil interface, URL holds filter state (`/ta/kural/1?lang=en&works=pope-1886`)
- [ ] `packages/sdk`: typed client shared by web and other apps

## Phase 6 — Media and growth

- [ ] Set up R2/S3 for media; add Tamil recitation audio (own or clearly licensed)
- [ ] Contributor guide: adding a language / work, license rules; CODEOWNERS per language folder
- [ ] Consider collaborating with nramc/thirukkural-api instead of duplicating effort
- [ ] Later: simplified/kids works, word-by-word meanings, related kurals, search, English interface
- [ ] Move this list to GitHub Issues + milestones once contributors join (`brew install gh`)
