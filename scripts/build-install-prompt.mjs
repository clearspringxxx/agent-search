#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const templatePath = path.join(root, "install-prompt.template.md");
const outputPath = path.join(root, "install-prompt.md");

const payloads = [
  ["{{AGENTS_MD}}", "AGENTS.md"],
  ["{{STRATEGY_SKILL_MD}}", "strategy-search/SKILL.md"],
  ["{{STRATEGY_REFERENCE_MD}}", "strategy-search/reference.md"],
  ["{{CCPROXY_SKILL_MD}}", "ccproxy/SKILL.md"],
  ["{{CCPROXY_MJS}}", "ccproxy/ccproxy.mjs"],
  ["{{CCPROXY_PACKAGE_JSON}}", "ccproxy/package.json"],
];

let output = fs.readFileSync(templatePath, "utf8").replace(/\r\n/g, "\n");

for (const [placeholder, relativePath] of payloads) {
  const absolutePath = path.join(root, relativePath);
  const content = fs
    .readFileSync(absolutePath, "utf8")
    .replace(/\r\n/g, "\n")
    .replace(/\n+$/, "");

  if (content.includes("<<<FILE:") || content.includes("<<<END:")) {
    throw new Error(`Payload collision in ${relativePath}: contains a payload marker`);
  }
  if (!content.trim()) {
    throw new Error(`Payload is empty: ${relativePath}`);
  }

  output = output.split(placeholder).join(content);
}

const unresolved = output.match(/\{\{[A-Z0-9_]+\}\}/g);
if (unresolved) {
  throw new Error(`Unresolved placeholder(s): ${[...new Set(unresolved)].join(", ")}`);
}

const fileMarkers = output.match(/^<<<FILE:/gm)?.length ?? 0;
const endMarkers = output.match(/^<<<END:/gm)?.length ?? 0;

if (fileMarkers !== endMarkers) {
  throw new Error(`Unbalanced payload markers: ${fileMarkers} FILE, ${endMarkers} END`);
}
if (fileMarkers !== payloads.length) {
  throw new Error(`Expected ${payloads.length} payload blocks, found ${fileMarkers}`);
}

fs.writeFileSync(outputPath, output, "utf8");
console.log(`Wrote ${outputPath}`);
console.log(`  bytes: ${Buffer.byteLength(output, "utf8")}`);
console.log(`  payload blocks: ${fileMarkers}`);
