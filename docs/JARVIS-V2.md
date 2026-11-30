# Jarvis v2 — architecture et plan

## Boucle

```
SENTIR     177 sources mondiales (config/sources.json), collectées par code, sans LLM
   ↓       GitHub Actions toutes les 6 h → observations datées (artefacts, 30 jours)
DÉTECTER   seuils, ruptures, nouveautés, signaux concordants entre éditeurs et zones
   ↓
PENSER     Claude relie les signaux en phénomènes → fiche « chaîne d'effets »
   ↓       avocat du diable rédigé par un second modèle
DÉCIDER    Ivan, en un clic sur Telegram : Creuser / Surveiller / Écarter + pari chiffré
   ↓
AGIR       test de 7 jours, MVP, répartition du versement → Ivan pour l'irréversible
   ↓
APPRENDRE  revue du dimanche, paris comparés à la réalité, sources et modules coupés
```

## Domaines

| Domaine | Rôle | Code |
|---|---|---|
| Business | Phénomènes mondiaux → opportunités transposées en France, fiche notée sur 30 | `src/opportunities/`, skill `business-engine` |
| Finance | Veille macro et marchés pour un épargnant en France ; patrimoine lu dans Registre (jeton en lecture seule, agrégats sans texte libre) ; bilan mensuel (workflow `finance`) ; DCA | `src/finance/`, skills `finance-engine`, `veille-investissements` |
| Engineering | Kit de test en 7 jours, MVP, évolutions de Jarvis et de Registre | skills `dev-studio`, `revue-securite-diff` |
| System | Mémoire Obsidian, vérification des affirmations, entretien, coûts | skills `memoire-obsidian`, `system-steward`, `verification-affirmations` |

## Sources

`node src/cli.js sources` donne la répartition : 154 actives, vérifiées en conditions réelles par la
CI, et 23 prévues (clé API, adaptateur à écrire, ou site qui refuse les robots), 26 zones (monde, UE, France, Allemagne, Royaume-Uni, États-Unis, Chine, Inde, Japon,
Ukraine, Roumanie, Moldavie, Russie, Brésil, Nigeria, Afrique, Amérique latine, Moyen-Orient…)
et 9 couches : macro, marchés, entreprises, marchés publics, réglementation, comportements,
société, tech et capital, actualité. Six adaptateurs couvrent tout : flux RSS/Atom, JSON
déclaratif, BCE (SDMX), DBnomics (≈ 90 fournisseurs statistiques), FRED et Kraken.

Le workflow `sources` vérifie chaque source réelle à chaque changement et chaque lundi ;
une source en échec est corrigée ou repassée en `planned`, jamais laissée silencieuse.

## Rythme

| Quand | Livrable |
|---|---|
| Toutes les 6 h (code) | Collecte silencieuse |
| Chaque jour, 7 h 45 | Radar de 5 lignes : signaux forts, hypothèses qui bougent |
| Lundi | Rapport d'opportunités : 3 à 5 fiches complètes, au moins 3 secteurs |
| 1er du mois | Grand angle (un phénomène majeur, 12 à 36 mois) et bilan Registre |
| Trimestre | Hypothèses confirmées ou invalidées, sources à ajouter ou couper |

## Plan

| Étape | Contenu | Critère |
|---|---|---|
| 0 — fait | Dépôt nettoyé, `main` unique, cœur v2 testé, catalogue mondial, format de fiche, DCA porté | `npm test` vert |
| 1 | Sources vérifiées par la CI et corrigées ; détection des ruptures sur les séries ; bibliothèque de précédents (8 crises) | Observations quotidiennes exploitables |
| 2 | Tâches planifiées Claude : radar quotidien et rapport du lundi, écrits dans Obsidian et envoyés sur Telegram ; Registre : jetons à droits limités, endpoints snapshot et insights | Ivan note « Creuser » au moins 1 fiche sur 3 |
| 3 | Hypothèses suivies dans le temps, alertes « fenêtre qui s'ouvre » ; rééquilibrage DCA dans Registre | Une hypothèse évolue sur données |
| 4 | Kit de test en 7 jours sur le premier choix d'Ivan ; sources prévues activées | Un test lancé |
| 5–6 | Revue : précision des paris, sources et modules coupés | ≥ 1 opportunité testée par mois |

## Indicateurs

Opportunités testées par mois (objectif : un premier euro à 90 jours), part des fiches notées
« Creuser », justesse des paris, taux d'épargne dans Registre, 45 minutes de lecture par semaine
au plus.
