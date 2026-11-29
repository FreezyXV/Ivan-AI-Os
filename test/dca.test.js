import test from 'node:test';
import assert from 'node:assert/strict';
import { drift, split, toTarget, validateAllocation } from '../src/finance/dca.js';

// Cas repris à l'identique de l'ancien module : le portage ne change aucun calcul.
const allocation = { version: 1, versement_mensuel_eur: 1000, valeur_portefeuille_eur: 1000, lignes: [
  { id: 'A', reel_pct: 48.9, cible_pct: 45 }, { id: 'B', reel_pct: 21.1, cible_pct: 20 }, { id: 'C', reel_pct: 14.1, cible_pct: 15 },
  { id: 'D', reel_pct: 8.5, cible_pct: 10 }, { id: 'E', reel_pct: 7.4, cible_pct: 10 }] };

test('DCA : écart, répartition en achats seuls, versement pour atteindre la cible', () => {
  assert.deepEqual(drift(allocation).map(l => l.ecart_pts), [3.9, 1.1, -0.9, -1.5, -2.6]);
  assert.equal(toTarget(allocation), 86.67);
  const small = split(allocation, 50);
  assert.equal(small.reduce((s, l) => s + l.achat_eur, 0).toFixed(2), '50.00');
  assert.ok(small.every(l => l.achat_eur >= 0));
  assert.equal(small[0].achat_eur, 0, 'la ligne en surpoids ne reçoit rien tant qu’il reste des écarts');
  const big = split(allocation, 1000);
  assert.equal(big.reduce((s, l) => s + l.achat_eur, 0).toFixed(2), '1000.00');
  for (const l of big) assert.ok(Math.abs(l.apres_pct - l.cible_pct) < 0.01, `${l.id} atteint sa cible`);
  assert.throws(() => validateAllocation({ ...allocation, lignes: allocation.lignes.slice(1) }), /SOMME_REEL_PCT/);
  assert.throws(() => split(allocation, 0), /MONTANT_INVALID/);
  assert.equal(split(allocation).reduce((s, l) => s + l.achat_eur, 0).toFixed(2), '1000.00', 'versement mensuel par défaut');
  assert.deepEqual(split({ ...allocation, valeur_portefeuille_eur: null }).map(l => l.achat_eur), [450, 200, 150, 100, 100]);
  assert.throws(() => split(allocation, 1000, -5), /VALEUR_INVALID/);
  assert.equal(toTarget({ ...allocation, valeur_portefeuille_eur: null }), null);
});
