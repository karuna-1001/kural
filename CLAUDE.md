# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

The Thirukkural, a Tamil classic of 1330 couplets, as a read-only REST API (Express 5, CommonJS) and a Tamil-first website in plain HTML, CSS and JavaScript (`web/`, no framework or bundler). Source data lives in YAML; a build step compiles it into an NeDB file that the API queries. Swagger UI is served at `/api-docs`.

**Every push to `main` redeploys both live sites**, so never push there without the user's yes:

| | Host | Config | Setting on the host |
|---|---|---|---|
| API: https://kural-api-43sh.onrender.com | Render | `render.yaml` | `SITE_URL`: the website's address. Website pages then redirect there |
| Website: https://kural-psi.vercel.app | Vercel | `vercel.json` | `API_URL`: the API's address. The build fails without it |

## Roadmap

Planned work and agreed design decisions (target data layout, licensing rules, monorepo shape, Tamil-first UI) are in `TODO.md`. Read it before starting new work, follow its Decisions section, and tick items off as they land. The website's own plans (listening, songs, protecting the work) are in `docs/website-roadmap.md`.

## Commands

```bash
npm install
npm run dev        # rebuilds the DB, then runs nodemon
npm start          # builds the DB only if data/thirukkural.db is missing
npm run build:db   # rebuild the DB; needed after editing data/ if you use npm start
npm test
API_URL=http://localhost:3000 npm run build:web   # the website as plain files in dist/, as on Vercel
npx jest test/couplets.test.js -t "name"   # one file / one test
```

`npm run lint` fails because there is no ESLint config yet. `npm run format` runs Prettier with its defaults over the whole repo.

`src/server.js` exports `app` and skips `listen()` when `NODE_ENV=test`, so supertest can import it. `jest.config.js` builds the DB once and uses one worker, because every test file opens the same NeDB file. In the main checkout, `npm test` also runs the copies of the tests in `.claude/worktrees/`; `npx jest --testPathIgnorePatterns /worktrees/` leaves them out.

## Architecture

**Build time:** `scripts/build-db.js` joins these files by couplet number and writes one document per couplet to `data/thirukkural.db` (gitignored, cleared on each build):

- `data/couplets.yml`: number → the two Tamil lines, words split for easy reading. This is the text to display, and decides which couplets exist.
- `data/couplets-traditional.yml`: the same couplets with words joined by sandhi. Every couplet needs an entry here too.
- `data/couplets-text-notes.md` and `couplets-text-changes.md`: where the text comes from and every correction. Read them before changing a verse, and record the change there.
- `data/divisions.yml` (பால், 3), `sections.yml` (இயல், 9), `chapters.yml` (அதிகாரம், 133). A couplet's chapter comes from the chapter's `couplet_range`; its section and division come from the chapter's `section_number` and `division_number`.
- `data/translations/{en,hi,ta}/*.yml`: one file per work. `en` and `hi` files have `translator:` + `translations:`; `ta` files have `commentator:` + `interpretations:`.

In the output, `ta` works go into `tamil_interpretations[]` and the others into `translations.<lang>[]`. The two forms of the verse are `tamil` and `tamil_traditional`. Each entry carries `translator_id`, the `id` from its file, which must be unique and match `[a-z0-9_]+`. Queries use the embedded paths `division.number`, `section.number` and `chapter.number`.

**Runtime:** `src/server.js` sets up CORS, the rate limits, Swagger, the routers in `src/routes/` and the error handlers. Query logic lives in the routers; shared input checks live in `src/middleware/validators.js`. Only `couplets.js` and `translators.js` use the database. `chapters.js` and `src/book.js` read the YAML at startup.

**Website:** `web/app.js` draws every page in the browser. It has three modes, chosen by `?mode=`: none is the picture (`wall` in the code), `edit` the design and `read` the book. What is chosen in the design stays there. Autoplay is in `web/play.js`, its music in `web/sounds.js` and `web/sounds/`. The kurals and hierarchy come from `/kurals.json` (`src/book.js`), so reading and wallpapers work without the API; search, commentary and translations need it. The server gives every address the same HTML with its own title and preview tags (`src/routes/website.js`, `src/preview/page.js`); `scripts/build-web.js` writes the same pages as files. Interface text goes in `web/messages/ta.json` and `en.json`, never in the code. `web/sw.js` lists the files kept for offline use: add new website files there.

**Pictures drawn on the server** (link previews at `/preview/…` and `/api/wallpaper`): `src/preview/draw.js` loads `web/wallpapers.js`, `qr.js`, `commentary.js` and `png.js` by stripping `export`, and reads `web/wallpaper.css` with its own small parser. Keep those modules free of imports, and check the server's pictures after changing them or the CSS. The drawing library can crash, so `src/preview/pictures.js` runs it in a helper process, one picture at a time.

**Database access:** use `src/db.js`; never create another `Datastore` on the same file in the server. NeDB rewrites the file on load, so two of them race and crash startup. NeDB 1.x also needs `util.isDate` / `util.isRegExp`, which newer Node removed. The patches and the date `serialize`/`deserialize` functions exist in both `src/db.js` and `scripts/build-db.js`, so keep them in sync.

## Known gaps and pitfalls

- **Route order:** in `src/routes/couplets.js`, literal routes such as `/search` must stay *above* `/:number`, which would otherwise match them first and return 400.
- **Rate limits:** per hour and visitor, 1000 for `/api/` and `/preview/`, and 100 for `/api/wallpaper`. `src/middleware/visitor.js` tells visitors apart by Cloudflare's header, trusted only on Render. `healthCheckPath` in `render.yaml` is `/api/couplets`, which counts towards the limit.
- **Adding a language** means editing hard-coded lists in `scripts/build-db.js`, `src/routes/translators.js` and `src/middleware/validators.js`. Search covers both Tamil forms, chapter names, English translations and Tamil commentaries, not Hindi.
- **Data:** complete for all 1330 couplets: the Tamil text, `gupope`, `drewlazarus` and `parimelazhagar`. `pssundaram`, `chakravarti` and `varadarasan` cover only couplets 1–2, name no source or licence, and are served by the live API (see `TODO.md`).
- **Unused:** `data/couplets/*.yml` (old format; the only place with `keywords`), `src/schemas/coupletSchema.js` and its `joi`, `dotenv` and `kural-bg.png`.
- `src/swagger.json` is written by hand. Update it, and the README, whenever you add or change endpoints.
