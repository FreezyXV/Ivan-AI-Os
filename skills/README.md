# Skills

Savoir-faire réutilisable, écrit une fois et lu par Claude Code, Codex, claude.ai et OpenClaw.
Le code exécutable vit dans `src/` ; un skill décrit quand et comment l'utiliser.

| Domaine | Skills |
|---|---|
| Business | `business-engine` |
| Finance | `finance-engine`, `veille-investissements` |
| Engineering | `dev-studio`, `design-original`, `revue-croisee`, `revue-securite-diff` |
| System | `memoire-obsidian`, `system-steward`, `verification-affirmations`, `recherche-sourcee`, `gros-document`, `orchestrateur-ia`, `passation-session` |

## Format

Un dossier par skill : `skills/<nom>/SKILL.md` au format Agent Skills, plus `evals.json`
(3 demandes qui doivent le déclencher, 2 qui doivent en déclencher un autre, le livrable attendu).

| Clé `metadata` | Valeurs |
|---|---|
| `version` | semver |
| `famille` | libellé libre |
| `manager` | `business` `finance` `engineering` `system` |
| `risque` | `lecture` `brouillon` `ecriture-depot` `action-externe` |
| `profil` | `oui` si le skill lit le profil privé `profil.md` |
| `statut` | `actif` `brouillon` |
| `provenance` | origine et date d'adaptation |

Un skill qui lance une commande déclare `compatibility` et, s'il cible OpenClaw (sans shell),
donne une consigne « Sans shell (OpenClaw) ».

## Profil privé

Les données personnelles n'entrent jamais dans le dépôt. Le profil réel est
`~/.ivan-ai-os/profil.md` (mode 600) ; `skills/_profil/` en montre les sections.

## Commandes

```bash
node skills/tools/registry.mjs                                   # valide chaque skill
IVAN_PROFILE_PATH=~/.ivan-ai-os/profil.md node skills/tools/registry.mjs   # + contrôle de fuite de noms privés
node skills/tools/package.mjs [--out DIR] [nom…]                 # paquet claude.ai (profil complet)
node skills/tools/package.mjs --openclaw --out DIR               # paquet OpenClaw (sans clients ni finances)
```

Les paquets vont dans un dossier neuf hors de tout dépôt Git ; les liens sont refusés.
