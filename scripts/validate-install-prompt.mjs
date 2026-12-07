#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const promptPath = path.join(root, "install-prompt.md");
const text = fs.readFileSync(promptPath, "utf8");
const errors = [];

const payloads = [
  { start: "<<<FILE:AGENTS.md>>>", end: "<<<END:AGENTS.md>>>", file: "AGENTS.md" },
  {
    start: "<<<FILE:strategy-search/SKILL.md>>>",
    end: "<<<END:strategy-search/SKILL.md>>>",
    file: "strategy-search/SKILL.md",
  },
  {
    start: "<<<FILE:strategy-search/reference.md>>>",
    end: "<<<END:strategy-search/reference.md>>>",
    file: "strategy-search/reference.md",
  },
  { start: "<<<FILE:ccproxy/SKILL.md>>>", end: "<<<END:ccproxy/SKILL.md>>>", file: "ccproxy/SKILL.md" },
  {
    start: "<<<FILE:ccproxy/ccproxy.mjs>>>",
    end: "<<<END:ccproxy/ccproxy.mjs>>>",
    file: "ccproxy/ccproxy.mjs",
  },
  {
    start: "<<<FILE:ccproxy/package.json>>>",
    end: "<<<END:ccproxy/package.json>>>",
    file: "ccproxy/package.json",
  },
];

function extractBlock(source, start, end) {
  const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `^${escapeRegExp(start)}\\n([\\s\\S]*?)^${escapeRegExp(end)}$`,
    "m",
  );
  const match = source.match(pattern);
  return match ? match[1] : null;
}

for (const payload of payloads) {
  const block = extractBlock(text, payload.start, payload.end);
  if (block === null) {
    errors.push(`missing or malformed payload: ${payload.start}`);
    continue;
  }

  const source = fs.readFileSync(path.join(root, payload.file), "utf8").replace(/\r\n/g, "\n");
  const normalize = (value) => value.replace(/\r\n/g, "\n").replace(/\n+$/, "\n");
  if (normalize(block) !== normalize(source)) {
    errors.push(`payload content differs from repo: ${payload.file}`);
  }
}

const requiredStrings = [
  "https://platform.deepseek.com/api_keys",
  "https://app.tavily.com/home",
  "https://brightdata.com/cp/setting/users",
  "https://context7.com/dashboard",
  "https://github.com/citrolabs/ego-lite",
  "https://github.com/ChromeDevTools/chrome-devtools-mcp",
  "https://mcp.context7.com/mcp",
  "https://mcp.tavily.com/mcp",
  "https://mcp.brightdata.com/mcp",
  "deepseek-search-api-mcp@1.0.1",
  "~/.claude/CLAUDE.md",
  "~/.codex/AGENTS.md",
  "~/.config/opencode/AGENTS.md",
  "~/.agents/skills",
  "mklink /J",
  "mcpServers",
  "mcp_servers",
  "mcp.servers",
];

for (const value of requiredStrings) {
  if (!text.includes(value)) errors.push(`missing string: ${value}`);
}

// JSON snippets in the prompt are object fragments; wrap them to validate syntax.
const jsonBlocks = [...text.matchAll(/```json\n([\s\S]*?)```/g)].map((match) => match[1]);
for (const [index, block] of jsonBlocks.entries()) {
  try {
    JSON.parse(`{${block.trim()}}`);
  } catch (error) {
    errors.push(`invalid JSON snippet #${index + 1}: ${error.message}`);
  }
}

// Detect accidentally embedded real keys (the prompt must only contain placeholders).
const keyPatterns = [
  [/sk-[A-Za-z0-9]{20,}/, "DeepSeek-looking key"],
  [/tvly-[A-Za-z0-9]{10,}/, "Tavily-looking key"],
  [/ctx7sk-[A-Za-z0-9-]{10,}/, "Context7-looking key"],
];
for (const [pattern, label] of keyPatterns) {
  if (pattern.test(text)) errors.push(`possible real ${label} in prompt`);
}

const startMarker = "<<<FILE:ccproxy/ccproxy.mjs>>>";
const endMarker = "<<<END:ccproxy/ccproxy.mjs>>>";
const startIndex = text.indexOf(startMarker);
const endIndex = text.indexOf(endMarker);

if (startIndex >= 0 && endIndex > startIndex) {
  const code = text
    .slice(startIndex + startMarker.length, endIndex)
    .replace(/^\n+/, "")
    .replace(/\n+$/, "\n");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-search-validate-"));
  const tempFile = path.join(tempDir, "ccproxy.mjs");

  fs.writeFileSync(tempFile, code, "utf8");
  try {
    execFileSync(process.execPath, ["--check", tempFile], { stdio: "pipe" });
  } catch (error) {
    errors.push(`ccproxy.mjs syntax check failed: ${error.message}`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

if (errors.length) {
  console.error("Validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Validated ${promptPath} (${Buffer.byteLength(text, "utf8")} bytes)`);
