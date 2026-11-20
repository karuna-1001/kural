# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Read-only REST API (Express 5, CommonJS) serving the Thirukkural, a Tamil classic of 1330 couplets. Source data lives in YAML; a build step compiles it into an NeDB file that the server queries. Deployed on Render (`render.yaml`) with auto-deploy on push to `main`; Swagger UI is served at `/api-docs`.

## Roadmap

Planned work and agreed design decisions (target data layout, licensing rules, monorepo shape, Tamil-first UI) are in `TODO.md`. Read it before starting new work, follow its Decisions section, and tick items off as they land.

## Commands

```bash
npm install
npm run build:db   # compile data/*.yml → data/thirukkural.db (required before the server can return data)
npm run dev        # nodemon; runs build:db first via the predev hook
npm start          # node src/server.js — does NOT rebuild the DB
```

`npm test` (jest + supertest), `npm run lint` (eslint) and `npm run format` (prettier) are defined, but there are no test files and no eslint/prettier config yet. With no eslint config, ESLint 9 errors out. `src/server.js` exports `app` and skips `listen()` when `NODE_ENV=test`, so supertest can import it directly. Run a single test with `npx jest path/to/file.test.js -t "name"`.

## Architecture

**Data pipeline (build time):** `scripts/build-db.js` loads `data/divisions.yml`, `sections.yml` and `chapters.yml` (maps keyed by number). It then reads every `data/couplets/NNNN.yml` (root key `couplet:`) and *denormalizes* each couplet: `division_number`, `section_number` and `chapter_number` are replaced by embedded `division`, `section` and `chapter` objects (with `number` plus all metadata fields). It clears the DB and inserts fresh documents each run. The output `data/thirukkural.db` is gitignored and rebuilt on Render's `buildCommand`.

**Hierarchy:** division (பால், 3) → section (இயல்) → chapter (அதிகாரம், 133, 10 couplets each) → couplet (குறள், 1330). Each YAML metadata entry carries `*_range` fields that describe this nesting.

**Serving (runtime):** `src/server.js` wires up CORS, JSON, Swagger and the router in `src/routes/couplets.js`. The router opens its own NeDB `Datastore` on the same file and holds all query logic inline (there is no controller layer; `src/controllers/` is empty). Queries must use the **embedded** paths (`chapter.number`, `section.number`, `division.number`), not the `*_number` fields, which no longer exist after the build.

**NeDB on modern Node:** NeDB 1.x relies on `util.isDate` and `util.isRegExp`, which were removed from Node. Both `build-db.js` and `routes/couplets.js` monkey-patch these and pass custom ISO-date `serialize`/`deserialize` functions. Keep both copies in sync if you touch either one.

## Known gaps and pitfalls

- **Iyal count:** the README's "133 sections" is wrong. Iyal grouping depends on the commentator (Parimelazhagar: 9). See `TODO.md`.
- **Route order bug:** `GET /:number` is registered before `/chapters`, `/sections` and `/search`. Express matches `/:number` first, and its int validation then returns 400 for those paths. New literal routes must go *above* `/:number` (and the existing three need moving).
- The `division` query param on `/search` is parsed and echoed back in `filters`, but it is never added to the query.
- `src/schemas/coupletSchema.js` (Joi) is not used anywhere. The build script does only minimal checks of the required fields. The schema expects the *enriched* shape (`division`/`section`/`chapter` objects), so it can't validate raw YAML as-is.
- `express-rate-limit` and `dotenv` are installed but not wired in, so the "100 req/hour" limit in the README is not enforced.
- `render.yaml` sets `healthCheckPath: /`, but no `/` route exists.
- Only couplets 0001–0002 exist in `data/couplets/`, and the metadata YAMLs are partial (`# ... more`). The README describes the full 1330-couplet target.
- `src/swagger.json` documents only `/api/couplets` and `/api/couplets/{number}`. Update it whenever you add or change endpoints.

## Couplet YAML shape

`number`, `division_number`, `section_number`, `chapter_number`, `tamil` (2 lines), `tamil_explanation`, `translations` (keyed by language code such as `en` or `hi`; each is a list of `{text, explanation, author, year}`), `tamil_interpretations` (`{text, author, year}`), `keywords`, and `metadata` (`last_updated`, `contributors`). New files follow the zero-padded `NNNN.yml` naming.
