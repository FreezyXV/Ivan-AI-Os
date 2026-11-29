import test from 'node:test';
import assert from 'node:assert/strict';
import { expandDates, isoDay, toIso } from '../src/core/dates.js';
import { fetchText } from '../src/core/http.js';
import { plainText, truncate } from '../src/core/text.js';
import { fakeFetch } from './helpers.js';

const NOW = new Date('2026-11-29T10:00:00Z');

test('les gabarits de date suivent le calendrier UTC', () => {
  assert.equal(expandDates('top/{d-2:YYYY/MM/DD}', NOW), 'top/2026/11/27');
  assert.equal(expandDates('created:>{d-7:YYYY-MM-DD}&x={d-0:YYYY}', NOW), 'created:>2026-11-22&x=2026');
  assert.equal(expandDates('{d-29:YYYY-MM-DD}', new Date('2026-03-01T00:00:00Z')), '2026-01-31');
  assert.equal(isoDay(NOW), '2026-11-29');
});

test('les dates des flux sont normalisées en ISO', () => {
  assert.equal(toIso('Sat, 28 Nov 2026 10:00:00 GMT'), '2026-11-28T10:00:00.000Z');
  assert.equal(toIso('2026-11-28T12:00:00+01:00'), '2026-11-28T11:00:00.000Z');
  assert.equal(toIso('20261128T121500Z'), '2026-11-28T12:15:00.000Z', 'format GDELT');
  assert.equal(toIso(1795000000), '2026-11-18T11:06:40.000Z', 'epoch en secondes');
  assert.equal(toIso(1795000000000), '2026-11-18T11:06:40.000Z', 'epoch en millisecondes');
  assert.equal(toIso('pas une date'), null);
  assert.equal(toIso(''), null);
});

test('le texte des flux est lisible : CDATA, entités, balises', () => {
  assert.equal(plainText('<![CDATA[<p>Prix &amp; <b>salaires</b></p>]]>'), 'Prix & salaires');
  assert.equal(plainText('&lt;p&gt;L&#39;inflation&nbsp;recule&lt;/p&gt;'), "L'inflation recule");
  assert.equal(plainText('Caf&#xE9;\n\n  noir'), 'Café noir');
  assert.equal(plainText('<p>Fin</p><p>Début</p>'), 'Fin Début', 'les balises de bloc séparent les mots');
  assert.equal(truncate('abcdef', 4), 'abc…');
});

test('la lecture HTTP est bornée et refuse ce qui sort de HTTPS', async () => {
  await assert.rejects(fetchText('http://example.org'), /HTTP_NOT_HTTPS/);
  await assert.rejects(fetchText('https://a.test/x', { fetchImpl: fakeFetch({ 'a.test': { status: 503 } }) }), /HTTP_503/);
  const big = fakeFetch({ 'a.test': { body: 'x'.repeat(50) } });
  await assert.rejects(fetchText('https://a.test/x', { fetchImpl: big, maxBytes: 10 }), /HTTP_TOO_LARGE/);
  const downgraded = fakeFetch({ 'a.test': { finalUrl: 'http://a.test/x' } });
  await assert.rejects(fetchText('https://a.test/x', { fetchImpl: downgraded }), /HTTP_REDIRECT_NOT_HTTPS/);
  await assert.rejects(fetchText('https://down.test/x', { fetchImpl: fakeFetch({}) }), /HTTP_UNREACHABLE/);
});

test('le jeu de caractères déclaré est respecté (presse cyrillique en windows-1251)', async () => {
  const body = Buffer.from([0x3c, 0x72, 0x73, 0x73, 0x3e, 0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]); // "<rss>Привет"
  const fetchImpl = fakeFetch({ 'ru.test': { body, contentType: 'application/rss+xml; charset=windows-1251' } });
  const text = await fetchText('https://ru.test/rss', { fetchImpl });
  assert.equal(text, '<rss>Привет');
});
