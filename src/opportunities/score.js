import { CRITERES } from './fiche.js';

/** Seuils de la grille /30 : une recommandation, jamais une décision. */
export const SEUILS = [
  { min: 22, recommandation: 'creuser-en-priorite' },
  { min: 16, recommandation: 'creuser' },
  { min: 11, recommandation: 'surveiller' },
  { min: 0, recommandation: 'ecarter' }
];
const RANG = ['ecarter', 'surveiller', 'creuser', 'creuser-en-priorite'];
const auPlus = (recommandation, plafond) =>
  RANG.indexOf(recommandation) > RANG.indexOf(plafond) ? plafond : recommandation;

/**
 * Score d'une fiche valide. Deux règles codées plafonnent l'enthousiasme :
 * un phénomène vu par un seul éditeur n'est pas corroboré, et sans preuve
 * que les gens paient déjà, on surveille avant de creuser.
 */
export function scoreFiche(fiche) {
  const total = CRITERES.reduce((sum, c) => sum + fiche.score[c], 0);
  let recommandation = SEUILS.find(s => total >= s.min).recommandation;
  let confiance = fiche.phenomene.confiance;
  const alertes = [];

  const editeurs = new Set(fiche.constat.sources.map(s => s.editeur.trim().toLowerCase()));
  if (editeurs.size < 2) {
    confiance = Math.min(confiance, 2);
    recommandation = auPlus(recommandation, 'surveiller');
    alertes.push('un seul éditeur : phénomène non corroboré, confiance plafonnée à 2');
  }
  if (fiche.score.paiement <= 1) {
    recommandation = auPlus(recommandation, 'surveiller');
    alertes.push('aucune preuve que les gens paient déjà pour résoudre ce problème');
  }
  if (fiche.france.presence === 'installe') {
    alertes.push('déjà installé en France : chercher l’angle de différenciation avant de creuser');
  }
  if (!fiche.solutions.some(s => s.micro_entreprise)) {
    alertes.push('aucune solution compatible micro-entreprise');
  }
  return { total, max: 30, recommandation, confiance, alertes };
}
