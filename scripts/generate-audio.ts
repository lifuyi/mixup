import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, existsSync, readFileSync, writeFileSync, unlinkSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { VOCAB, TONE_ITEMS, IDIOMS, WORDLE_WORDS } from '../src/data/vocab.ts';

const outDir = join(process.cwd(), 'public', 'audio');
mkdirSync(outDir, { recursive: true });

// Collect every Chinese phrase rendered statically on pages (so word lists, examples & curated games have instant .m4a audio).
const phrases = new Set<string>();
VOCAB.forEach((v) => phrases.add(v.hanzi));
TONE_ITEMS.forEach((t) => phrases.add(t.hanzi));
IDIOMS.forEach((i) => {
  phrases.add(i.idiom);
  phrases.add(i.example.zh);
});
WORDLE_WORDS.forEach((w) => phrases.add(w.word));

// Include HSK 1-5 static sample words and the example idiom chain if generated.
const samplePath = join(process.cwd(), 'src', 'data', 'hsk-sample.json');
if (existsSync(samplePath)) {
  const sample = JSON.parse(readFileSync(samplePath, 'utf8')) as Record<string, { words: { h: string }[] }>;
  Object.values(sample).forEach((lv) => lv.words.forEach((w) => phrases.add(w.h)));
}
const chainExPath = join(process.cwd(), 'src', 'data', 'chain-example.json');
if (existsSync(chainExPath)) {
  const ex = JSON.parse(readFileSync(chainExPath, 'utf8')) as { w: string }[];
  ex.forEach((item) => phrases.add(item.w));
}

// Also pull hanzi, examples, and corrected sentences from src/content/pairs/*.md
const pairsDir = join(process.cwd(), 'src', 'content', 'pairs');
for (const file of readdirSync(pairsDir).filter((f) => f.endsWith('.md'))) {
  const raw = readFileSync(join(pairsDir, file), 'utf8');
  for (const m of raw.matchAll(/(?:hanzi|zh|right):\s*"([^"]+)"/g)) {
    phrases.add(m[1]);
  }
}

const map: Record<string, string> = {};
let created = 0;

for (const text of phrases) {
  const clean = text.replace(/_+/g, '').trim();
  if (!clean) continue;
  const hash = createHash('sha1').update(clean).digest('hex').slice(0, 10);
  const fileName = `${hash}.m4a`;
  const m4aPath = join(outDir, fileName);
  map[clean] = `/audio/${fileName}`;

  if (existsSync(m4aPath)) continue;
  const aiffPath = join(outDir, `${hash}.aiff`);
  execFileSync('say', ['-v', 'Tingting', '-r', '165', '-o', aiffPath, clean]);
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '48000', aiffPath, m4aPath]);
  unlinkSync(aiffPath);
  created++;
}

writeFileSync(join(process.cwd(), 'src', 'data', 'audio-map.json'), JSON.stringify(map, null, 2) + '\n');
writeFileSync(join(outDir, 'index.json'), JSON.stringify(map));
console.log(`Audio ready: ${Object.keys(map).length} phrases (${created} newly generated).`);
