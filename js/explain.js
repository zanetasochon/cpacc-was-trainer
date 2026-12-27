/**
 * Splits an explanation into parts, so that each part about an answer can be shown
 * with the text of that answer, not only its letter.
 *
 * The bank writes "A is wrong: …. C describes …" (EN) and "A – źle: …. C to …" (PL).
 * "A" is also an English article ("A screen reader …"), so in English it only counts
 * as a letter before a word from VERBS.
 */
const VERBS = new Set(
  `is was are would could may might can cannot does has had also only alone mainly partly wrongly incorrectly actually simply merely
  adds affects analyses analyzes applies asks assumes attributes belongs blames breaks bundles carries comes changes claims combines compares concerns confuses
  contradicts copies corresponds counts covers creates defines depends describes deals does drops exaggerates excludes fails fits gets
  focuses forces forgets gives goes helps hides identifies ignores imposes improves includes inspects invents inverts involves keeps lacks leaves limits lists
  makes matches means measures merges mentions misreads misses misstates misuses mistakes mixes moves names needs offers omits overstates paraphrases passes picks places
  protects provides publishes puts quotes reduces refers reflects relates relies removes repeats replaces requires responds restates restricts reverses
  says seeks sends sets shifts shows skips solves sounds speaks spreads states stops swaps takes targets tests treats turns understates uses violates
  works`.split(/\s+/),
);
const LETTER = '[A-D](?![\\w\'’/+&-]|\\.\\d)';
const LIST = `${LETTER}(?:(?:, | and | or | i | oraz | lub |, and | & )${LETTER})*`;
const START = new RegExp(`(^|[.!?;:)”"…]\\s+|\\n\\s*)((?:Poprawna (?:jest |odpowiedź: |odpowiedź to )?|Pułapka (?:w )?|Opcj[ae] |Odpowiedź |Answer |Option )?)(${LIST})(?=(\\s*[:,.–—(-]|\\s+)([^\\s]*))`, 'g');
const CLAUSE = new RegExp(`(, (?:a |and |while |zaś )?)([B-D])(?= (?:[a-ząćęłńóśźż]|– ))`, 'g');

const lettersOf = (list) => [...new Set(list.match(new RegExp(LETTER, 'g')))];

function isLetter(list, separator, next, lang) {
  if (list !== 'A' || lang === 'pl') return true;
  if (/[:–—(-]/.test(separator)) return true;
  return VERBS.has(next.replace(/[^\w-].*$/, ''));
}

/**
 * @param {string} text
 * @param {'en'|'pl'} lang
 * @returns {{letters: string[], text: string}[]} letters is empty for text about no answer in particular
 */
export function splitByAnswer(text = '', lang = 'en') {
  const cuts = [];
  for (const m of text.matchAll(START)) {
    if (isLetter(m[3], m[4], m[5], lang)) cuts.push({ at: m.index + m[1].length, letters: lettersOf(m[3]) });
  }
  // "A seeks cures, B relies on help": a new letter after a comma, inside a part about an answer
  for (const m of text.matchAll(CLAUSE)) {
    const at = m.index + m[1].length;
    const before = cuts.filter((c) => c.at < at).pop();
    if (!before || before.letters.includes(m[2]) || cuts.some((c) => c.at === at)) continue;
    const between = text.slice(before.at, at);
    if (/[.!?]\s/.test(between) || /[([„"“][^)\]”"]*$/.test(between)) continue;
    cuts.push({ at, letters: [m[2]] });
    cuts.sort((a, b) => a.at - b.at);
  }
  const parts = [];
  const add = (letters, chunk) => {
    const clean = chunk.trim();
    if (clean) parts.push({ letters, text: clean });
  };
  add([], text.slice(0, cuts[0]?.at));
  cuts.forEach((cut, i) => add(cut.letters, text.slice(cut.at, cuts[i + 1]?.at)));
  return parts;
}

/** Words before a letter that make it something else: "Level A", "Annex B", "Część A". */
const NOT_ANSWER = /(?:levels?|poziom\w*|annex\w*|aneks\w*|parts?|część|części|mode|clause|litera|nvda|jaws|success criteri\w+|tryb\w*)\s*,?\s*\(?(?:A(?:,| and| or| i| lub) )?$/i;

/** Letters of the answers that the text mentions anywhere, except "A" alone in prose. */
export function mentionedAnswers(text = '') {
  const found = new Set();
  for (const m of text.matchAll(new RegExp(`(?<![\\p{L}\\d_./&+-])${LETTER}(?!\\p{L})`, 'gu'))) {
    const before = text.slice(0, m.index);
    const inBrackets = /\($/.test(before) && text[m.index + 1] === ')';
    const afterWord = /(?:odpowied\w+|odpowiedź|opcj\w+|pułapka(?: w)?|poprawna(?: jest)?|answer|option)\s$/i.test(before);
    const inList = /[A-D](?:,| and| or| i| oraz| lub)\s$/.test(before) || /^(?:,| and| or| i| oraz| lub) [B-D](?!\p{L})/u.test(text.slice(m.index + 1));
    const wcagLevel = inBrackets && m[0] === 'A' && /\d\.\d+\.\d+[^.;]*\($/.test(before);
    if (NOT_ANSWER.test(before) || wcagLevel || /^ =|^, K /.test(text.slice(m.index + 1))) continue;
    if (m[0] === 'A' && !inBrackets && !afterWord && !inList) continue;
    found.add(m[0]);
  }
  return [...found].sort();
}
