import { getCollection, type CollectionEntry } from 'astro:content';

export type Pair = CollectionEntry<'pairs'>;

export async function getPairs(): Promise<Pair[]> {
  const all = await getCollection('pairs', ({ data }) => !data.draft);
  return all.sort((a, b) => a.data.hsk - b.data.hsk || a.data.title.localeCompare(b.data.title));
}

/** Remove tone marks so "zai" matches "zài" in search. */
export function stripTones(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function searchText(p: Pair): string {
  const words = p.data.words.map((w) => `${w.hanzi} ${w.pinyin} ${stripTones(w.pinyin)} ${w.gloss}`).join(' ');
  return `${p.data.title} ${p.data.seoTitle} ${words}`.toLowerCase();
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}
