# Ivan AI OS — Jarvis v2

Assistant personnel d'Ivan : veille mondiale permanente, opportunités business transposées en
France (micro-entreprise, tous secteurs), finance personnelle. Lire d'abord [IDEOLOGIE.md](IDEOLOGIE.md),
puis [docs/JARVIS-V2.md](docs/JARVIS-V2.md).

```
Code    collecte et vérifie (178 sources mondiales, sans LLM)
LLM     relie les signaux, déroule la chaîne d'effets, imagine les solutions
Ivan    décide, teste, et seul engage l'irréversible
```

## Structure

| Dossier | Contenu |
|---|---|
| `src/core/` | Utilitaires communs : HTTP borné, dates, texte, empreintes, erreurs |
| `src/sources/` | Catalogue, 6 adaptateurs (RSS/Atom, JSON, BCE, DBnomics, FRED, Kraken), collecte, vérification |
| `src/opportunities/` | Fiche « chaîne d'effets », validation, grille /30, rendu Markdown |
| `src/finance/` | DCA : écart à l'allocation cible, répartition du versement en achats seuls |
| `config/sources.json` | Catalogue déclaratif des sources (zones, couches, fiabilité) |
| `templates/` | Format de fiche opportunité et exemple |
| `skills/` | Savoir-faire des quatre domaines (Business, Finance, Engineering, System) |
| `constitution/` | Règles non négociables |
| `.github/workflows/` | Tests, vérification des sources, collecte planifiée |

## Commandes

```bash
npm test                                         # tous les tests
node src/cli.js sources                          # répartition du catalogue
node src/cli.js verify-sources --only ecb-press  # vérifier une ou plusieurs sources
node src/cli.js collect --out data               # collecter (data/ est hors Git)
node src/cli.js fiche templates/fiche-opportunite.example.json
node src/cli.js dca repartir 1000                # allocation privée ~/.ivan-ai-os/finance/allocation.json
```

Node 22, aucune dépendance. L'ancien pilote est conservé sous le tag `pilot-v0`
(voir [docs/MIGRATION.md](docs/MIGRATION.md)).

## Limite de sécurité

Recherche, analyse, rédaction et préparation sont autonomes. Paiement, transaction, contact
d'un tiers, publication et action irréversible exigent le GO d'Ivan
([constitution](constitution/CONSTITUTION.md)).
