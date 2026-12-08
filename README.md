# agent-search

> A web-search routing strategy for AI agents — install once, let the agent pick the right search / fetch tool.

[中文](README.zh-CN.md) | **English**

![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![MCP](https://img.shields.io/badge/MCP-stdio%20%2B%20HTTP-blue)
![Clients](https://img.shields.io/badge/clients-Claude%20Code%20%7C%20Codex%20%7C%20OpenCode-8A2BE2)
![License](https://img.shields.io/badge/license-MIT-green)

## Contents

- [What this is](#what-this-is)
- [Quick start](#quick-start)
- [What gets installed](#what-gets-installed)
- [Supported clients](#supported-clients)
- [MCP providers](#mcp-providers)
- [Optional tools](#optional-tools)
- [Repository layout](#repository-layout)
- [Development](#development)
- [Security](#security)
- [License](#license)

## What this is

`agent-search` is a capability-routing layer for AI coding agents. Instead of hardcoding one search provider, it gives the agent a routing table:

- Chinese general search → DeepSeek Search
- English general search → Tavily
- Technical docs → Context7
- Page fetching → Bright Data / Tavily Extract
- SPA / login walls → ego-browser
- Download network failures → ccproxy
- Structured sites / deep research / full-site crawl → Bright Data scrapers / Tavily Research / Tavily Crawl

The repository ships four pieces:

- `strategy-search/` — the routing skill
- `ccproxy/` — a single-command proxy fallback for downloads
- `deepseek-search/` — a local MCP server wrapping DeepSeek's Search API
- `install-prompt.md` — the self-contained installer prompt for Claude Code, Codex, and OpenCode

## Quick start

Copy the prompt below to your AI agent for one-click installation and configuration:

```text
Clone https://github.com/clearspringxxx/agent-search and follow the instructions in install-prompt.md.
```

The installer scans your environment and asks which CLIs, skills, and MCPs to install; existing files and config entries are never overwritten by default.

> The installer prompt is written in Chinese.

## What gets installed

| Component | Target | Notes |
|---|---|---|
| Search routing rules | `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`, `~/.config/opencode/AGENTS.md` | Marker-based append; never overwrites |
| `strategy-search` skill | `~/.agents/skills/strategy-search/` | Routing table + reference |
| `ccproxy` skill | `~/.agents/skills/ccproxy/` | Single-command proxy fallback |
| Claude skills junction | `~/.claude/skills` → `~/.agents/skills` | Windows junction / Unix symlink |
| MCPs | Claude `~/.claude.json`, Codex `~/.codex/config.toml`, OpenCode `~/.config/opencode/opencode.json` | Optional; existing entries preserved |

## Supported clients

| Client | Instructions file | MCP config |
|---|---|---|
| Claude Code | `~/.claude/CLAUDE.md` | `~/.claude.json` → `mcpServers` |
| Codex | `~/.codex/AGENTS.md` | `~/.codex/config.toml` → `[mcp_servers.*]` |
| OpenCode | `~/.config/opencode/AGENTS.md` | `~/.config/opencode/opencode.json` → `mcp.servers` |

## MCP providers

| MCP | Type | Package / URL | Key page |
|---|---|---|---|
| `deepseek-search` | stdio | `npx -y deepseek-search-api-mcp@1.0.1` | https://platform.deepseek.com/api_keys |
| `context7` | HTTP | `https://mcp.context7.com/mcp` | https://context7.com/dashboard |
| `tavily` | HTTP | `https://mcp.tavily.com/mcp/?tavilyApiKey=<KEY>` | https://app.tavily.com/home |
| `bright-data` | HTTP | `https://mcp.brightdata.com/mcp?token=<KEY>` | https://brightdata.com/cp/setting/users |

Recommended: install all four; skip any you don't have a key for. The installer asks for each selected MCP's key separately; you can paste it in the current prompt, or leave it blank and fill it later yourself. Keys are written only to the target config; nothing is committed to this repository.

## Optional tools

- **ego-browser** — [github.com/citrolabs/ego-lite](https://github.com/citrolabs/ego-lite) · install site: https://lite.ego.app/
- **chrome-devtools** — [github.com/ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp)

The installer only prints these links; it does not install them.

## Repository layout

```text
agent-search/
├── AGENTS.md
├── install-prompt.md              # copy this
├── install-prompt.template.md
├── README.md
├── README.zh-CN.md
├── scripts/
│   ├── build-install-prompt.mjs
│   └── validate-install-prompt.mjs
├── strategy-search/
│   ├── SKILL.md
│   └── reference.md
├── ccproxy/
│   ├── SKILL.md
│   ├── ccproxy.mjs
│   └── package.json
└── deepseek-search/
    ├── index.js
    ├── package.json
    ├── package-lock.json
    └── test-client.mjs
```

## Development

```bash
# 1. Rebuild the installer prompt from the current skills / AGENTS.md
node scripts/build-install-prompt.mjs

# 2. Validate payloads, JSON snippets, ccproxy syntax, and URLs
node scripts/validate-install-prompt.mjs
```

Requirements: Node.js >= 18.

## Security

- The installer backs up every file before writing.
- Existing files and MCP entries are never overwritten by default.
- API keys are never printed, logged, or committed.
- The installer supports a dry-run mode.
- See `install-prompt.md` for the full safety rules.

## License

MIT. See `package.json` for the license declaration.
