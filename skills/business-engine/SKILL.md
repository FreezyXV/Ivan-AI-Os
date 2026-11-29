---
name: business-engine
description: Moteur d'opportunités d'Ivan pour sa micro-entreprise, dans n'importe quel secteur et en dehors de son métier. Part d'un phénomène observé dans le monde (macro, société, réglementation, comportements, tech) par la veille Jarvis, puis déroule la chaîne d'effets constat → précédents historiques → projection → comportements → besoins → 3 solutions → transposition en France → test en 7 jours, notée sur 30. Utiliser pour « trouve des opportunités », « qu'est-ce que ce phénomène implique », « rapport du lundi », « idées business », « que se passe-t-il dans le monde et qu'en tirer en France », même sans citer le skill.
compatibility: "claude-code, codex, openclaw"
metadata:
  version: "2.0.0"
  famille: business
  manager: business
  risque: brouillon
  profil: "oui"
  statut: actif
  provenance: "Ivan-AI-Os v2, 2026-11-29 (remplace le registre de signaux v1)"
---
# Business Engine — du phénomène mondial à l'opportunité en France

Sans shell (OpenClaw) : ne lancer aucune commande ; travailler à partir des observations et des
fiches fournies dans le contexte, et le dire si elles manquent.

## Principe
Ivan vit en France. Le monde entier sert à repérer les idées : ce qui se passe ailleurs, ce qui
y marche déjà, ce qui arrive. Chaque idée est ensuite transposée au marché français.
On ne part jamais d'une liste d'idées : toujours d'un phénomène réel, daté et sourcé.

## Procédure
1. **Observer** : lire les observations collectées (`node src/cli.js collect`, ou l'artefact du
   workflow `collect`), toutes zones et toutes couches du catalogue `config/sources.json`.
2. **Repérer un phénomène** : au moins deux signaux concordants venant d'éditeurs distincts, si
   possible de zones différentes. Un titre isolé n'est pas un phénomène.
3. **Dérouler la chaîne d'effets** au format `templates/fiche-opportunite.md` :
   - précédents historiques obligatoires (où, quand, ce que les gens ont fait, qui a gagné) ;
   - trois scénarios et les indicateurs qui confirmeront ou invalideront ;
   - besoins concrets : qui souffre, de quoi, combien ça lui coûte, comment il se débrouille ;
   - exactement trois solutions de formes différentes, avec modèle de revenu et capital ;
   - transposition en France : présence (absent, émergent, installé), adaptation, contraintes
     (réglementation, micro-entreprise, fiscalité).
4. **Contredire** : l'avocat du diable est rédigé par un second modèle, sur la fiche complète.
5. **Noter et valider** : `node src/cli.js fiche fiche.json` contrôle la fiche, calcule le score
   sur 30 et rend le Markdown. Un seul éditeur ou aucune preuve de paiement plafonne à « surveiller ».
6. **Livrer** le lundi trois à cinq fiches couvrant au moins trois secteurs, dont une sur cinq en
   exploration d'un domaine jamais noté. Ivan choisit : Creuser, Surveiller ou Écarter, avec son pari.

## Règles
- Tous les secteurs sont ouverts ; le métier d'Ivan (BA, AMOA, architecture) n'est pas le sujet,
  sauf demande explicite.
- Avantages d'Ivan (langues, compétences) : lire `profil.md` à côté de ce skill, sinon `~/.ivan-ai-os/profil.md`.
- Chaque chiffre vient d'une source datée ; une hypothèse est annoncée comme telle.
- Aucun contact, aucune publication, aucun paiement : le test en 7 jours est préparé, Ivan le lance.
- Aucune promesse de revenu ; la recommandation du score n'est jamais une décision.
