/**
 * Thèmes transverses : un mot qui revient chez plusieurs éditeurs et dans plusieurs zones
 * est un candidat phénomène. Filtre grossier et volontairement simple : le LLM fait le lien.
 */
const STOPWORDS = new Set((
  'about after again against amid among their there these those which while where would could should other first years '
  + 'people today video watch update latest report says said will with from this that what when your have more over into '
  + 'pour avec dans sans plus mais leur leurs cette sont être fait faire après avant entre selon contre depuis encore '
  + 'nach nicht eine einer einem durch wird werden sind über unter gegen mehr como para sobre entre desde contra '
  + 'della delle degli sono anche dopo'
).split(' '));
const MIN_PUBLISHERS = 4;
const MIN_ZONES = 2;

const words = title => new Set(title.toLowerCase().normalize('NFKC').match(/\p{L}{5,}/gu) ?? []);

export function crossThemes(items, { limit = 15 } = {}) {
  const byWord = new Map();
  for (const item of items) {
    for (const word of words(item.title)) {
      if (STOPWORDS.has(word)) continue;
      const entry = byWord.get(word) ?? { word, sources: new Set(), zones: new Set(), examples: [] };
      if (!entry.sources.has(item.source) && entry.examples.length < 3) entry.examples.push(item);
      entry.sources.add(item.source);
      entry.zones.add(item.zone);
      byWord.set(word, entry);
    }
  }
  return [...byWord.values()]
    .filter(e => e.sources.size >= MIN_PUBLISHERS && e.zones.size >= MIN_ZONES)
    .sort((a, b) => b.sources.size - a.sources.size || b.zones.size - a.zones.size)
    .slice(0, limit)
    .map(e => ({ word: e.word, sources: e.sources.size, zones: [...e.zones].sort(), examples: e.examples }));
}
