import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { validateSkill } from "../tools/registry.mjs";

const skill = (body, compatibility) => `---\nname: demo\ndescription: Démo de compatibilité pour les tests du registre.\n${compatibility ? `compatibility: "${compatibility}"\n` : ""}metadata:\n  version: "1.0.0"\n  famille: system\n  manager: system\n  risque: lecture\n  profil: "non"\n  statut: actif\n  provenance: "test"\n---\n# Démo\n${body}\n`;

function check(body, compatibility) {
  const root = mkdtempSync(path.join(tmpdir(), "ivan-compat-"));
  try {
    const dir = path.join(root, "demo"); mkdirSync(dir);
    writeFileSync(path.join(dir, "SKILL.md"), skill(body, compatibility));
    return validateSkill(dir).errors;
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test("a skill that runs commands declares where it can run", () => {
  assert.match(check("Lancer `node scripts/x.mjs`.").join(), /declare compatibility/);
  assert.deepEqual(check("Lancer `node scripts/x.mjs`.", "claude-code, codex"), []);
  assert.match(check("Lancer `node scripts/x.mjs`.", "claude-code, openclaw").join(), /Sans shell \(OpenClaw\)/);
  assert.deepEqual(check("Lancer `node scripts/x.mjs`.\nSans shell (OpenClaw) : lire l'outil natif.", "claude-code, openclaw"), []);
  assert.match(check("Texte.", "claude-code, vscode").join(), /compatibility must list/);
  assert.deepEqual(check("Rédiger un texte sans commande."), []);
});
