/**
 * Builds all generated data for the site from two open datasets (kept in vendor/, not committed):
 *   - complete-hsk-vocabulary (MIT; English glosses from CC-CEDICT, CC BY-SA 4.0)
 *       vendor/complete-hsk-vocabulary/new/{1..5}.json   (HSK 3.0, 2021 levels)
 *   - chinese-xinhua (MIT)
 *       vendor/chinese-xinhua/{word,idiom}.json  (+ optional ci.json to filter idioms)
 *
 * Outputs
 *   public/data/hsk/{1..5}.json        words per level, fetched by games on demand
 *   public/data/hanzi/{0..15}.json     character cards (pinyin, radical, strokes, 新华字典 definitions)
 *   public/data/idioms/chain.json      idiom-chain pool
 *   public/data/idioms/exp-{0..15}.json short Chinese explanations, fetched on demand
 *   src/data/hanzi-info.json           radical + strokes (build-time, for word-list tables)
 *   src/data/hsk-sample.json           20 most frequent words per level (static study lists)
 *   src/data/chain-example.json        an example chain for the idiom-chain guide
 *
 * Run: bun run data
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { VOCAB, TONE_ITEMS, IDIOMS, WORDLE_WORDS } from '../src/data/vocab.ts';

const root = process.cwd();
const V = (...p: string[]) => join(root, 'vendor', ...p);
const readJson = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8'));
const writeJson = (p: string, data: unknown, pretty = false) => {
  mkdirSync(join(p, '..'), { recursive: true });
  writeFileSync(p, JSON.stringify(data, null, pretty ? 2 : 0) + '\n');
};
const isHan = (c: string) => /\p{Script=Han}/u.test(c);
const shard = (c: string) => (c.codePointAt(0)! % 16).toString();
const fixG = (s: string) => s.replace(/\u0261/g, 'g');

// ---------- HSK vocabulary ----------
type HskRaw = {
  simplified: string;
  frequency: number;
  forms: { transcriptions: { pinyin: string; numeric: string }; meanings: string[] }[];
};
export type HskWord = { h: string; p: string; n: string; e: string; f: number };

function shortGloss(meanings: string[]): string {
  const first = (meanings[0] ?? '').replace(/\s*\([^)]*\)/g, '').replace(/CL:.*$/, '').trim();
  const parts = first.split(/;\s*/).filter(Boolean);
  let out = parts[0] ?? first;
  if (parts[1] && (out + '; ' + parts[1]).length <= 40) out += '; ' + parts[1];
  return out.length > 48 ? out.slice(0, 46).replace(/\s+\S*$/, '') + '…' : out;
}

const charLevel = new Map<string, number>();
const levels: Record<number, HskWord[]> = {};
const englishForChar = new Map<string, string>();

for (let l = 1; l <= 5; l++) {
  const raw = readJson<HskRaw[]>(V('complete-hsk-vocabulary', 'new', `${l}.json`));
  levels[l] = raw
    .filter((w) => [...w.simplified].every(isHan) && w.forms?.length)
    .map((w) => {
      // Prefer a common reading: skip surname-only / variant forms when another form exists.
      const isOdd = (fm: HskRaw['forms'][number]) =>
        /^[A-ZĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙ]/.test(fm.transcriptions.pinyin) ||
        fm.meanings.every((m) => /^(surname|variant of|old variant|see )/i.test(m));
      const f = w.forms.find((fm) => !isOdd(fm)) ?? w.forms[0];
      const meanings = f.meanings.filter((m) => !/^(surname|variant of|old variant|see |used in )/i.test(m));
      const word: HskWord = { h: w.simplified, p: f.transcriptions.pinyin, n: f.transcriptions.numeric, e: shortGloss(meanings.length ? meanings : f.meanings), f: w.frequency ?? 99999 };
      return word;
    })
    .filter((w) => w.e);
  for (const w of levels[l]) {
    for (const c of w.h) if (!charLevel.has(c) || charLevel.get(c)! > l) charLevel.set(c, l);
    if ([...w.h].length === 1 && !englishForChar.has(w.h)) englishForChar.set(w.h, w.e);
  }
  writeJson(join(root, 'public', 'data', 'hsk', `${l}.json`), levels[l]);
}

const sample: Record<number, { count: number; words: HskWord[] }> = {};
for (let l = 1; l <= 5; l++) {
  sample[l] = { count: levels[l].length, words: [...levels[l]].sort((a, b) => a.f - b.f).slice(0, 20) };
}
writeJson(join(root, 'src', 'data', 'hsk-sample.json'), sample, true);

// ---------- Characters (word.json) ----------
type RawChar = { word: string; pinyin: string; strokes: string; radicals: string; explanation: string };
const charsRaw = new Map(readJson<RawChar[]>(V('chinese-xinhua', 'word.json')).map((c) => [c.word, c]));

const ITEM = /^[⒈⒉⒊⒋⒌⒍⒎⒏⒐⒑⒒⒓⒔⒕⒖⒗⒘⒙⒚⒛]/;
type Reading = { p: string; d: string[] };

/** Extract the modern 新华字典 section: headers like "会（會）huì" followed by ⒈⒉ items. */
function parseDefinitions(c: string, explanation: string): Reading[] {
  const lines = explanation.replace(/\\n/g, '\n').split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const header = new RegExp(`^${c}(?:（[^）]*）)?([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüɡ]+)$`);
  const readings: Reading[] = [];
  let cur: Reading | null = null;
  for (const line of lines) {
    const h = line.match(header);
    if (h) {
      cur = { p: fixG(h[1]), d: [] };
      readings.push(cur);
      continue;
    }
    if (!cur || !ITEM.test(line)) continue;
    let text = line.replace(ITEM, '').trim();
    if (!text || /^见[a-zāáǎàēéěèīíǐìōóǒòūúǔù]/.test(text)) continue;
    text = text
      .replace(/〈表〉/g, '表示')
      .replace(/〈引〉/g, '；引申：')
      .replace(/〈古〉/g, '古：')
      .replace(/〈喻〉/g, '比喻：')
      .replace(/[〈〉]/g, '')
      .replace(/[↑◇♂]/g, '')
      .replace(/～/g, c);
    if (text.length > 90) text = text.slice(0, 88).replace(/[^。，；]*$/, '') || text.slice(0, 88);
    if (cur.d.length < 6) cur.d.push(text);
  }
  return readings.filter((r) => r.d.length).slice(0, 3);
}

const siteChars = new Set<string>(charLevel.keys());
const addChars = (s: string) => [...s].forEach((c) => isHan(c) && siteChars.add(c));
VOCAB.forEach((v) => addChars(v.hanzi));
TONE_ITEMS.forEach((t) => addChars(t.hanzi));
IDIOMS.forEach((i) => {
  addChars(i.idiom);
  i.options.forEach(addChars);
});
WORDLE_WORDS.forEach((w) => addChars(w.word));

type CharCard = { p: string; r: string; s: number; l?: number; en?: string; d: Reading[] };
const shards: Record<string, Record<string, CharCard>> = {};
const hanziInfo: Record<string, { strokes: number; radical: string }> = {};
let withDefs = 0;
for (const c of [...siteChars].sort()) {
  const raw = charsRaw.get(c);
  if (!raw) continue;
  const card: CharCard = { p: fixG(raw.pinyin), r: raw.radicals, s: Number(raw.strokes), d: parseDefinitions(c, raw.explanation) };
  if (charLevel.has(c)) card.l = charLevel.get(c);
  if (englishForChar.has(c)) card.en = englishForChar.get(c);
  if (card.d.length) withDefs++;
  (shards[shard(c)] ??= {})[c] = card;
  hanziInfo[c] = { strokes: card.s, radical: card.r };
}
for (let i = 0; i < 16; i++) writeJson(join(root, 'public', 'data', 'hanzi', `${i}.json`), shards[String(i)] ?? {});
writeJson(join(root, 'src', 'data', 'hanzi-info.json'), hanziInfo, true);

// ---------- Idiom chain pool ----------
type RawIdiom = { word: string; pinyin: string; explanation: string };
const ciPath = V('chinese-xinhua', 'ci.json');
const ci = existsSync(ciPath) ? new Set(readJson<{ ci: string }[]>(ciPath).map((x) => x.ci)) : null;
const curated = new Set(IDIOMS.map((i) => i.idiom));

const cleanExp = (s: string) => {
  let t = s.replace(/[”“"↑◇★♂]/g, '').replace(/\s+/g, '').trim();
  if (t.length > 70) {
    const cut = t.slice(0, 70);
    const end = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'));
    t = end > 20 ? cut.slice(0, end + 1) : cut + '…';
  }
  return t;
};

const pool = readJson<RawIdiom[]>(V('chinese-xinhua', 'idiom.json'))
  .filter((x) => [...x.word].length === 4 && [...x.word].every((c) => (charLevel.get(c) ?? 9) <= 5))
  .filter((x) => curated.has(x.word) || !ci || ci.has(x.word));

const byFirst = new Map<string, RawIdiom[]>();
pool.forEach((x) => {
  const f = [...x.word][0];
  if (!byFirst.has(f)) byFirst.set(f, []);
  byFirst.get(f)!.push(x);
});
// Keep idioms that can be reached or can continue the chain.
const lastChars = new Set(pool.map((x) => [...x.word][3]));
const chainPool = pool.filter((x) => byFirst.has([...x.word][3]) || lastChars.has([...x.word][0]));

const curatedPy = new Map(IDIOMS.map((i) => [i.idiom, i.pinyin]));
const chain = chainPool.map((x) => {
  const lvl = Math.max(...[...x.word].map((c) => charLevel.get(c) ?? 9));
  return [x.word, curatedPy.get(x.word) ?? fixG(x.pinyin), lvl, curated.has(x.word) ? 1 : 0] as const;
});
writeJson(join(root, 'public', 'data', 'idioms', 'chain.json'), chain);

const expShards: Record<string, Record<string, string>> = {};
chainPool.forEach((x) => {
  (expShards[shard([...x.word][0])] ??= {})[x.word] = cleanExp(x.explanation);
});
for (let i = 0; i < 16; i++) writeJson(join(root, 'public', 'data', 'idioms', `exp-${i}.json`), expShards[String(i)] ?? {});

// Example chain for the guide: start from a curated idiom, prefer easy idioms.
const chainSet = new Map(chainPool.map((x) => [x.word, x]));
function findChain(start: string, len: number): string[] | null {
  const path = [start];
  const seen = new Set(path);
  const dfs = (): boolean => {
    if (path.length === len) return true;
    const last = [...path[path.length - 1]][3];
    const next = (byFirst.get(last) ?? []).filter((x) => chainSet.has(x.word) && !seen.has(x.word));
    next.sort((a, b) => Number(curated.has(b.word)) - Number(curated.has(a.word)));
    for (const n of next.slice(0, 12)) {
      path.push(n.word);
      seen.add(n.word);
      if (dfs()) return true;
      path.pop();
      seen.delete(n.word);
    }
    return false;
  };
  return dfs() ? path : null;
}
let example: string[] | null = null;
// Prefer a hand-picked chain of well-known idioms; fall back to a search if any link is missing.
const PREFERRED = ['一心一意', '意气风发', '发扬光大', '大开眼界'];
const allIdioms = new Map(readJson<RawIdiom[]>(V('chinese-xinhua', 'idiom.json')).map((x) => [x.word, x]));
if (PREFERRED.every((w) => allIdioms.has(w))) {
  example = PREFERRED;
  PREFERRED.forEach((w) => !chainSet.has(w) && chainSet.set(w, allIdioms.get(w)!));
}
for (const s of ['一心一意', '马到成功', ...IDIOMS.map((i) => i.idiom)]) {
  if (example) break;
  if (chainSet.has(s)) example = findChain(s, 5);
}
writeJson(
  join(root, 'src', 'data', 'chain-example.json'),
  (example ?? []).map((w) => ({ w, p: curatedPy.get(w) ?? fixG(chainSet.get(w)!.pinyin), exp: cleanExp(chainSet.get(w)!.explanation) })),
  true,
);

console.log(`HSK words: ${[1, 2, 3, 4, 5].map((l) => `L${l}=${levels[l].length}`).join(' ')}`);
console.log(`Character cards: ${Object.keys(hanziInfo).length} (${withDefs} with 新华字典 definitions)`);
console.log(`Idiom chain pool: ${chain.length}${ci ? ' (filtered by ci.json)' : ''}; example: ${(example ?? []).join(' → ')}`);
