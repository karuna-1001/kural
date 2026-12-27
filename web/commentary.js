// Parimelazhagar's commentary reads "words of the kural = their meaning; words = meaning". The kural
// stands above it already, so only the meanings are shown. The file and the API keep his whole text

// Where the source left out the mark before some of the kural's words, or doubled it
const unmarked = ['ஒருபால் கோடாமை சான்றோர்க்கு அணி', 'தாம் தம்தகுதியான் வென்று விடல்', 'கிழைமையை யாதும் கீழ்ந்திடா நட்பு', 'குன்றின் அனையாரும்'];

// Where the kural's words begin, in the text between two signs "=": after the last meaning's end
function quoteIn(part, isFirst) {
  const known = unmarked.find(words => part.endsWith(words));
  if (known) return part.length - known.length;
  const ends = isFirst ? [/;\s+/g] : [/[;?:!.]\s+|;(?=\S)/g, /,\s+/g];
  const end = ends.map(sign => [...part.matchAll(sign)].at(-1)).find(Boolean);
  return end ? end.index + end[0].length : 0;
}

// A pulli that does not follow a consonant is a typing error of the source, which shows as a dotted circle
const withoutStrays = (text) => text.normalize('NFC').replace(/([அ-ஔா-ௌ])்/g, '$1').replace(/்(?=[ா-ௌ])/g, '');

export function meaningOf(text) {
  const parts = text.normalize('NFC').split(/\s*=\s*/);
  return withoutStrays(parts.map((part, i) => {
    if (i === parts.length - 1) return part;
    const from = quoteIn(part, !i);
    const [remark] = part.slice(from).match(/^\([^()]*\s[^()]*\)\s*/) || ['']; // his own, before the words
    return part.slice(0, from) + remark;
  }).join('')).replace(/;(?=\S)/g, '; ').trim();
}
