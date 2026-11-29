import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderFiche, validateFiche } from '../src/opportunities/fiche.js';
import { scoreFiche } from '../src/opportunities/score.js';

const example = JSON.parse(readFileSync(new URL('../templates/fiche-opportunite.example.json', import.meta.url), 'utf8'));
const clone = () => structuredClone(example);

test('l’exemple de format est une fiche valide', () => {
  assert.deepEqual(validateFiche(example), []);
});

test('une fiche incomplète liste précisément ce qui manque', () => {
  const fiche = clone();
  delete fiche.precedents;
  fiche.solutions.pop();
  fiche.france.presence = 'partout';
  fiche.score.paiement = 7;
  fiche.decision = { choix: 'creuser', pari: '', echeance: 'demain' };
  const errors = validateFiche(fiche).join('\n');
  const expected = [/precedents/, /exactement 3/, /france.presence/, /score.paiement/, /decision.pari/, /decision.echeance/];
  for (const pattern of expected) assert.match(errors, pattern);
});

test('grille /30 et seuils', () => {
  const fiche = clone();
  assert.deepEqual(scoreFiche(fiche), { total: 18, max: 30, recommandation: 'creuser', confiance: 3, alertes: [] });
  Object.assign(fiche.score, { phenomene: 5, besoin: 5, paiement: 4, timing: 4, faisabilite: 4, concurrence: 3 });
  assert.equal(scoreFiche(fiche).recommandation, 'creuser-en-priorite');
});

test('plafonds codés : un seul éditeur, aucune preuve de paiement, idée déjà installée en France', () => {
  const fiche = clone();
  Object.assign(fiche.score, { phenomene: 5, besoin: 5, paiement: 1, timing: 5, faisabilite: 5, concurrence: 5 });
  fiche.constat.sources[1].editeur = fiche.constat.sources[0].editeur;
  fiche.france.presence = 'installe';
  const scored = scoreFiche(fiche);
  assert.equal(scored.total, 26);
  assert.equal(scored.recommandation, 'surveiller');
  assert.equal(scored.confiance, 2);
  assert.equal(scored.alertes.length, 3);
});

test('le rendu Markdown contient les 11 sections dans l’ordre', () => {
  const markdown = renderFiche(example, scoreFiche(example));
  const titles = [...markdown.matchAll(/^## (\d+)\./gm)].map(m => Number(m[1]));
  assert.deepEqual(titles, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.match(markdown, /Transposition en France/);
  assert.match(markdown, /\[Creuser\] \[Surveiller\] \[Écarter\]/);
});
