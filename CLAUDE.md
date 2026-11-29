@AGENTS.md

# Spécificités Claude Code

- Skills du projet liés dans `.claude/skills/` (engineering et system uniquement).
- Valider tout changement de skill avec `node skills/tools/registry.mjs` et `npm test`.
- Claude construit le code de Jarvis ; Codex relit les changements qui touchent l'argent,
  les secrets ou la sécurité.
