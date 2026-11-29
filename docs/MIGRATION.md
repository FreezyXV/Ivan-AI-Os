# Migration du pilote v1 vers Jarvis v2 (29 novembre 2026)

Le pilote v1 (septembre à novembre 2026) est conservé intégralement sous le tag **`pilot-v0`**
(commit `6664bbb`, qui contient la version `c585aed` active sur le Mac). Le Mac peut continuer
à tourner sur ce code jusqu'à ce que la v2 le remplace.

Retrouver un fichier de l'ancien pilote :

```bash
git show pilot-v0:services/alerts-runtime/src/ledger.js
git checkout pilot-v0 -- chemin/vers/le/fichier   # le restaurer dans l'arbre courant
```

Si le tag n'existe pas encore sur GitHub, le créer depuis le Mac :

```bash
git tag -a pilot-v0 6664bbb -m "Pilote v1 avant Jarvis v2" && git push origin pilot-v0
```

Les anciennes branches de travail restent récupérables même après leur suppression : chaque
commit unique est conservé par la référence de sa PR (`git fetch origin pull/<n>/head`), et le
seul commit sans PR (`agent/codex/mission-ledger`) est rattaché à l'historique de `main`.

## Ce qui a changé

| v1 | v2 |
|---|---|
| Radar d'actualités poussé sur Telegram, double relecture native, plafond de 12 appels LLM par jour | Collecte sans LLM toutes les 6 h ; analyse par phénomène, budget par mission |
| 7 managers OpenClaw (dont Career et Knowledge) | 4 domaines : Business, Finance, Engineering, System |
| Passerelle Jev obligatoire, observateur, hook de contrôle, runtime Linux/OVH | Jev optionnel là où il est mesuré utile ; garde-fous par permissions natives |
| ~18 000 lignes de code, 84 documents | Cœur v2 compact et testé, 4 documents |
| ~70 branches, 35 PR ouvertes empilées | `main` seule, branches courtes |
| Collecteurs codés un par un | Catalogue déclaratif de 178 sources mondiales, 6 adaptateurs |

## Repris dans la v2

| Origine v1 | Destination v2 |
|---|---|
| `skills/finance-engine/scripts/dca.mjs` | `src/finance/dca.js` (mêmes calculs, mêmes tests) |
| `skills/finance-engine/scripts/veille.mjs` (BCE, FRED, Kraken) | `config/sources.json` + `src/sources/series.js` |
| `services/alerts-runtime/src/public-procurement.js` (BOAMP) | `config/sources.json` (`boamp-avis`) |
| Grille Business /30 | `src/opportunities/score.js` (critères adaptés aux phénomènes) |
| Skills mémoire, vérification, entretien, développement, revue | `skills/` (inchangés ou mis à jour) |

## Retiré de `main` (disponible sous `pilot-v0`)

`services/` (radar, gateway Jev, managers, runtime Linux), `hooks/` (OpenClaw, Claude, Codex),
`agents/`, `scripts/`, `shared/`, `policies/`, `schemas/`, `workflows/`, `infrastructure/`,
`memory/`, `docs/` v1, et les skills Career, Anakalypto, Jev, rapport Telegram, usine
logicielle et veille de niches.
