# agent-search

> 给 AI agent 用的联网搜索能力路由层——安装一次，让 agent 自己选择正确的搜索 / 抓取工具。

**中文** | [English](README.md)

![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![MCP](https://img.shields.io/badge/MCP-stdio%20%2B%20HTTP-blue)
![Clients](https://img.shields.io/badge/clients-Claude%20Code%20%7C%20Codex%20%7C%20OpenCode-8A2BE2)
![License](https://img.shields.io/badge/license-MIT-green)

## 目录

- [这是什么](#这是什么)
- [快速开始](#快速开始)
- [安装内容](#安装内容)
- [支持的客户端](#支持的客户端)
- [MCP 一览](#mcp-一览)
- [可选工具](#可选工具)
- [仓库结构](#仓库结构)
- [开发](#开发)
- [安全](#安全)
- [许可证](#许可证)

## 这是什么

`agent-search` 是一个面向 AI coding agent 的能力路由层。它不绑定单一搜索服务，而是给 agent 一张路由表：

- 中文通用搜索 → DeepSeek Search
- 英文通用搜索 → Tavily
- 技术文档 → Context7
- 抓网页 → Bright Data / Tavily Extract
- SPA / 登录墙 → ego-browser
- 下载网络错误 → ccproxy
- 结构化站点 / 深度调研 / 全站抓取 → Bright Data scrapers / Tavily Research / Tavily Crawl

仓库包含四部分：

- `strategy-search/` — 路由 skill
- `ccproxy/` — 单命令代理兜底
- `deepseek-search/` — DeepSeek Search API 的本地 MCP server
- `install-prompt.md` — 可复制给 Claude Code / Codex / OpenCode 的自包含安装提示词

## 快速开始

复制下面这段提示词给 AI agent，一键安装配置：

```text
克隆 https://github.com/clearspringxxx/agent-search 项目，按 install-prompt.md 的说明进行安装。
```

安装助手会先扫描环境，再询问要安装哪些 CLI、skills 和 MCP；默认不覆盖已有文件 / 配置。

## 安装内容

| 组件 | 目标位置 | 说明 |
|---|---|---|
| 搜索路由规则 | `~/.claude/CLAUDE.md`、`~/.codex/AGENTS.md`、`~/.config/opencode/AGENTS.md` | 标记追加，不覆盖 |
| `strategy-search` skill | `~/.agents/skills/strategy-search/` | 路由表 + 细则 |
| `ccproxy` skill | `~/.agents/skills/ccproxy/` | 单命令代理兜底 |
| Claude skills junction | `~/.claude/skills` → `~/.agents/skills` | Windows junction / Unix symlink |
| MCP | Claude `~/.claude.json`、Codex `~/.codex/config.toml`、OpenCode `~/.config/opencode/opencode.json` | 可选；已有条目保留 |

## 支持的客户端

| 客户端 | 指令文件 | MCP 配置 |
|---|---|---|
| Claude Code | `~/.claude/CLAUDE.md` | `~/.claude.json` → `mcpServers` |
| Codex | `~/.codex/AGENTS.md` | `~/.codex/config.toml` → `[mcp_servers.*]` |
| OpenCode | `~/.config/opencode/AGENTS.md` | `~/.config/opencode/opencode.json` → `mcp.servers` |

## MCP 一览

| MCP | 类型 | 包 / URL | Key 获取 |
|---|---|---|---|
| `deepseek-search` | stdio | `npx -y deepseek-search-api-mcp@1.0.1` | https://platform.deepseek.com/api_keys |
| `context7` | HTTP | `https://mcp.context7.com/mcp` | https://context7.com/dashboard |
| `tavily` | HTTP | `https://mcp.tavily.com/mcp/?tavilyApiKey=<KEY>` | https://app.tavily.com/home |
| `bright-data` | HTTP | `https://mcp.brightdata.com/mcp?token=<KEY>` | https://brightdata.com/cp/setting/users |

推荐安装全部四个；没有对应 key 的可以跳过。安装助手会在选择后逐个询问 key；可以直接粘贴，也可以跳过、安装后通过环境变量 / 配置文件补。Key 只写入目标配置，不会提交到仓库。

## 可选工具

- **ego-browser** — [github.com/citrolabs/ego-lite](https://github.com/citrolabs/ego-lite) · 安装站：https://lite.ego.app/
- **chrome-devtools** — [github.com/ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp)

安装助手只输出链接，不自动安装。

## 仓库结构

```text
agent-search/
├── AGENTS.md
├── install-prompt.md              # 复制这个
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

## 开发

```bash
# 1. 从当前 skills / AGENTS.md 重新生成安装提示词
node scripts/build-install-prompt.mjs

# 2. 校验 payload、JSON 片段、ccproxy 语法和 URL
node scripts/validate-install-prompt.mjs
```

要求 Node.js >= 18。

## 安全

- 安装前备份所有文件。
- 默认不覆盖已有文件 / MCP 条目。
- 不打印、不记录、不提交 API key。
- 支持 dry-run 模式。
- 完整规则见 `install-prompt.md`。

## 许可证

MIT。见 `package.json` 的 license 声明。
