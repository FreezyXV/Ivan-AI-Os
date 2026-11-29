---
name: orchestrateur-ia
description: Choisir le bon outil de l'écosystème IA d'Ivan pour chaque tâche et économiser les quotas (Claude, Claude Code, Codex/ChatGPT, Secrétaire OpenClaw sur Telegram, GitHub Actions, Jev). Utiliser quand Ivan demande "qui fait quoi", "comment automatiser", "quel outil", "ça coûte trop de tokens", ou avant de lancer une tâche longue ou récurrente.
metadata:
  version: "3.0.0"
  famille: system
  manager: system
  risque: lecture
  profil: "oui"
  statut: actif
  provenance: "skill claude.ai d'Ivan orchestrateur-ia v1, adapté Ivan-AI-Os 2026-09-29"
---
# Orchestrateur IA

## Qui fait quoi
| Besoin | Outil | Pourquoi |
|---|---|---|
| Router ou trier sur des étiquettes fixes | **Table / règle** (code) | Gratuit, exact, instantané |
| Collecte de la veille mondiale, détection | **Code planifié** (GitHub Actions, `src/cli.js collect`) | Gratuit, sans LLM, Mac éteint possible |
| Filtrer le bruit en volume, seulement là où c'est mesuré utile | **Jev** (optionnel) | Quelques centimes ; jamais une étape obligatoire |
| Code de Jarvis (`src/`, CI, skills) | **Claude Code** | Construit sur une branche courte, fusionnée sous 48 h |
| Relecture des changements qui touchent l'argent ou la sécurité | **Codex** | Second regard ciblé, pas de revue systématique |
| Livrable important, stratégie, document long, analyse | Claude (chat) | Qualité, skills |
| Premier jet, reformulation, image, second avis | ChatGPT | Préserve le quota Claude |
| Interaction en mobilité : boutons, commandes, réception des fiches | Secrétaire OpenClaw (Telegram) | Déjà en place |
| Avocat du diable d'une fiche ou d'un dossier d'actif | Second modèle (ChatGPT) | Erreurs moins corrélées |

## Règles d'économie
1. Cascade : code déterministe → modèle standard → modèle le plus puissant (analyse ou décision à
   fort enjeu) → Ivan pour l'irréversible. Jev seulement là où son apport est mesuré.
2. Une tâche = une conversation ; nouvelle conversation dès que le sujet change.
3. Livrables dans des fichiers, pas recopiés dans le chat ; modifications par remplacement ciblé.
4. Répétitif ou planifié → code planifié ou tâche planifiée, pas une conversation premium.
5. Reprise d'un chantier → skill `passation-session` au lieu de relire l'historique.
6. Deux agents sur un dépôt → skill `revue-croisee` : un bâtit, l'autre relit.

## Confidentialité
Lire la section « Clients et données confidentielles » de `profil.md` (profil privé : à côté
de ce fichier une fois empaqueté, sinon `~/.ivan-ai-os/profil.md` ; jamais dans le dépôt) et appliquer sa règle de routage. À défaut de profil :
aucune donnée client ni finance personnelle hors de la conversation en cours.

## Sortie attendue
Pour une tâche donnée : l'outil recommandé, le prompt ou la commande prête à coller, et
l'estimation de coût (quota ou €).
