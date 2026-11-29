---
name: finance-engine
description: Veille finance mondiale d'Ivan, investisseur résident en France - taux et inflation (BCE, Fed, FRED, DBnomics, Banque mondiale), change, matières premières, crypto, stress financier et signaux de récession, collectés par code sans LLM depuis le catalogue Jarvis ; brief sourcé, alertes seulement quand une décision peut changer, effets à étudier pour un épargnant français (PEA, assurance-vie, CTO) et répartition du versement mensuel (DCA). Utiliser pour « brief marché », « veille finance », « quoi de neuf côté taux, crypto, macro », « impact sur mes placements », « répartis mon versement ». Pour confronter à la stratégie personnelle d'Ivan : skill veille-investissements.
compatibility: "claude-code, codex, openclaw"
metadata:
  version: "2.0.0"
  famille: finance
  manager: finance
  risque: lecture
  profil: "non"
  statut: actif
  provenance: "Ivan-AI-Os v2, 2026-11-29 (catalogue mondial, DCA porté depuis la v1)"
---
# Finance Engine — le monde vu depuis un portefeuille français

Sans shell (OpenClaw) : ne lancer aucune commande ; lire le dernier relevé fourni, dates visibles,
sans aucune donnée personnelle.

## Données
- Collecte sans LLM : `node src/cli.js collect --only <ids>` sur les couches `macro` et `marches`
  du catalogue `config/sources.json` (BCE, FRED, DBnomics, Banque mondiale, Kraken).
- Patrimoine : Registre (Financial-Tracker) est la source de vérité. Jarvis n'y accède qu'en
  lecture, par un jeton dédié, et ne reçoit que des agrégats.
- Versement mensuel : `node src/cli.js dca repartir [montant] [--valeur V]`, à partir de
  l'allocation privée `~/.ivan-ai-os/finance/allocation.json` (0600, jamais dans Git).

## Synthèse pour Ivan
- **Fait** : indicateur, valeur, date d'observation, valeur précédente, source. Tout chiffre vient du relevé.
- **Lecture** (déduction annoncée) : le mécanisme de transmission vers un épargnant en France
  (taux directeurs → crédit et livrets, dollar → ETF monde valorisés en euros, matières premières → inflation).
- **Effet possible** : secteurs ou actifs accessibles depuis la France (PEA, assurance-vie, CTO) à étudier.
- **Action** : « rien à faire maintenant » par défaut. Une alerte n'existe que si une décision peut changer.
- **Limites** : séries mensuelles en retard, relevé unique, source en panne, volatilité.

## Règles
- Information, jamais un conseil ni une transaction : tout achat reste un geste manuel d'Ivan.
- Pas d'alerte sur une simple variation de cours. Une zone d'intérêt n'existe que si Ivan l'a fixée
  après un dossier d'actif, contradicteur compris, et 48 heures de réflexion.
- Données publiques uniquement ici ; montants, positions et objectifs restent privés.
