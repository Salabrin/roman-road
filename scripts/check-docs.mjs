// Size and link check for the live documents. Run: node scripts/check-docs.mjs
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Caps in bytes (DECISIONS A8). A document near its cap moves finished history to docs/history/.
const caps = {
  'AGENTS.md': 8000,
  'docs/STATUS.md': 3000,
  'docs/DESIGN.md': 5000,
  'docs/ROADMAP.md': 5000,
  'docs/DECISIONS.md': 10000,
  'docs/WORKFLOW.md': 8000,
  'docs/LEARNINGS.md': 5000,
};

const problems = [];

for (const [file, cap] of Object.entries(caps)) {
  const path = join(root, file);
  if (!existsSync(path)) { problems.push(`${file}: missing`); continue; }
  const size = statSync(path).size;
  const pct = Math.round((size / cap) * 100);
  console.log(`${file}: ${size} of ${cap} bytes (${pct}%)`);
  if (size > cap) problems.push(`${file}: ${size} bytes is over its cap of ${cap}`);
}

function markdownFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === 'artifacts' || name.startsWith('.')) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...markdownFiles(path));
    else if (name.endsWith('.md')) out.push(path);
  }
  return out;
}

let links = 0;
for (const path of markdownFiles(root)) {
  if (path.includes(join('docs', 'reference'))) continue; // source material, not kept current
  const text = readFileSync(path, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const match of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const target = match[1];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    links += 1;
    const file = resolve(dirname(path), target.split('#')[0]);
    if (!existsSync(file)) problems.push(`${path.slice(root.length + 1)}: broken link to ${target}`);
  }
}
console.log(`links checked: ${links}`);

if (problems.length) {
  for (const p of problems) console.error(`FAIL ${p}`);
  process.exit(1);
}
console.log('documents OK');
