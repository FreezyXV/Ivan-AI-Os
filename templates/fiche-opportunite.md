# Fiche opportunité — format « chaîne d'effets »

Une fiche part toujours d'un phénomène réel, daté et sourcé, observé n'importe où dans le monde, puis déroule :
*avec [phénomène], les gens vont [comportement], donc on pourrait leur apporter [solution] sous [forme]* —
et dit comment le transposer en France, où vit Ivan.

La fiche est un fichier JSON (exemple : `fiche-opportunite.example.json`), contrôlé et rendu en Markdown par
`node src/cli.js fiche <fiche.json>`.

| # | Section | Contenu attendu |
|---|---|---|
| — | `phenomene` | Titre court, confiance 1–5, tendance (hausse/stable/baisse), horizon, zones |
| 1 | `constat` | Ce qui se passe, chiffres datés ; sources avec éditeur et date (2 éditeurs distincts pour corroborer) |
| 2 | `precedents` | Quand c'est déjà arrivé, ce que les gens ont fait, qui a gagné |
| 3 | `projection` | Scénarios favorable / central / défavorable + indicateurs qui confirmeront ou invalideront |
| 4 | `comportements` | Ménages, entreprises, État |
| 5 | `besoins` | Qui souffre de quoi, combien ça lui coûte, comment il se débrouille aujourd'hui |
| 6 | `solutions` | Exactement 3 : idée, forme, modèle de revenu, capital, compatible micro-entreprise |
| 7 | `france` | Présence en France (absent / emergent / installe), adaptation au marché français, contraintes (réglementation, micro-entreprise, fiscalité) |
| 8 | `pourquoi_maintenant` | La fenêtre de timing et ce qui la refermera |
| 9 | `avocat_du_diable` | Meilleure raison de ne pas y aller, rédigée par un second modèle |
| 10 | `test_7_jours` | Action réversible qu'Ivan lance, coût, critère de succès |
| 11 | `patrimoine` | Secteurs ou actifs exposés, accessibles depuis la France (PEA, assurance-vie, CTO), pour Finance : à étudier, jamais un ordre |
| — | `score` | 6 critères notés 0–5 : phenomene, besoin, paiement, timing, faisabilite, concurrence (5 = peu de concurrence) |
| — | `decision` | `null` tant qu'Ivan n'a pas tranché ; sinon choix, pari chiffré, échéance |

**Formes possibles** : service, service-local, app-saas, marketplace, produit-physique, abonnement,
contenu-media, formation-communaute, agence, reprise-entreprise, autre.

**Grille /30** : ≥ 22 creuser en priorité · 16–21 creuser · 11–15 surveiller · ≤ 10 écarter.
Deux plafonds codés ramènent à « surveiller » : un seul éditeur (phénomène non corroboré) et
aucune preuve que les gens paient déjà. Une idée déjà installée en France est signalée.
La recommandation n'est jamais une décision.
