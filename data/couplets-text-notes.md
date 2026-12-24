# Notes on the Tamil text

There are two versions of every couplet:

- `couplets.yml`: words split for easy reading. This is the text to display.
- `couplets-traditional.yml`: words joined by sandhi and divided at the metrical feet, for
  reference. See [Traditional text](#traditional-text) below.

Every changed line, before and after, is listed by type in
[couplets-text-changes.md](couplets-text-changes.md).

## Easy-reading text

The text comes from [tk120404/thirukkural](https://github.com/tk120404/thirukkural)
(Apache-2.0, commit `cf3ff6c5a73c23b4092913156830457caab65fd4`), `Line1` and `Line2` only.
All 1330 couplets were compared by script with these texts on 2026-12-24:

- **PM**: [Project Madurai etext 0001](https://www.projectmadurai.org/pm_etexts/utf8/pmuni0001.html).
  It lacks 72, 753 and 1293.
- **WS**: Tamil Wikisource, [திருக்குறள், மூலம்](https://ta.wikisource.org/wiki/திருக்குறள்,_மூலம்), the typed text. It is based on a printed book,
  [திருக்குறள் (மூலம்), ed. R. Srinivasan, Chennai, 1997](https://commons.wikimedia.org/wiki/File:திருக்குறள்,_மூலம்.pdf), but does not always match it.
- **1997**: the page scans of that book (CC0). Only chapters 9, 21, 25, 39, 44, 45, 78, 92, 112, 120 and 122 were read.
- **P**: Tamil Wikisource, [திருக்குறள் பரிமேலழகர் உரை](https://ta.wikisource.org/wiki/திருக்குறள்_பரிமேலழகர்_உரை), the verses as printed with Parimelazhagar's commentary.
- [nramc/thirukkural-api](https://github.com/nramc/thirukkural-api) (MIT, commit `e6feae835a085cf5adf7ae756686d47b6b018a76`), `kurals.ta.json`.

tk120404, nramc and PM share many typing errors, so they go back to one transcription and
do not confirm each other. WS also repeats some of those errors. P is the most independent.
Only the verses were used, not the commentary. Differences that are only sandhi or word
joining (for example அனைத்தறன் / அனைத்துஅறன்) are not listed.

### Kept: wording that differs in other editions

It was decided to stay with tk120404, so `couplets.yml` keeps its reading here. The 1997 book
agrees with the other reading in 244, 387, 447, 917 and 1115.

#### Source reading looks doubtful

| Kural | Our text (tk120404) | Other reading | Found in |
|---|---|---|---|
| 377 | தொகுத்தார்க்கு | தொகுத்தார்க்கும் | P |
| 447 | யாள்வரை | யாள்வாரை | P |
| 477 | அறவறிந்து | அளவறிந்து | P |
| 502 | சுட்டே | கட்டே | P |
| 617 | தாளுளான் | தாளுளாள் | P |
| 689 | வாய்சேரா | வாய்சோரா | P |
| 701 | நோக்கக் | நோக்கிக் | PM, WS, P |
| 738 | நாட்டிவ் வைந்து | நாட்டிற்கிவ் வைந்து | P |
| 943 | அறவறிந்து | அளவறிந்து | P |
| 1115 | நுகப்பிற்கு | நுசுப்பிற்கு | P |
| 1126 | பருகுவரா | பருவரார் | P |
| 1202 | ஏல் | இல் | WS, P |
| 1249 | லவரால் | லவராக | P |

#### Other variants

| Kural | Our text (tk120404) | Other reading | Found in |
|---|---|---|---|
| 67 | மகற்காற்றும் | மகற்காற்று | PM, WS; P (its word-split text has ஆற்றும்) |
| 214 | தறவோன் | தறிவான் | WS, P |
| 244 | அருளாள்வார்க்கு | அருளாள்வாற்கு | P |
| 262 | ஆகும் அதனை | ஆகும் அவமதனை | P |
| 382 | வேந்தர்க் | வேந்தற் | P |
| 383 | பவர்க்கு | பவற்கு | P |
| 387 | வல்லார்க்குத் | வல்லாற்குத் | P |
| 470 | தம்மோடு | தம்மொடு | P |
| 598 | வள்ளியம் | வள்ளியர் | P |
| 662 | ஆறென்பர் | ஆறென்ப | P |
| 666 | எய்துவர் | எய்துப | P |
| 720 | தங்கணத்தார் | தங்கணத்தர் | P |
| 764 | அழிவின்றி | அழிவின்று | P |
| 882 | வாள்போல | வாள்போல் | P |
| 917 | தோய்வார் | தோய்வர் | P |
| 983 | ஐந்துசால் ஊன்றிய | ஐந்துசால் பூன்றிய (சால்பு ஊன்றிய) | P |
| 1008 | படாதவன் | படாஅதவன் | P |
| 1011 | நாணுந் | நாணுத் | P |
| 1038 | நன்றால் | நன்றாம் | P |
| 1106 | அமிழ்தின் | அமுதின் | P |
| 1114 | கண்ணொவ்வேம் | கண்ணொவ்வோம் | P |
| 1134 | உய்க்கும் | உய்க்குமே | P |

### Typing errors corrected (58)

The source form is damaged or not a word, and PM, WS, P or the 1997 book prints the corrected word.

| Kural | Source | Corrected |
|---|---|---|
| 51 | மனைக்தக்க | மனைத்தக்க |
| 86 | நல்வருந்து | நல்விருந்து |
| 90 | குநழ்யும் | குழையும் |
| 98 | சிறுமையுவு | சிறுமையுள் |
| 114 | காணப்ப | காணப் |
| 154 | பொற்யுடைமை | பொறையுடைமை |
| 165 | வழுக்காயும் | வழுக்கியும் |
| 183 | அறங்கூற்றும் | அறங்கூறும் |
| 183 | ஆக்கத் | ஆக்கந் |
| 204 | அறஞ்சூழம் | அறஞ்சூழும் |
| 208 | அஇஉறைந் | அடிஉறைந் |
| 242 | நல்லாற்றாள் | நல்லாற்றால் |
| 253 | நன்னூக்காது | நன்றூக்காது |
| 269 | டவர்க்குல் | டவர்க்கு |
| 277 | முக்கிற் | மூக்கிற் |
| 287 | புரிந்தார்கண்ட | புரிந்தார்கண் |
| 290 | உயிர்நிலை கள்வார்க்குத் | உயிர்நிலை கள்ளார்க்குத் |
| 290 | ளுளகு | ளுலகு |
| 298 | புறள்தூய்மை | புறந்தூய்மை |
| 318 | தன்னுயிர்ககு ஏன்னாமை | தன்னுயிர்க்கு இன்னாமை |
| 360 | இவ்மூன்றன் | இவைமூன்றன் |
| 383 | நிலனான் | நிலனாள் |
| 412 | செவுக்குண | செவிக்குண |
| 434 | த்ரூஉம் | தரூஉம் |
| 445 | சூழ்வாரைக் | சூழ்வாரைச் |
| 449 | முதலிலார்க | முதலிலார்க்கு |
| 469 | தவுறுண்டு | தவறுண்டு |
| 483 | அற[U+0BA7]ந்து | அறிந்து |
| 529 | தமராகிக் | தமராகித் |
| 589 | ஒற்றெற் | ஒற்றொற் |
| 599 | [U+0BA6]வ்ருஉம் | வெரூஉம் |
| 639 | பக்கததுள் | பக்கத்துள் |
| 650 | இணருழ்த்தும் | இணரூழ்த்தும் |
| 651 | த்ருஉம் | தரூஉம் |
| 653 | ஒஓதல் | ஓஒதல் |
| 711 | அவையறிநது | அவையறிந்து |
| 719 | நன்குசலச் | நன்குசெலச் |
| 775 | கொண டெறிய | கொண் டெறிய |
| 784 | மேற்செனறு | மேற்சென்று |
| 795 | வல்லார்நடபு | வல்லார்நட்பு |
| 812 | அறினொருஉம் | அறினொரூஉம் |
| 851 | பார[U+0BA7]க்கும் | பாரிக்கும் |
| 855 | மிக்லூக்கும் | மிகலூக்கும் |
| 858 | மிக்லூக்கின் | மிகலூக்கின் |
| 913 | ஏத[U+0BA7]ல் | ஏதில் |
| 934 | சீரழக்கும் | சீரழிக்கும் |
| 957 | மத[U+0BA7]க்கண் | மதிக்கண் |
| 1117 | அவிர்மதிக்குப் க்குப் | அவிர்மதிக்குப் |
| 1118 | மத[U+0BA7] | மதி |
| 1143 | கெளவை | கௌவை |
| 1147 | கெளவை | கௌவை |
| 1148 | கெளவையால் | கௌவையால் |
| 1150 | கெளவை | கௌவை |
| 1192 | அள[U+0BA7] க்கும் | அளிக்கும் |
| 1202 | எனைத்தொனறு | எனைத்தொன்று |
| 1217 | கனவனால் | கனவினால் |
| 1267 | விரன் | வரின் |
| 1321 | அவர்அள[U+0BA7]க்கு | அவர்அளிக்கு |

### Word spacing and joining corrected (24)

These restore the traditional split of four words and three words. The letters are unchanged.

| Kural | Source | Corrected |
|---|---|---|
| 42 | துவ்வாதவர்க்கும் | துவ்வா தவர்க்கும் |
| 60 | மற்று அதன் | மற்றுஅதன் |
| 70 | கொல் எனும் | கொல்எனும் |
| 74 | நண்பு என்னும் | நண்பென்னும் |
| 82 | வேண் டற்பாற் | வேண்டற்பாற் |
| 143 | புரிந்து ஒழுகு | புரிந்துஒழுகு |
| 211 | என் ஆற்றுங் | என்ஆற்றுங் |
| 347 | தவர் க்கு | தவர்க்கு |
| 408 | பட் ட | பட்ட |
| 530 | இழைத் திருந்து | இழைத்திருந்து |
| 532 | நிரப்புக் கொன் | நிரப்புக்கொன் |
| 542 | கோல் நோக்கி | கோல்நோக்கி |
| 689 | வன்கணவன் | வன்க ணவன் |
| 908 | பெட் டாங்கு | பெட்டாங்கு |
| 950 | அப்பால் நாற் | அப்பால்நாற் |
| 956 | வாழ்தும் என் | வாழ்தும்என் |
| 976 | பேணிக் கொள் | பேணிக்கொள் |
| 976 | வேம் என்னும் | வேம்என்னும் |
| 988 | திண்மை உண் | திண்மைஉண் |
| 1081 | மாலும் என் | மாலும்என் |
| 1129 | என்னும் இவ் | என்னும்இவ் |
| 1130 | என்னும் இவ் | என்னும்இவ் |
| 1284 | சென்றது என் | சென்றதுஎன் |
| 1307 | தன்று கொல் | தன்றுகொல் |

## Traditional text

The verses are the joined forms printed in P above (Tamil Wikisource, CC BY-SA 4.0). Wikisource
does not name the printed book they were typed from. The text is kept as P prints it, including
places where P leaves words apart or spaces them unlike the rest. A line was changed only where
the corrected wording or spacing is printed in one of these:

- P's own word-split form of the verse, or its commentary
- PM or WS
- the 1935 edition by V. O. Chidambaram Pillai (Tamil Wikisource, page scans
  `1935 AD-திருக்குறள்-அறப்பால்-வ. உ. சிதம்பரம் பிள்ளை.pdf`), which covers kurals 1–380

[couplets-text-changes.md](couplets-text-changes.md) lists each change with its source. Do not
adjust spacing or joining to fit the metre or sandhi rules.

The two versions keep the readings of their own sources, so they differ in wording in most of
the couplets listed as kept above, and in 27, 460 and 649.
