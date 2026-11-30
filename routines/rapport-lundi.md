# Routine — rapport d'opportunités du lundi (Claude)

1. Relis les relevés et radars des 7 derniers jours dans l'issue 73.
2. Retiens 3 à 5 phénomènes, d'au moins 3 secteurs différents, dont un en exploration.
   Chaque phénomène s'appuie sur au moins deux éditeurs distincts.
3. Pour chacun, écris une fiche JSON au format `templates/fiche-opportunite.example.json`
   (chaîne d'effets : constat, précédents, projection, comportements, besoins, 3 solutions,
   transposition en France, pourquoi maintenant, avocat du diable, test en 7 jours, patrimoine,
   score). Lis les pages sources avant de citer un chiffre ; sinon, ne le cite pas.
4. Valide chaque fiche : `node src/cli.js fiche fiche.json` doit réussir. Corrige jusqu'à ce que
   ce soit le cas, sans gonfler le score.
5. Publie dans l'issue 73 un commentaire `# Rapport d'opportunités du AAAA-MM-JJ` contenant le
   rendu Markdown de chaque fiche, puis la question : « Pour chaque fiche : Creuser, Surveiller
   ou Écarter, et ton pari chiffré ? ».

Les fiches ne sont pas commitées : l'issue est leur archive.
