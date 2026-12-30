# Thirukkural API

A modern, open-source API for the ancient Tamil literature Thirukkural (திருக்குறள்), consisting of 1330 couplets.

📖 **Website**: https://kural-psi.vercel.app
🌐 **Live API**: https://kural-api-43sh.onrender.com
📚 **Documentation**: https://kural-api-43sh.onrender.com/api-docs

## Project Structure

```
data/
  ├── divisions.yml      # The three main divisions (பால் - paal)
  ├── sections.yml       # Sections within divisions (இயல் - iyal)
  ├── chapters.yml       # Chapters within sections (அதிகாரம் - adhikaram)
  ├── couplets.yml       # All 1330 couplets (குறள் - kural), words split for easy reading
  ├── couplets-traditional.yml   # The same couplets in their traditional joined form
  ├── couplets-text-notes.md     # Where the text comes from, and what was corrected
  └── translations/      # One file per translation or commentary
      ├── en/            # English
      ├── hi/            # Hindi
      └── ta/            # Tamil commentaries
scripts/                 # Build the database and the website
src/                     # The API, and the pictures drawn on the server
web/                     # The website
test/                    # Tests
```

## Hierarchical Organization

1. **Division** (பால் / Paal)
   - Primary classification of the work
   - Three divisions:
     1. Virtue (அறத்துப்பால் / Araththuppaal)
     2. Wealth (பொருட்பால் / Porutpaal)
     3. Love (இன்பத்துப்பால் / Inbaththuppaal)

2. **Section** (இயல் / Iyal)
   - Groups of related chapters
   - Total of 9 sections
   - Example: Introduction (பாயிரவியல் / Paayiraviyal)

3. **Chapter** (அதிகாரம் / Adhikaram)
   - Groups of 10 couplets each
   - Total of 133 chapters
   - Example: Praise of God (கடவுள் வாழ்த்து / Kadavul Vaazhthu)

4. **Couplet** (குறள் / Kural)
   - Individual verses in Tamil
   - Two lines per couplet
   - Total of 1330 couplets
   - Rich metadata including:
     - Tamil text, in easy-reading and traditional forms
     - Translations
     - Tamil commentaries

## Features

- **Comprehensive Data Structure**
  - Complete hierarchical organization
  - Tamil text in two forms
  - Multiple translations and interpretations
  - Rich metadata and cross-references

- **Modern API Features**
  - RESTful endpoints with JSON responses
  - Pagination for large result sets
  - Advanced search capabilities
  - Filtering by division, section, and chapter
  - Comprehensive OpenAPI/Swagger documentation
  - CORS enabled for cross-origin requests
  - Input validation and error handling

- **Community Focus**
  - Multiple translations support
  - Traditional interpretations included
  - Contributor attribution
  - Open for community contributions

## Public API Usage

The API is freely available at `https://kural-api-43sh.onrender.com`. No authentication required.

Example:
```bash
# Get a specific couplet
curl https://kural-api-43sh.onrender.com/api/couplets/1

# Search couplets
curl https://kural-api-43sh.onrender.com/api/couplets/search?q=friendship

# Get couplets by division (பால்)
curl https://kural-api-43sh.onrender.com/api/couplets/search?division=1

# Get couplets by section (இயல்)
curl https://kural-api-43sh.onrender.com/api/couplets/search?section=1

# Get couplets by chapter (அதிகாரம்)
curl https://kural-api-43sh.onrender.com/api/couplets/search?chapter=1
```

Rate Limit: 1000 requests per hour per IP address.

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm

### Installation

1. Clone the repository:
```bash
git clone https://github.com/karuna-1001/kural.git
cd kural
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The server will start on http://localhost:3000

### API Documentation

Visit http://localhost:3000/api-docs to view the Swagger documentation.

## Website

The same server also serves a website at `/` for reading and searching the kurals. It is plain
HTML, CSS and JavaScript in `web/`. The kurals and the names of their chapters, iyals and paals come
in one file, `/kurals.json` (`src/book.js`), so reading and wallpapers need no API. Search, commentary
and translations use the API below, and are offered once it answers. The interface is in Tamil, with a switch to
English at the top; its text is in `web/messages/`. The kurals stay in Tamil in both.

| Address | Page |
|---|---|
| `/` | Kural of the day, with the rest of its chapter |
| `/kural/{number}` | One kural, with the rest of its chapter |
| `/adhikaram/{number}` | The ten kurals of a chapter |
| `/search?q=` | Search results |
| `/wallpaper/{number}` | One kural filling the screen. `/wallpaper` picks one at random |
| `/wallpaper/adhikaram/{number}` | The ten kurals of a chapter filling the screen |

The header has a theme for the website: as the device is, light, dark, palm leaf or midnight.

The wallpaper art is drawn in `web/wallpapers.js`; its colour sets and places are in
`web/wallpaper.css`. The style guide, at `/style-guide.html`, shows every design element by category, each with a number to
name it by. It is drawn from the same code, so it is always up to date; a new drawing needs a line in `web/style-guide.js`.
A wallpaper has one of two arrangements: open, with the words over the whole ground; or a scene, with a large pale figure behind
the words, one of five plain or gradient grounds, and a chained border, corners or a divider. In both the kural and its
explanation are in the middle, between the names at the top and the code. `placedArt` and `spaced` in `web/wallpapers.js` lay out a scene for the website and the server alike. Ten
kurals on a page are always open. On e-ink, in 4 or 16 shades, nothing is behind the words, but borders, corners and the band stay. The line drawings in `web/art` were made from pictures free to use with
`scripts/trace-art.js`, which needs the VectorCraft app and ImageMagick. They have one shape and no
colour, which the wallpaper gives them; a page loads only the few it shows. Each kural's number picks its mix of art, colours and arrangement, so a
kural looks the same to everyone. The pulli kolam is worked out from that number too, so each kural has its own. The buttons on the wallpaper are in a bar over it: the kural before and after
at the left, and at the right a random kural, sharing, filling the window and the settings. Where it fills the window, two
more use the whole screen and hide the bar. At the top of the settings four named buttons show the whole chapter, the
meaning and the QR code or not, and give a new look: another background, colours, lettering layout and typeface. Below them
are lists to choose the words to set large, the background, arrangement, colours, typeface, text shadow, lettering
layout and e-ink greys. Parimelazhagar's commentary is under the kural until another choice is made. It quotes the kural before
each meaning, and `web/commentary.js` leaves those quotes out; the API still gives his whole text.
The 1886 English translations can be there too, or G.U. Pope's English verse in large letters with the Tamil kural under it.

Every wallpaper has a QR code that opens its kural or chapter on the website: at the bottom left, or in the
top right corner where there are ten kurals. Beside a kural's code the kural is
small in its traditional spelling with a line that says so, or whole when only some of its words are on the wallpaper. The code holds only the
address, with `?qr` at its end: who scans it first sees only the filled wallpaper, and the arrow in its corner brings
the buttons. `web/qr.js` makes it without a library. With `?words=1-2` after a kural's address only its
first two words are large, and the whole kural is small at the bottom; `t` before the numbers counts
in the traditional spelling and `e` in Pope's English. With `?words=1-2&whole=1`, a checkbox in the settings, the whole kural
keeps its place and those words are bigger than the others. Both can have the explanations. The whole of Pope's verse stands
under its chosen words, as only Tamil is beside the code.

When a link is shared, WhatsApp and others show the kural's wallpaper with its title. The server
draws that picture at `/preview/kural/{number}.png` and `/preview/adhikaram/{number}.png`
(`src/preview/draw.js`), from the same art and colours, with `@resvg/resvg-js`. That runs in a process of its
own, because it can crash. Its font, Anek Tamil,
is under the SIL Open Font License (`src/preview/OFL.txt`). The website's other typefaces are under the same licence and are
loaded from Google Fonts, or from Fontsource by `web/fonts.css`, only when they are on the screen.

The share button opens a strip of sizes under the wallpaper. Pick one, or drag the corner of the preview to set the picture's
width and height.

The share button saves or shares what is on screen at a chosen size: one kural, a chapter's ten
kurals on one page, or the ten on separate pages. Files are PNG, PDF or PowerPoint, and
`web/export.js` makes them in the browser, without a library.

The kural of the day follows the reader's own date and is the same for everyone on that date. The
site can be added to a phone's home screen (`web/manifest.webmanifest`), and `web/sw.js` keeps the
pages, fonts, all kurals and the commentary already read for use without internet.
Both need HTTPS, except on localhost.

### The website and the API at two addresses

One repository, two deployments. The website is then plain files on a host that never sleeps, and it
wakes the API as soon as someone opens it.

| | API | Website |
|---|---|---|
| Host | Render, from `render.yaml` | Vercel, from `vercel.json`, or any host of plain files |
| Build | `npm install && npm run build:db` | `npm run build:web`, which writes `dist/` |
| Settings | `SITE_URL`: the website's address, once it has one | `API_URL`: the API's address, such as `https://your-api.onrender.com` |

With `SITE_URL` the API sends anyone who opens one of the website's pages there. Without it, it serves
the website itself, as on your own computer. On a website host other than Vercel, set `SITE_URL` too:
shared links name the website's own address.

## API Endpoints

### 1. Get All Couplets
```http
GET /api/couplets?page=1&limit=10
```
Returns a paginated list of couplets with their translations and metadata.

### 2. Get Single Couplet
```http
GET /api/couplets/{number}
```
Returns detailed information about a specific couplet (1-1330).

### 3. Search Couplets
```http
GET /api/couplets/search
```
Search couplets with multiple filter options:
- `q`: Search term in the text, chapter names or translations
- `in`: `verse` searches only the kurals and chapter names; `all` (default) also searches translations and commentaries
- `division`: Filter by division number (1-3)
- `section`: Filter by section number (1-9)
- `chapter`: Filter by chapter number (1-133)
- `page`: Page number for pagination
- `limit`: Results per page (max 100)

This and the two endpoints above also take `translators`: only these translations and commentaries, by id, such as `gupope,parimelazhagar`.

### 4. Get All Chapters
```http
GET /api/chapters
```
Returns the 3 divisions with their sections and 133 chapters nested inside.

### 5. Get a Wallpaper
```http
GET /api/wallpaper?kural=today&size=phone&colour=indigo
```
Returns a PNG picture of a kural with its number, chapter, iyal, paal and one explanation.

| Parameter | Values |
|---|---|
| `kural` | `today` (default; the date is India's), `random`, or a number from 1 to 1330 |
| `size` | `computer` (default), `laptop`, `ultrawide`, `large`, `phone`, `tablet`, `kindle`, `story`, `square`, `tall`, `wide` |
| `width`, `height` | A size of your own, instead of `size`: 200 to 3840 pixels a side |
| `colour` | `sandal`, `turmeric`, `leaf`, `indigo`, `dusk`, `palm`, `kumkum`, `night`, `lotus`, `sea`, `terracotta`, `violet`, `pearl`, `peacock`, `emerald`, `granite`, or `grey` for e-ink: black on white in 16 greys, with nothing behind the words |
| `background` | Any art of the website, such as `lotus` or `gopuram`. The full list is in `/api-docs` |
| `place` | `open` or `scene`: where the art is. Not every background has both. In grey pictures this and `layout` change nothing, and `background` only changes the border |
| `words` | Only these words large, such as `2` or `1-2`, with the whole kural small at the bottom. There is an explanation only if `explanation` is given |
| `whole` | `1`, together with `words`: the whole kural in its place, with those words bigger than the others |
| `explanation` | `parimelazhagar` (default, Tamil), `drewlazarus` (English meaning), `gupope` (English verse) or `none` |
| `small` | `none` leaves out the kural in its traditional spelling, small beside the QR code |
| `download` | `1` to save the file instead of showing it |

Without `colour` or `background`, the kural has the same look as on the website. Pictures have at most 256
colours, which keeps most of them under 200 KB. Each is drawn once and kept in memory while there is room; browsers may
keep it too, except a random one. Each visitor can ask for 100 an hour. When too many are being drawn, the answer is 503.

### 6. Get All Translators
```http
GET /api/translators?lang=en
```
Returns the translators and commentators by language, each with the `id` that `translators` takes. `lang` is `en`, `hi` or `ta`; without it, all are returned.

| `id` | Work | Couplets |
|---|---|---|
| `parimelazhagar` | Parimelazhagar's commentary (Tamil) | 1–1330 |
| `gupope` | G.U. Pope's verse, 1886 (English) | 1–1330 |
| `drewlazarus` | W.H. Drew and John Lazarus's prose, 1886 (English) | 1–1330 |
| `pssundaram`, `chakravarti`, `varadarasan` | Samples (English, Hindi, Tamil) | 1–2 |

## Data Structure

### Couplet Object
```json
{
  "number": 1,
  "tamil": [
    "அகர முதல எழுத்தெல்லாம் ஆதி",
    "பகவன் முதற்றே உலகு"
  ],
  "tamil_traditional": [
    "அகர முதல வெழுத்தெல்லா மாதி",
    "பகவன் முதற்றே யுலகு"
  ],
  "division": {
    "number": 1,
    "name": "அறத்துப்பால்",
    "translation": "Book of Virtue",
    "transliteration": "Araththuppaal"
  },
  "section": { "number": 1, "name": "பாயிரவியல்", "translation": "Introduction", "transliteration": "Paayiraviyal" },
  "chapter": { "number": 1, "name": "கடவுள் வாழ்த்து", "translation": "The Praise of God", "transliteration": "Kadavul Vaazhthu" },
  "translations": {
    "en": [
      {
        "translator_id": "gupope",
        "text": "string",
        "explanation": "string",
        "author": "string",
        "year": 0
      }
    ]
  },
  "tamil_interpretations": [
    {
      "translator_id": "parimelazhagar",
      "text": "string",
      "author": "string",
      "year": 0
    }
  ]
}
```
`division`, `section` and `chapter` also have a `description` and the ranges they cover. `explanation` can be empty.

## Development

### Running Tests
```bash
npm test
```

### Building Database
```bash
npm run build:db
```

### Code Style
```bash
npm run format
```
`npm run lint` does not work yet, as there is no ESLint configuration.

## Contributing

1. Fork the repository
2. Create your feature branch
3. Add couplet data or code improvements
4. Run the tests
5. Submit a pull request

## License

The code is licensed under the ISC License. The texts have their own sources and licences, named in
`data/couplets-text-notes.md` and at the top of the files in `data/translations/`. The three sample files name none yet.

## Acknowledgments

- Traditional commentators (உரையாசிரியர்கள்)
- Modern translators and scholars
- Open source community