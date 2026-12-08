import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

const requiredFiles = [
  ".gitignore",
  "README.md",
  "AGENTS.md",
  "docs/plan/master-plan.md",
  "docs/architecture/overview.md",
  "docs/architecture/governance-statechart.md",
  "docs/wiki/Home.md",
  "docs/wiki/_Sidebar.md",
  "docs/wiki/Architecture.md",
  "docs/wiki/Governance-and-Protocol.md",
  "docs/wiki/Evaluation-Protocol.md",
  "docs/wiki/Roadmap-and-Harness.md",
  "scripts/check-harness.mjs",
  "scripts/sync-wiki.ps1",
];

const errors = [];

for (const rel of requiredFiles) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing required file: ${rel}`);
  } else if (fs.statSync(full).size === 0) {
    errors.push(`Required file is empty: ${rel}`);
  }
}

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const forbiddenPatterns = [
  { label: "Windows user directory path", regex: new RegExp("C:[\\\\/]Users[\\\\/]", "i") },
  { label: "macOS user directory path", regex: new RegExp("/Users/[A-Za-z0-9._-]+/") },
  { label: "Private Notion workspace URL", regex: new RegExp("https?://(app\\.)?notion\\.(com|so)/", "i") },
  { label: "GitHub token prefix", regex: new RegExp("\\b(gho|ghp|ghu|ghs)_[A-Za-z0-9]{10,}") },
  { label: "Notion token prefix", regex: new RegExp("\\bntn_[A-Za-z0-9]{10,}") },
  { label: "OpenAI-style secret key", regex: new RegExp("\\bsk-[A-Za-z0-9]{16,}") },
];

const allFiles = walk(root);

for (const file of allFiles) {
  const rel = path.relative(root, file).replace(/\\/g, "/");
  if (/\.(sqlite|db|png|jpg|jpeg|pdf|docx?|xlsx?)$/i.test(rel)) {
    errors.push(`Disallowed binary/data file in public repo: ${rel}`);
    continue;
  }
  const text = fs.readFileSync(file, "utf8");

  if (rel !== "scripts/check-harness.mjs") {
    for (const rule of forbiddenPatterns) {
      if (rule.regex.test(text)) {
        errors.push(`Hygiene violation (${rule.label}) in ${rel}`);
      }
    }
  }

  if (rel.endsWith(".md")) {
    const stripped = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]+`/g, "");
    const linkRegex = /\[[^\]]*\]\(([^)]+)\)/g;
    let match;
    while ((match = linkRegex.exec(stripped)) !== null) {
      const target = match[1].trim().split("#")[0];
      if (!target || /^(https?:|mailto:)/i.test(target)) continue;
      const resolved = path.resolve(path.dirname(file), target);
      if (!fs.existsSync(resolved)) {
        errors.push(`Broken relative link in ${rel}: ${match[1]}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error("Harness check FAILED:");
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(`Harness check PASSED (${allFiles.length} files scanned, 0 hygiene or link errors).`);
