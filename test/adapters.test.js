import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed } from '../src/sources/feed.js';
import { getPath, parseJson } from '../src/sources/json.js';
import { parseDbnomics, parseEcb, parseFred, parseKraken } from '../src/sources/series.js';

const RSS = `<?xml version="1.0"?><rss version="2.0" xmlns:ht="https://trends.google.com/trending/rss"><channel>
<item><title><![CDATA[Pénurie d'<b>œufs</b>]]></title><link>https://news.test/a</link>
<pubDate>Sat, 28 Nov 2026 08:00:00 GMT</pubDate><description>&lt;p&gt;Les prix montent&lt;/p&gt;</description>
<ht:approx_traffic>200 000+</ht:approx_traffic></item>
<item><title>Sans lien</title></item></channel></rss>`;

const ATOM = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title type="html">Nouvelle règle</title>
<link rel="self" href="https://x.test/self"/><link rel="alternate" href="https://x.test/page"/>
<updated>2026-11-27T10:00:00Z</updated><summary>Entre en vigueur</summary></entry></feed>`;

test('flux RSS : texte nettoyé, lien, date, balise propre au flux', () => {
  const [first, second] = parseFeed(RSS, { extras: { traffic: 'ht:approx_traffic' } });
  assert.deepEqual(first, { title: "Pénurie d'œufs", url: 'https://news.test/a', published: 'Sat, 28 Nov 2026 08:00:00 GMT',
    summary: 'Les prix montent', extra: { traffic: '200 000+' } });
  assert.equal(second.url, undefined, 'un élément sans lien sera écarté à la normalisation');
});

test('flux Atom : le lien alternate est préféré au lien self', () => {
  const [entry] = parseFeed(ATOM);
  assert.equal(entry.url, 'https://x.test/page');
  assert.equal(entry.published, '2026-11-27T10:00:00Z');
});

test('un document qui n’est pas un flux est refusé', () => {
  assert.throws(() => parseFeed('<html><body>Erreur</body></html>'), /FEED_INVALID/);
});

test('JSON déclaratif : chemins, gabarits encodés, métriques', () => {
  const text = JSON.stringify({ items: [{ articles: [{ article: 'Élection_présidentielle', views: 1200 }] }] });
  const map = { items: 'items.0.articles', title: 'article', url: 'https://fr.wikipedia.org/wiki/{article}', metric: 'views' };
  const [item] = parseJson(text, map);
  assert.equal(item.url, 'https://fr.wikipedia.org/wiki/%C3%89lection_pr%C3%A9sidentielle');
  assert.equal(item.metric, 1200);
  assert.equal(getPath({ a: [{ b: 2 }] }, 'a.0.b'), 2);
});

test('JSON déclaratif : séries, valeur absente ≠ zéro, période absente', () => {
  const text = JSON.stringify([{ page: 1 }, [{ date: '2025', value: 2.1, countryiso3code: 'FRA', indicator: { id: 'X' } },
    { date: '2024', value: null, countryiso3code: 'FRA', indicator: { id: 'X' } }]]);
  const rows = parseJson(text, { items: '1', series: '{indicator.id}:{countryiso3code}', period: 'date', value: 'value' });
  assert.deepEqual(rows[0], { series: 'X:FRA', period: '2025', value: 2.1 });
  assert.ok(Number.isNaN(rows[1].value));
  assert.throws(() => parseJson('{"x":1}', { items: 'results' }), /JSON_ITEMS_MISSING/);
  assert.throws(() => parseJson('<html>', { items: 'results' }), /JSON_INVALID/);
});

test('BCE SDMX : chaque observation reçoit sa période', () => {
  const text = JSON.stringify({ dataSets: [{ series: { '0:0:0': { observations: { 0: [2.25], 1: [2.0] } } } }],
    structure: { dimensions: { observation: [{ values: [{ id: '2026-09' }, { id: '2026-10' }] }] } } });
  assert.deepEqual(parseEcb(text, { series: 'FM/X' }), [
    { series: 'FM/X', period: '2026-09', value: 2.25 },
    { series: 'FM/X', period: '2026-10', value: 2.0 }
  ]);
  assert.throws(() => parseEcb('{}', { series: 'FM/X' }), /ECB_INVALID/);
});

test('DBnomics, FRED et Kraken', () => {
  const dbn = JSON.stringify({ series: { docs: [{ period: ['2026-09', '2026-10'], value: [6.3, 'NA'] }] } });
  assert.deepEqual(parseDbnomics(dbn, { series: 's' })[0], { series: 's', period: '2026-09', value: 6.3 });
  const fred = parseFred('observation_date,DGS10\n2026-11-26,4.1\n2026-11-27,.\n', { series: 'DGS10' });
  assert.equal(fred[0].value, 4.1);
  assert.ok(Number.isNaN(fred[1].value), 'un point FRED manquant n’est pas une valeur');
  assert.throws(() => parseFred('<html>', { series: 'x' }), /FRED_INVALID/);
  const day = t => [t, '0', '0', '0', String(t / 1000), '0', '0', 0];
  const kraken = JSON.stringify({ error: [], result: { XXBTZEUR: [day(1795000000), day(1795086400)], last: 1795000000 } });
  assert.deepEqual(parseKraken(kraken, { series: 'BTC/EUR' }), [{ series: 'BTC/EUR', period: '2026-11-18', value: 1795000 }],
    'la bougie du jour, encore en formation, est exclue');
});
