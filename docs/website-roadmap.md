# Website roadmap: three modes, autoplay, listening

Ideas agreed for the website's interface. The rest of the roadmap is in [TODO.md](../TODO.md). Tick items as they land.

## Decisions

- One website with three modes, chosen with a switch that is always in the same place. The kural and the chosen words stay when the mode changes. What is chosen in Design stays in Design, for that kural alone, until the browser is closed; the Picture always has its own look.
  - **சித்திரம் (Picture; Wall in the code)**, the usual one: see a kural, save it, share it.
  - **வடிவமைப்பு (Design; edit in the code)**: change the wallpaper.
  - **நூல் (Book)**: read, and later listen.
- `/` is always the Wall with today's kural. The mode is a parameter (`/kural/391?mode=edit`, `?mode=read`), so old links, QR codes and link pictures stay as they are and the static host needs no new pages.
- Autoplay belongs to the Wall and is not a mode of its own. Listening and songs begin in the Book; they become a fourth mode, கேள் (Listen), only if they grow large.
- Sounds are called calm, not therapeutic: the site makes no claim about health.
- Recordings and songs only if they are our own or clearly licensed, and stored outside git.

## 1. Three modes

- [x] Shared parts: mode switch, header, themes, and a state that outlives a page
- [x] Wall
- [x] Workshop, with room for the well-known phrases
- [x] Book, opening with the kural of the day, with the 133 adhikarams and the search
- [x] Check on phone, tablet and computer, in both languages and all themes, with the keyboard, on e-ink, offline and with old links

## 2. Autoplay on the Wall

- [x] Play, pause, previous, next and stop. The buttons fade while it plays
- [x] Order: one after another, random, or the ten of this adhikaram
- [x] How long each kural stays: 15 seconds, 30 seconds or 1 minute
- [x] Gentle movement: the first line, then the second, then the explanation; the picture drifts slowly. Never letter by letter, as that breaks how Tamil letters join. None on e-ink, or where the device asks for less movement
- [x] Calm music and sounds: two veena loops of under a minute (Kiravani, Reethigowlai), rain, stream or none, with their own volume. The veena is cut from recordings by L. Ramakrishnan that are free for any use (CC0); the two loops are small enough to be kept in git (`web/sounds/`). Rain and stream are made in the browser
- [x] Stop after 15 minutes, 30 minutes, 1 hour or never, with the sound fading out
- [x] Keep the screen on while it plays, where the browser allows it
- [x] The choices are remembered

## 3. Well-known phrases

- [ ] Ready-made word choices from popular kurals, which people can change (waits for the list)

## 4. Listening

- [ ] Recordings of the kurals, with reader, source and licence
- [ ] Play one kural or a whole adhikaram in the Book, with the kural being heard marked
- [ ] The player stays when the mode changes
- [ ] In autoplay, each kural stays until it has been read out, and the calm sound gets quieter under the voice

## 5. Songs and music

- [ ] Songs for a kural or an adhikaram, with singer, source and licence

## 6. Protecting the work

Code that runs in a browser can always be read, so this is about making copying not allowed, less useful and easy to notice, not impossible.

- [ ] Decide whether the GitHub repository stays public
- [ ] Decide on a licence for the code and the drawings. The README and `package.json` say ISC, which lets anyone copy, change and sell them. A new licence covers only what comes after it
- [ ] Keep the licences of others as they are: the kurals are in the public domain, and the texts and typefaces have their own terms
- [ ] A copyright line in the footer and in the files
- [ ] Make the published files small (minified). It makes them harder to read, but it is not protection
- [ ] Keep new, valuable things on the server where that makes sense, such as recordings and well-known phrases, knowing that this costs some offline use
- [ ] Own domain name, and perhaps a trademark for the name and logo

Against AI tools that read the site and rebuild it:

- [ ] Leave `style-guide.html` and its files out of the published site: it explains every drawing and rule of the design
- [ ] Take the comments out of the published files, along with making them small
- [ ] A `robots.txt` that asks AI crawlers to stay away but lets search engines in. Only polite ones obey
- [ ] The host's own blocking of AI bots, if the plan has it. Check that search engines and the link pictures of WhatsApp still work
- [ ] What a copy cannot take: own recordings, the list of phrases, the domain name, regular new work and the people who use it
