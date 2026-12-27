/**
 * Uses the open-source chinese-xinhua dataset (MIT, https://github.com/pwxcoo/chinese-xinhua)
 * as a REFERENCE: it generates small character facts (radical, strokes) for words used on the
 * site, and validates our hand-written game data. Dictionary text is never copied to pages.
 *
 * Setup once:  git clone --depth 1 https://github.com/pwxcoo/chinese-xinhua /tmp/x && mkdir -p vendor/chinese-xinhua && cp /tmp/x/data/{idiom,word}.json vendor/chinese-xinhua/
 * Run:         bun run xinhua
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { VOCAB, TONE_ITEMS, IDIOMS, WORDLE_WORDS } from '../src/data/vocab.ts';

const dir = process.env.XINHUA_DIR ?? join(process.cwd(), 'vendor', 'chinese-xinhua');
if (!existsSync(join(dir, 'idiom.json'))) {
  console.error(`chinese-xinhua data not found in ${dir}. See setup notes at the top of this script.`);
  process.exit(1);
}
const load = <T>(f: string): T => JSON.parse(readFileSync(join(dir, f), 'utf8'));

type RawIdiom = { word: string; pinyin: string };
type RawChar = { word: string; pinyin: string; strokes: string; radicals: string };

const idioms = new Map(load<RawIdiom[]>('idiom.json').map((i) => [i.word, i]));
const chars = new Map(load<RawChar[]>('word.json').map((c) => [c.word, c]));
// The dataset uses U+0261 (ɡ) in some pinyin; normalise before comparing.
const fixG = (s: string) => s.replace(/\u0261/g, 'g');
const toneless = (s: string) => fixG(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ü/g, 'v').replace(/\s+/g, '').toLowerCase();

// Readings we have checked by hand where the dataset differs from modern standard Mandarin.
const REVIEWED_PINYIN: Record<string, string> = {
  马马虎虎: 'Colloquial standard is mǎmǎhūhū (现代汉语词典); dataset gives hǔ hǔ.',
  一模一样: 'Standard reading is mú (模样 múyàng); dataset gives mó.',
};

const errors: string[] = [];
const warnings: string[] = [];

// 1. Idioms: must be real; pinyin must agree; no distractor may form a different real idiom.
for (const it of IDIOMS) {
  const ref = idioms.get(it.idiom);
  if (!ref) {
    errors.push(`Idiom not found in dataset: ${it.idiom}`);
    continue;
  }
  if (toneless(ref.pinyin) !== toneless(it.pinyin) && !REVIEWED_PINYIN[it.idiom]) {
    warnings.push(`Pinyin differs for ${it.idiom}: ours "${it.pinyin}" vs dataset "${ref.pinyin}" (check manually)`);
  }
  if ([...it.idiom][it.blankIndex] !== it.answer) errors.push(`${it.idiom}: answer "${it.answer}" is not at blankIndex ${it.blankIndex}`);
  if (!it.options.includes(it.answer)) errors.push(`${it.idiom}: options do not include the answer`);
  for (const opt of it.options) {
    if (opt === it.answer) continue;
    const alt = [...it.idiom];
    alt[it.blankIndex] = opt;
    const altWord = alt.join('');
    if (idioms.has(altWord)) errors.push(`${it.idiom}: distractor "${opt}" forms another real idiom ${altWord}`);
  }
}

// 2. Hanzi Guess tile pools must contain the target characters.
for (const w of WORDLE_WORDS) {
  if (!w.pool.includes(w.chars[0]) || !w.pool.includes(w.chars[1])) errors.push(`Hanzi Guess ${w.word}: tile pool is missing a target character`);
}

// 3. Tone Challenge: our tone should match one of the dataset readings.
for (const t of TONE_ITEMS) {
  const ref = chars.get(t.hanzi);
  if (!ref) warnings.push(`Character not in dataset: ${t.hanzi}`);
  else if (!fixG(ref.pinyin).split(/[,，\s]+/).includes(t.pinyin)) warnings.push(`Tone item ${t.hanzi}: ours "${t.pinyin}" vs dataset "${ref.pinyin}"`);
}

// 4. Character facts for every hanzi used on the site.
const used = new Set<string>();
const add = (s: string) => [...s].forEach((c) => /\p{Script=Han}/u.test(c) && used.add(c));
VOCAB.forEach((v) => add(v.hanzi));
TONE_ITEMS.forEach((t) => add(t.hanzi));
IDIOMS.forEach((i) => {
  add(i.idiom);
  i.options.forEach(add);
});
WORDLE_WORDS.forEach((w) => add(w.word));

const info: Record<string, { strokes: number; radical: string }> = {};
for (const c of [...used].sort()) {
  const ref = chars.get(c);
  if (!ref) {
    warnings.push(`No character facts for ${c}`);
    continue;
  }
  info[c] = { strokes: Number(ref.strokes), radical: ref.radicals };
}
writeFileSync(join(process.cwd(), 'src', 'data', 'hanzi-info.json'), JSON.stringify(info, null, 2) + '\n');

console.log(`Character facts written for ${Object.keys(info).length} characters.`);
console.log(`Checked ${IDIOMS.length} idioms, ${WORDLE_WORDS.length} guess words, ${TONE_ITEMS.length} tone items.`);
warnings.forEach((w) => console.log(`WARN  ${w}`));
errors.forEach((e) => console.log(`ERROR ${e}`));
if (errors.length) process.exit(1);
