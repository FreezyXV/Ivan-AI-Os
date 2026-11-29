import { lstatSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fail } from '../core/errors.js';

/**
 * Investissement programmé (DCA) : écart à l'allocation cible et répartition du prochain
 * versement en achats uniquement. Arithmétique pure, sans réseau ni LLM : acheter reste
 * une action manuelle d'Ivan. L'allocation privée (0600) ne quitte jamais la machine.
 */
const round2 = v => Math.round(v * 100) / 100;
export const DEFAULT_ALLOCATION = path.join(homedir(), '.ivan-ai-os', 'finance', 'allocation.json');

export function validateAllocation(a) {
  if (!a || a.version !== 1 || !Array.isArray(a.lignes) || !a.lignes.length) fail('ALLOCATION_INVALID');
  const ids = new Set();
  for (const l of a.lignes) {
    if (typeof l.id !== 'string' || !l.id.trim() || ids.has(l.id)) fail('LIGNE_ID_INVALID');
    ids.add(l.id);
    for (const k of ['reel_pct', 'cible_pct']) {
      if (!Number.isFinite(l[k]) || l[k] < 0 || l[k] > 100) fail(`LIGNE_${k.toUpperCase()}_INVALID`);
    }
  }
  for (const k of ['reel_pct', 'cible_pct']) {
    const sum = a.lignes.reduce((s, l) => s + l[k], 0);
    if (Math.abs(sum - 100) > 0.5) fail(`SOMME_${k.toUpperCase()}_${round2(sum)}`);
  }
  return a;
}

export function readAllocation(file = DEFAULT_ALLOCATION) {
  const stat = lstatSync(file);
  if (stat.isSymbolicLink() || !stat.isFile() || stat.mode & 0o077) fail('ALLOCATION_NOT_PRIVATE');
  return validateAllocation(JSON.parse(readFileSync(file, 'utf8')));
}

/** Écart en points ; |écart| ≥ 5 points est la bande de rééquilibrage usuelle. */
export function drift(a, bande = 5) {
  return a.lignes.map(l => ({
    id: l.id, reel_pct: l.reel_pct, cible_pct: l.cible_pct,
    ecart_pts: round2(l.reel_pct - l.cible_pct), hors_bande: Math.abs(l.reel_pct - l.cible_pct) >= bande
  }));
}

/** Donne les centimes d'arrondi à la plus grosse ligne pour que la somme soit exacte. */
function balance(parts, montant) {
  const rounded = parts.map(round2);
  rounded[rounded.indexOf(Math.max(...rounded))] += round2(montant - rounded.reduce((s, v) => s + v, 0));
  return rounded.map(round2);
}

/**
 * Répartition en achats seuls : on comble d'abord les lignes les plus sous leur cible,
 * puis le reste suit les poids cibles. Sans valeur de portefeuille, on suit les poids cibles.
 */
export function split(a, montant = a.versement_mensuel_eur, valeur = a.valeur_portefeuille_eur) {
  if (!Number.isFinite(montant) || montant <= 0) fail('MONTANT_INVALID');
  if (valeur === undefined || valeur === null) {
    const achats = balance(a.lignes.map(l => (montant * l.cible_pct) / 100), montant);
    return a.lignes.map((l, i) => ({ id: l.id, achat_eur: achats[i], cible_pct: l.cible_pct, mode: 'cible' }));
  }
  if (!Number.isFinite(valeur) || valeur <= 0) fail('VALEUR_INVALID');
  const total = valeur + montant;
  const lignes = a.lignes.map(l => ({ id: l.id, actuel: (valeur * l.reel_pct) / 100, cible: (total * l.cible_pct) / 100 }));
  const deficits = lignes.map(l => Math.max(0, l.cible - l.actuel));
  const sumDeficit = deficits.reduce((s, d) => s + d, 0);
  const achats = balance(lignes.map((l, i) => (sumDeficit >= montant
    ? (montant * deficits[i]) / sumDeficit
    : deficits[i] + ((montant - sumDeficit) * a.lignes[i].cible_pct) / 100)), montant);
  return lignes.map((l, i) => ({
    id: l.id, achat_eur: achats[i], apres_pct: round2(((l.actuel + achats[i]) / total) * 100), cible_pct: a.lignes[i].cible_pct
  }));
}

/** Versement nécessaire pour atteindre toutes les cibles sans vendre. */
export function toTarget(a, valeur = a.valeur_portefeuille_eur) {
  if (!Number.isFinite(valeur) || valeur <= 0) return null;
  const needed = Math.max(...a.lignes.map(l => (valeur * l.reel_pct) / l.cible_pct)) - valeur;
  return round2(Math.max(0, needed));
}
