import { fail } from '../core/errors.js';
import { plainText } from '../core/text.js';

const element = (block, name) =>
  new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i').exec(block)?.[1];

const first = (block, names) => {
  for (const name of names) {
    const value = element(block, name);
    if (value !== undefined && plainText(value)) return value;
  }
  return undefined;
};

/** Lien Atom : rel="alternate" ou sans rel ; à défaut <link>texte</link> ou <guid> permalien. */
function linkOf(block) {
  for (const [, attributes] of block.matchAll(/<link\b([^>]*?)\/?>/gi)) {
    const href = /\bhref=["']([^"']+)["']/i.exec(attributes)?.[1];
    const rel = /\brel=["']([^"']+)["']/i.exec(attributes)?.[1];
    if (href && (!rel || rel === 'alternate')) return plainText(href);
  }
  const text = element(block, 'link') ?? element(block, 'guid');
  return text ? plainText(text) : undefined;
}

/**
 * Lit un flux RSS 2.0, RSS 1.0 (RDF) ou Atom. `extras` associe un nom à une balise
 * propre au flux (par exemple `ht:approx_traffic` pour Google Trends).
 */
export function parseFeed(xml, { extras = {} } = {}) {
  if (!/<(rss|feed|rdf:RDF)\b/i.test(xml)) fail('FEED_INVALID');
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? [];
  return blocks.map(block => {
    const extra = {};
    for (const [key, tag] of Object.entries(extras)) {
      const value = element(block, tag);
      if (value !== undefined) extra[key] = plainText(value);
    }
    return {
      title: plainText(first(block, ['title']) ?? ''),
      url: linkOf(block),
      published: plainText(first(block, ['pubDate', 'dc:date', 'published', 'updated', 'a10:updated']) ?? '') || null,
      summary: plainText(first(block, ['description', 'summary', 'content:encoded', 'content']) ?? ''),
      ...(Object.keys(extra).length ? { extra } : {})
    };
  });
}
