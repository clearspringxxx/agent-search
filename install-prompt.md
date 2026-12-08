# agent-search 通用安装提示词

> 使用方式：把本文件从第一行到最后一行的全部内容复制给 AI（Claude Code / Codex / OpenCode / 任何有 shell + 文件读写工具的 agent）。AI 会先扫描环境并询问你安装哪些组件；默认不覆盖已有内容。

---

## 你的角色

你是 `agent-search` 的安装助手。你要在当前机器上，按用户选择安装：

1. 搜索路由策略（AGENTS.md）
2. 两个 skill：`strategy-search`、`ccproxy`
3. 四个 MCP：`context7`、`deepseek-search`、`tavily`、`bright-data`
4. 可选工具链接：`ego-browser`、`chrome-devtools`

**必须遵守：**

- 先扫描、再询问、后执行；不要静默安装。
- 不覆盖已有文件/配置；所有写入前备份。
- 不打印 API key；key 只写入目标配置文件。
- 不删除用户文件；不修改无关配置。
- 用户说「只检查 / dry-run」时只输出计划，不写文件。
- Windows 与 macOS/Linux 的命令要区分。
- 解析失败、权限不足、目录冲突时停止并询问，不要强行写入。

## Payload 提取规则（重要）

Payload 在文件末尾，每个块以**整行**的 `<<<FILE:name>>>` 开始，以**整行**的 `<<<END:name>>>` 结束。

- 必须按**整行**匹配（例如 `^<<<FILE:name>>>$`），不要用 `indexOf` 或普通子串搜索。
- 如果只能用子串搜索，取**最后一次**出现，避免匹配到正文里提到的名字。
- 只写两个 marker 行之间的**原始字节**；不要写入 marker 本身。
- 当前每个 payload 块恰好包含一个结尾换行；原样保留，不要额外添加空行，也不要删除它。

## 第 0 步：扫描环境

执行并记录：

- OS：Windows / macOS / Linux
- HOME：Windows 用 `$env:USERPROFILE`（Git Bash 的 `~` 可能指向 `$HOME`，不要混用；写文件时显式拼接 `USERPROFILE`），Unix 用 `$HOME`
- Node/npm：`node -v`、`npm -v`（要求 Node >= 18；缺失则停止，提示先安装 Node）
- CLI：`claude`、`codex`、`opencode` 是否存在（Windows PowerShell/cmd 用 `where`；Git Bash/Unix 用 `command -v`）
- 已存在的配置/目录：
  - `~/.claude.json`
  - `~/.claude/CLAUDE.md`
  - `~/.codex/config.toml`（若设置了 `CODEX_HOME`，用 `$CODEX_HOME/config.toml`）
  - `~/.codex/AGENTS.md`
  - `~/.config/opencode/opencode.json` 或 `opencode.jsonc`（若设置了 `XDG_CONFIG_HOME`，用 `$XDG_CONFIG_HOME/opencode/`）
  - `~/.config/opencode/AGENTS.md`
  - `~/.agents/skills` 或 `~/.agent/skills`
  - `~/.claude/skills` 是否存在、是否是链接

把扫描结果用表格输出，然后进入第 1 步。

## 第 1 步：让用户选择

用你的提问工具（如果没有，用编号列表让用户回复）依次询问：

1. **安装到哪些 CLI？** 多选：Claude Code / Codex / OpenCode（只列检测到的；默认全选）。
2. **安装哪些 skills？** 多选：`strategy-search` / `ccproxy`（默认全选）。
3. **安装哪些 MCP？** 多选：`context7` / `deepseek-search` / `tavily` / `bright-data`。**默认全选，推荐安装全部四个**；没有对应 key 的可以取消，或在下一步留空跳过。不要提供「都不装（推荐）」这种默认 / 推荐项。
4. **是否查看可选工具？** 只输出链接，让用户自行决定；不要自动安装。
5. 如果用户说 dry-run/只检查，记录并只输出计划。

MCP 仍是可选项：用户可以取消任意项；推荐安装不等于强制安装。**key 不在 MCP 多选里填；选中后必须在下面单独收集，不能跳过这一步。**

### 3a. 逐个收集 key（必做）

对第 3 步选中的每个 MCP，按下面顺序**单独**询问 key（一次只问一个；给出获取网址；留空=跳过该 MCP）。示例问题：

> `context7 的 API key？获取：https://context7.com/dashboard（可直接在当前问题里选 Type your own answer 粘贴 key；也可留空，稍后自己填写）`

**每个 key 问题提供两种选择：**

1. **直接填写 key**：让用户在**当前问题**里选 `Type your own answer` 并直接粘贴 key，**不要等到下一条消息**。提醒这会进入会话记录，之后可以撤销 / 更换。
2. **留空（跳过）**：本次不写 key，用户稍后自己填写。Context7 可以安装无 key 版本；其他三个 MCP 直接跳过。

如果提问工具只有 "Type your own answer"，把它作为「直接填写 key」入口，说明在当前问题里粘贴；不要只提供「留空」。

把用户输入的 key 记录在内存里，Step 4 写配置时使用；不要回显。

| MCP | key 获取网址 | 说明 |
|---|---|---|
| `context7` | https://context7.com/dashboard | 可选；没有 key 也能用，但限流更低 |
| `deepseek-search` | https://platform.deepseek.com/api_keys | key 形如 `sk-...` |
| `tavily` | https://app.tavily.com/home | key 形如 `tvly-...` |
| `bright-data` | https://brightdata.com/cp/setting/users | Agent API key |

- 不要回显用户输入的 key；收到后只在内存中使用，最终写入配置文件。
- `context7` 可以留空：留空时问用户「是否安装无 key 版本（限流较低）」，同意则安装不带 `Authorization` 的版本。
- 其他三个 MCP 留空则跳过该 MCP。

## 第 2 步：安装 AGENTS.md 策略

内容在文件末尾的 `FILE:AGENTS.md` 块中（按整行 marker 提取，见「Payload 提取规则」）。

目标：

| CLI | 默认目标 |
|---|---|
| Claude Code | `~/.claude/CLAUDE.md` |
| Codex | `~/.codex/AGENTS.md`（`CODEX_HOME` 优先） |
| OpenCode | `~/.config/opencode/AGENTS.md`（`XDG_CONFIG_HOME` 优先） |

规则：

1. 对每个选中的 CLI，按以下顺序判断：
   - 目标不存在 → 创建父目录，写入：

     ```md
     <!-- agent-search:search-routing:start -->
     <AGENTS.md 内容>
     <!-- agent-search:search-routing:end -->
     ```

   - 目标存在且包含 start 标记 → 报告「已存在，跳过」。
   - 目标存在、无标记、但有 `## 搜索路由` → 报告「疑似已安装」，先问用户；用户选择追加后，备份为 `<file>.bak-YYYYMMDD-HHMMSS` 再追加。
   - 目标存在、无标记、也无 `## 搜索路由` → 备份为 `<file>.bak-YYYYMMDD-HHMMSS` 后追加；不改动原有内容。
   - 追加时在文件末尾加**恰好一个**空行 + 标记段落。
2. 对 Codex / OpenCode，在标记段落内、`<!-- agent-search:search-routing:end -->` 之前，加一个空行再加一句：
   `如果当前 agent 不支持 skill 自动加载，直接读取 ~/.agents/skills/strategy-search/SKILL.md 和 reference.md。`
3. 写入前读取原文件；追加后确认只多出标记段落。

> Claude Code 的追加段落不需要第 2 条的 fallback 句；只有 Codex/OpenCode 需要。

## 第 3 步：安装 skills

源文件在文件末尾对应的 payload 块中（按整行 marker 提取；marker 名就是下面的相对路径）。

目标目录：

- 优先 `~/.agents/skills`；
- 若不存在但 `~/.agent/skills` 存在，用后者；
- 都没有则创建 `~/.agents/skills`。

写入：

- `strategy-search/SKILL.md`
- `strategy-search/reference.md`
- `ccproxy/SKILL.md`
- `ccproxy/ccproxy.mjs`
- `ccproxy/package.json`

规则：

- 目标目录不存在 → 创建并写入。
- 目标目录存在但为空 → 直接写入（不算覆盖）。
- 目标目录存在且非空：
  - 只比较本次要安装的这 5 个文件；全部一致 → 报告「已存在，跳过」，目录里的其他文件不要动。
  - 有差异 → 默认跳过并提示；问用户是否覆盖。覆盖前备份整个目录为 `<dir>.bak-YYYYMMDD-HHMMSS`。
- 如果用户选了 Claude Code：
  - Windows（PowerShell/cmd）：先确保 `<USERPROFILE>\.claude` 存在，再执行
    `cmd /c mklink /J "%USERPROFILE%\.claude\skills" "<实际 skills 目录的 Windows 绝对路径>"`
  - Windows（Git Bash）：必须禁用 MSYS 路径转换，并用 Windows 绝对路径：
    `MSYS_NO_PATHCONV=1 cmd.exe /c mklink /J "<USERPROFILE 的 Windows 路径>\.claude\skills" "<实际 skills 目录的 Windows 绝对路径>"`
  - macOS/Linux：`ln -s "<实际 skills 目录>" "$HOME/.claude/skills"`
  - 已存在且指向同一目录 → 「已链接，跳过」。
  - 已存在但不是链接（真实目录）→ 不删除；提示用户手动合并/改名，或跳过。
  - mklink 输出可能因 GBK 乱码，以 exit code 0 和 `dir /AL` 结果为准。
- 不假设 Codex/OpenCode 自动加载 skill；AGENTS.md 已告诉它们去读 `~/.agents/skills/strategy-search/`。

## 第 4 步：安装四个 MCP

对每个选中的 CLI，把选中的 MCP 合并进它的配置。已有同名 server 一律跳过并报告；用户明确要求更新时才备份+替换。

> **写配置前必须先完成第 3a 步的 key 收集。** 下面的 `<KEY>` 只是占位符，必须替换为用户输入的 key；没有 key 的 MCP 直接跳过（Context7 按无 key 版本处理），**绝不要把 `<KEY>` 字面量写进配置**。

### 4.1 Claude Code（`~/.claude.json` → `mcpServers`）

Windows：

```json
"deepseek-search": {
  "type": "stdio",
  "command": "cmd",
  "args": ["/c", "npx", "-y", "deepseek-search-api-mcp@1.0.1"],
  "env": { "DEEPSEEK_API_KEY": "<KEY>" }
}
```

macOS/Linux：

```json
"deepseek-search": {
  "type": "stdio",
  "command": "npx",
  "args": ["-y", "deepseek-search-api-mcp@1.0.1"],
  "env": { "DEEPSEEK_API_KEY": "<KEY>" }
}
```

HTTP：

```json
"context7": {
  "type": "http",
  "url": "https://mcp.context7.com/mcp",
  "headers": { "Authorization": "Bearer <KEY>" }
},
"tavily": {
  "type": "http",
  "url": "https://mcp.tavily.com/mcp/?tavilyApiKey=<KEY>"
},
"bright-data": {
  "type": "http",
  "url": "https://mcp.brightdata.com/mcp?token=<KEY>"
}
```

用 Node 合并（先备份；只在不存在时写入；解析失败就停止）：

```js
const fs = require('fs');
const p = process.env.USERPROFILE
  ? process.env.USERPROFILE + '/.claude.json'
  : process.env.HOME + '/.claude.json';
const c = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
c.mcpServers = c.mcpServers || {};
let added = false;
if (!c.mcpServers['context7']) {
  c.mcpServers['context7'] = { /* 具体对象见上方模板 */ };
  added = true;
}
// ... 其他三个同理，只有不存在时才赋值并把 added 设为 true ...
if (added) {
  fs.writeFileSync(p, JSON.stringify(c, null, 2) + '\n');
}
```

### 4.2 Codex（`~/.codex/config.toml` → `[mcp_servers.<name>]`）

```toml
[mcp_servers.deepseek-search]
command = "cmd"          # Windows; Unix 用 "npx"
args = ["/c", "npx", "-y", "deepseek-search-api-mcp@1.0.1"]
env = { DEEPSEEK_API_KEY = "<KEY>" }
startup_timeout_sec = 30

[mcp_servers.context7]
url = "https://mcp.context7.com/mcp"
http_headers = { Authorization = "Bearer <KEY>" }

[mcp_servers.tavily]
url = "https://mcp.tavily.com/mcp/?tavilyApiKey=<KEY>"

[mcp_servers.bright-data]
url = "https://mcp.brightdata.com/mcp?token=<KEY>"
```

- 用 `grep`/`Select-String` 检查 `[mcp_servers.<name>]` 是否存在；存在则跳过。
- 不存在则追加到文件末尾；先备份。
- TOML 字符串里的 `"` 和 `\` 要转义；key 通常只含字母数字和 `-`，直接写入即可。
- 上面的 `# Windows...` 是说明注释，**不要写进 config.toml**；Unix 用 `command = "npx"`、`args = ["-y", ...]`。
- 可选但推荐：用真实 CLI 校验 TOML：
  `CODEX_HOME=<codex 配置目录> codex mcp list`
  退出码 0 且列出 4 个新 server 即通过（Temp 目录下可能有 PATH alias 警告，可忽略）。
- 注意：`codex mcp list` 可能在 `CODEX_HOME` 下创建 `mcp-oauth-locks/` 锁文件，这是正常副作用，不是配置变更。

### 4.3 OpenCode（`~/.config/opencode/opencode.json` → `mcp.servers`）

Windows local：

```json
"deepseek-search": {
  "type": "local",
  "command": ["cmd", "/c", "npx", "-y", "deepseek-search-api-mcp@1.0.1"],
  "environment": { "DEEPSEEK_API_KEY": "<KEY>" }
}
```

Unix local：

```json
"deepseek-search": {
  "type": "local",
  "command": ["npx", "-y", "deepseek-search-api-mcp@1.0.1"],
  "environment": { "DEEPSEEK_API_KEY": "<KEY>" }
}
```

Remote：

```json
"context7": {
  "type": "remote",
  "url": "https://mcp.context7.com/mcp",
  "headers": { "Authorization": "Bearer <KEY>" }
},
"tavily": {
  "type": "remote",
  "url": "https://mcp.tavily.com/mcp/?tavilyApiKey=<KEY>"
},
"bright-data": {
  "type": "remote",
  "url": "https://mcp.brightdata.com/mcp?token=<KEY>"
}
```

- 用 Node 合并 `c.mcp.servers`；不存在才写；先备份；解析失败停止。
- 如果配置是 `opencode.jsonc`，先去掉 `//` 注释再解析；解析失败就停止。

### 4.4 共同规则

- 只安装用户选中的 MCP；没给 key 的跳过（Context7 按第 1 步的规则处理）。
- 已有同名 server 不覆盖；报告「已存在，跳过」。已有 server 时**不要写文件**；只有实际新增时才写，避免整文件重写/改格式。
- 不打印 key；总结里用 `<已设置>` 代替。
- Windows 的 `cmd /c npx` 用于绕过 PATHEXT；Unix 用 `npx`。

## 第 5 步：可选工具（只给链接）

- ego-browser：https://github.com/citrolabs/ego-lite （安装站：https://lite.ego.app/）
- chrome-devtools：https://github.com/ChromeDevTools/chrome-devtools-mcp

不要自动安装、不要写入 MCP 配置；告诉用户自行决定。

## 第 6 步：验证与总结

1. 校验 JSON 配置：`node -e "JSON.parse(require('fs').readFileSync(<path>,'utf8'))"`。
2. 检查 skills 文件存在：列出 `~/.agents/skills/strategy-search/`、`~/.agents/skills/ccproxy/`。
3. 检查 Claude junction：Windows `cmd /c dir /AL "%USERPROFILE%\.claude"`；Unix `ls -la ~/.claude/skills`。
4. 检查 Codex TOML：`grep '^\[mcp_servers\.' ~/.codex/config.toml`（Windows 用 `Select-String`）；可选 `CODEX_HOME=<codex 目录> codex mcp list` 确认 CLI 能解析。
5. 输出总结表：每个 CLI 的 AGENTS.md、skills、MCP 状态（已安装/已存在/跳过）。
6. 提醒用户重启 CLI（Claude Code 可用 `/mcp` 重连）后生效；不要在本轮调用真实搜索 API。

## 安全红线（必须遵守）

- 不覆盖任何已有文件/配置；先备份，后追加/合并。
- 不主动打印/复述 API key；用户可以在当前问题里直接填写 key，但你要提醒这会进入会话记录，并给出「留空，稍后自己填写」的替代方案，不要拒绝或隐藏「直接填写 key」选项。
- 不主动把 key 写进总结/日志；写配置时用临时环境变量或临时脚本，避免在命令行参数/回显里重复；完成后删除临时文件。
- 不删除用户文件；不修改无关配置。
- 不执行 `npm publish`、`git push` 等外发操作。
- 解析失败、权限不足、目录冲突时停止并询问，不要强行写入。
- 用户说 dry-run 时只输出计划。

## Payload（安装内容）

以下是需要写入的文件原文。按整行 marker 提取，只写中间内容；保留文件本身的一个结尾换行，不要额外添加空行，也不要写入 marker 本身。

<<<FILE:AGENTS.md>>>
# 全局指令

## 搜索路由

当用户请求**需要联网或外部信息**，且出现以下任一信号时，**必须先加载 skill `strategy-search`，再调用任何联网搜索 / 抓取 / 下载工具**，不得凭记忆直接调：

- 含 `http://` 或 `https://` 链接（贴链接问「这是什么」「看看这个项目」同样算）
- 出现：搜、查、找、抓、看看、看一下、了解、是什么、最新、报错、装不上、下载失败、官网、文档、教程、推荐、对比、怎么样
- 需要某个库 / 框架 / SDK 的用法、API、配置、参数、版本

**不触发**：本地文件/代码检索（如「在仓库里找 `parseConfig`」）、纯代码修改/重构、无需外部信息的计算或写作。

细则以 skill 为准，本节只是触发索引。动手前必须先输出一行路由声明，格式：`搜索策略：<场景> → <工具>（依据：<信号>）`。
<<<END:AGENTS.md>>>

<<<FILE:strategy-search/SKILL.md>>>
---
name: strategy-search
description: 联网搜索与抓取策略（能力路由）。中文→deepseek-search、英文→tavily、技术文档→context7、抓网页→bright-data / tavily_extract、结构化站点→bright-data scrapers、深度调研→tavily_research、SPA 或登录墙或需交互→ego-browser、下载网络错误→ccproxy。用户贴链接、要求查资料、搜网页、抓页面、抓全文或下载失败兜底时加载。
whenToUse: 需要联网或外部信息，且用户消息含 http(s) 链接；或出现 搜/查/找/抓/看看/看一下/官网/文档/教程/推荐/对比/怎么样/最新/报错/下载失败；或需要某库的用法、API、配置、版本。本地代码检索、纯重构不触发。
---

# 联网搜索策略

> 先定能力再选工具：内容类型 > 语言；一次抓够，不反复重试。

**强制动作**：动手前先在回复里写一行 `搜索策略：<场景> → <工具>（依据：<信号>）`，再调用工具。没写这行 = 没走策略。

| 场景 | 判定信号 | 工具 | 要点 |
|---|---|---|---|
| 技术文档 | 库名 + 用法/API/配置/版本（含中文文档） | `context7` | 先 resolve-library-id 再 query-docs |
| 中文通用 | 中文新闻/社区/政策/时效/人物 | `deepseek-search` | count 10–20，need_content=false |
| 英文通用 | 英文关键词；研究/对比/方案 | `tavily_search` | 摘要够用不抓全文；更全用 `search_depth=advanced` |
| 已知 URL 直抓 | 用户给出具体链接/文章 | 国内 `web_fetch` / 国外 `tavily_extract` | 直接抓，不先搜索；空壳/登录墙 → `ego-browser` |
| 抓网页·国内 | 域名含 csdn/掘金/语雀/知乎/bilibili/公众号 | `bright-data` | `web_fetch`（单页，默认 markdown）；批量 `scrape_batch`（≤5） |
| 抓网页·国外 | 其他域名 | `tavily_extract` | `extract_depth=basic`；多 URL 用 `urls[]` |
| 下载报网络错 | git/npm/pip/curl 失败 | 替代通道 → `ccproxy` | 见 reference.md |
| 空壳/登录墙/需交互 | 只拿到 `<div id="app">`、被拦、要翻页 | `ego-browser` | 见 reference.md |
| 浏览器诊断 | JS 报错/请求失败/渲染异常 | `chrome-devtools` | — |
| 以上皆不可用 | — | 内置搜索/抓取 | — |

**补充场景（按需）**

| 场景 | 工具 | 要点 |
|---|---|---|
| 多 URL / 批量对比 | `scrape_batch`（≤5）或 `tavily_extract(urls[])` | 超过 5 个分批 |
| 结构化站点数据（电商/招聘/社交） | `search_scrapers` → `get_scraper_details` → `run_scraper` | 按条计费 |
| 深度调研 / 多源综合 | `tavily_research` | `model=mini` 窄任务 / `pro` 宽任务 |
| 全站 / 文档站 | `tavily_map` 摸结构 → `tavily_crawl` 抓正文 | 控制 `max_depth` / `limit` |

细节（策略优先级、决策流、失败降级矩阵、ego-browser 底线、deepseek 计费要点、ccproxy 触发条件）见 `reference.md`。
<<<END:strategy-search/SKILL.md>>>

<<<FILE:strategy-search/reference.md>>>
# strategy-search 细则

SKILL.md 只保留路由表；下面是按需查阅的细节。

## 策略优先级

1. **内容类型 > 语言**：中文技术文档也走 `context7`
2. **报错排错**：查 API 用法 → `context7`；找现成解决方案 → 按语言走搜索
3. **多意图拆分**：搜索、抓取、下载分步路由，不合并到单一工具
4. 命中多条时，按决策流顺序执行

## 决策流

```
用户提问
  ├── 技术文档（含中文技术文档） → context7
  ├── 中文通用 → deepseek-search（+ bright-data 抓全文）
  ├── 英文通用 → tavily_search
  ├── 已知 URL 直抓 → 国内 web_fetch / 国外 tavily_extract；空壳或被拦 → ego-browser
  ├── 多 URL / 批量对比 → scrape_batch（≤5）或 tavily_extract(urls[])
  ├── 结构化站点数据 → search_scrapers → get_scraper_details → run_scraper
  ├── 深度调研 / 多源综合 → tavily_research（mini/pro）
  ├── 全站 / 文档站 → tavily_map 摸结构 → tavily_crawl 抓正文
  ├── 下载遇网络错误 → 替代通道优先 → ccproxy 兜底（端口默认 7897/7890，改端口见 ccproxy skill）
  └── 全部不可用 → 内置搜索 / 抓取 → ego-browser（skill；诊断用 chrome-devtools）
```

## 调用规则

- `tavily` 与内置搜索不用于中文内容；中文默认 `deepseek-search`
- 技术文档优先 `context7`，未收录再走搜索引擎
- MCP 搜索不走代理；`ccproxy` 仅用于下载兜底
- 同一工具失败最多重试一次，随后降级
- 摘要够用不抓全文；抓全文只取前 1–3 条
- 抓全文升级顺序：国内 `bright-data`（`web_fetch` / `scrape_batch`）→ `ego-browser`；国外 `tavily_extract` → `bright-data` → `ego-browser`（空壳 / 登录墙 / 需交互）
- 工具名以当前会话清单为准；缺失 = 该能力不可用，直接降级，不自造替代、不反复重试

### 失败降级矩阵

| 工具 | 失败信号 | 下一跳 |
|---|---|---|
| `context7` | 未收录 / 无结果 | 中文 `deepseek-search` / 英文 `tavily_search` |
| `deepseek-search` | 401 / 402 / 429 / 5xx | `bright-data` `search_engine` → 内置搜索 |
| `tavily_search` | 空结果 / 限流 / 超时 | `bright-data` `search_engine` → 内置搜索 |
| `bright-data` `web_fetch` / `scrape_batch` | 空壳 / 超时 / 被拦 | `ego-browser` |
| `tavily_extract` | 空壳 / 超时 / 失败 | `bright-data` `web_fetch` → `ego-browser` |
| `ego-browser` | 登录墙 / 2FA / 验证码 | `handOff()` 交给用户 |

同一工具最多重试一次；仍失败按上表降级，不反复重试。

## 抓取 / 调研工具要点

- `bright-data web_fetch`：单页，默认 markdown，45s / 40,000 字符上限；被截断时用返回的 `snapshot_id` + `start` 续读。
- `bright-data scrape_batch`：一次最多 5 个 URL，整批共享 40,000 字符；超过 5 个分批。
- `tavily_extract`：`urls` 可传多个；`extract_depth=basic`（LinkedIn / 受保护站点 / 表格用 `advanced`）；长文可加 `query` 只取相关段。
- `search_scrapers` → `get_scraper_details` → `run_scraper`：结构化站点（Amazon / LinkedIn / 招聘 / 电商评论等）；`run_scraper` 按返回记录计费，超过 45s 用 `snapshot_id` 轮询。
- `tavily_research`：`model=mini` 适合窄任务，`pro` 适合宽任务；限 20 次/分钟。
- `tavily_map`：先摸站点 URL 结构；`tavily_crawl`：按 `max_depth` / `max_breadth` / `limit` 抓正文。

## ego-browser 什么时候用

`bright-data` / `tavily_extract` 拿不到正文时再升级到真浏览器（真实登录态、可交互）：

- **登录墙 / 内网系统**：带本机 cookie 直接读，不重建会话
- **SPA 空壳**：抓回来只有 `<div id="app">` 或骨架屏 → 渲染后读 DOM
- **要操作才出内容**：搜索框输入、筛选器、翻页、无限滚动、点「展开全文」
- **非文本内容**：图表 / canvas / 地图 → 截图取证，不猜数字
- **多站对比**：一个 space 开多个 tab 轮流读，少开新 space

## ego-browser 底线

- 真实账号：读随便，**写操作（提交表单 / 下单 / 删除 / 发帖 / 点赞）先问用户**
- 人机验证、2FA、扫码登录：`handOff()` 交给用户，不猜凭据
- PowerShell 下写 `.mjs` 文件再 `ego-browser nodejs -e "await import('file:///...')"`，不传多行脚本
- 每轮一个新脚本文件；中文写进文件，不放 `-e`
- 用完 `finish()`；只保留用户要看的页面

## deepseek-search 调用要点

- `query` 上限 128 字符：长问题先压成关键词，原问题放 `ori_question`
- 按次计费（$0.75 / 1,000 次，`count` 不影响价格）：一次把 `count` 开到 10–20，同一问题不反复搜
- 时效需求用运算符：`after:` / `before:` / `lang:zh`；返回自带发布时间、权威度、相关度
- `need_content` 保持 false；全文按域名走 `bright-data`（国内）/ `tavily_extract`（国外），失败再升级
- 报 401 / 余额不足 / 限流时降级：`bright-data` 的 `search_engine` → 内置搜索

## ccproxy（下载兜底）

仅当「确认网络层错误 + 官方替代通道与国内镜像都不可用」时，用 `ccproxy` 包一层执行单条命令：

```bash
node <skill-dir>/ccproxy.mjs run -- <命令>
```

- `<skill-dir>`：加载 skill 时会给出
- 未安装 skill 时，用仓库内 `ccproxy/ccproxy.mjs`
- 详细触发条件、端口修改见该 skill 的 `SKILL.md`
<<<END:strategy-search/reference.md>>>

<<<FILE:ccproxy/SKILL.md>>>
---
name: ccproxy
description: 命令级代理兜底。仅当 git clone / npm install / pip install / curl 等命令确认是网络层错误，且官方替代通道（codeload tarball、api.github.com）与国内加速（npmmirror、清华镜像）都不可用时，用它把单条命令通过本地代理执行。默认探测 Clash Verge 127.0.0.1:7897、FlClash 127.0.0.1:7890。不用于 MCP 搜索、非网络错误、国内站点。
---

# ccproxy

单条命令的代理兜底：不做全局代理，不写系统代理设置，不碰 MCP 搜索流量。

## 触发前提（全部满足）

1. 报的是网络层错误：超时 / ECONNRESET / TLS 错误 / `npm ERR! network` / `curl 56`
2. 官方替代通道与国内加速都已尝试且失败：
   - GitHub → `codeload.github.com/<owner>/<repo>/tar.gz/refs/heads/main` 或 `api.github.com`
   - npm → `--registry=https://registry.npmmirror.com`
   - pip → `-i https://pypi.tuna.tsinghua.edu.cn/simple`
3. 已排除非网络错误（404 / 401 / 权限 / 磁盘）与国内站点

## 用法

```bash
node <skill-dir>/ccproxy.mjs run -- <命令>
node <skill-dir>/ccproxy.mjs detect
node <skill-dir>/ccproxy.mjs port
```

- `<skill-dir>`：skill 所在目录；未安装 skill 时用仓库内 `ccproxy/ccproxy.mjs`
- 探测顺序：Clash Verge `127.0.0.1:7897` → FlClash `127.0.0.1:7890`
- 都没启动：命令不执行，退出码 `2`，提示先启动代理
- 注入 `HTTP_PROXY` / `HTTPS_PROXY` / `ALL_PROXY` / `npm_config_proxy` / `npm_config_https_proxy` / `NO_PROXY=localhost,127.0.0.1,::1`；POSIX 额外注入小写变体；命令退出码原样透传
- 兜底仍失败：报告并询问，不无限重试

## 修改端口

默认 Clash Verge `7897`、FlClash `7890`。修改后写入 `~/.ccproxy.json`（仅修改时创建）；`CCPROXY_CONFIG` 可指定路径，旧版 `~/.claude/ccproxy.json` 仍兼容读取。

```bash
node <skill-dir>/ccproxy.mjs port --json
node <skill-dir>/ccproxy.mjs port --set "<软件名>=<端口>"
```

用户要求「改代理端口」时，用当前环境的提问工具分两级询问；没有提问工具就用一条消息问，不要运行交互式 shell（非 TTY）。

两级必须分两次提问，一次调用只问一级：

1. **第一级**（单独一次提问）：改哪个软件 —— Clash Verge（当前 xxxx）/ FlClash（当前 xxxx）/ 不修改退出（放最后一项）
2. **第二级**（仅在第一级选中某个软件后才提问）：新端口（1-65535）—— 该软件默认端口 / 不修改退出（放最后一项）/ 用户自定义
3. 第一级答「不修改」→ 立即结束，不得再问端口；第二级答「不修改」→ 不保存；两级都选了修改 → `port --set "软件名=端口"`
<<<END:ccproxy/SKILL.md>>>

<<<FILE:ccproxy/ccproxy.mjs>>>
#!/usr/bin/env node
/**
 * ccproxy — command-level proxy wrapper (last-resort download fallback).
 *
 * Runs ONE command through the local proxy when it needs to reach foreign
 * resources (GitHub / npm registry / PyPI / crates.io / download sites).
 *
 * It does NOT touch MCP search traffic, does not write global config files,
 * and has no init/global/project modes.
 *
 * Ports: defaults are Clash Verge 127.0.0.1:7897 and FlClash 127.0.0.1:7890.
 * Users can override them via `ccproxy port`; overrides are stored in
 * ~/.ccproxy.json (only written when a port is actually changed). A legacy
 * ~/.claude/ccproxy.json from the Claude-only release is still read, and
 * CCPROXY_CONFIG overrides the path entirely.
 */

import net from "node:net";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { spawn } from "node:child_process";
import readline from "node:readline/promises";

const DEFAULT_PROXIES = [
  { name: "Clash Verge", host: "127.0.0.1", port: 7897 },
  { name: "FlClash", host: "127.0.0.1", port: 7890 },
];

// Legacy path from older releases stays readable so existing port overrides keep working.
const CONFIG_PATH = process.env.CCPROXY_CONFIG
  ? path.resolve(process.env.CCPROXY_CONFIG)
  : path.join(os.homedir(), ".ccproxy.json");
const LEGACY_CONFIG_PATH = path.join(os.homedir(), ".claude", "ccproxy.json");
const PROBE_TIMEOUT_MS = 800;
const NO_PROXY_VALUE = "localhost,127.0.0.1,::1";

function validPort(n) {
  return Number.isInteger(n) && n >= 1 && n <= 65535;
}

function readSavedPorts(file) {
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    const saved = {};
    for (const p of DEFAULT_PROXIES) {
      if (validPort(raw[p.name])) saved[p.name] = raw[p.name];
    }
    return saved;
  } catch {
    // missing file or invalid JSON -> no overrides from this location
    return {};
  }
}

function activeConfigPath() {
  if (fs.existsSync(CONFIG_PATH)) return CONFIG_PATH;
  if (fs.existsSync(LEGACY_CONFIG_PATH)) return LEGACY_CONFIG_PATH;
  return CONFIG_PATH;
}

function loadProxies() {
  // Legacy (Claude-only release) first, then the current path overrides it.
  const saved = { ...readSavedPorts(LEGACY_CONFIG_PATH), ...readSavedPorts(CONFIG_PATH) };
  return DEFAULT_PROXIES.map((p) => ({
    ...p,
    port: saved[p.name] ?? p.port,
  }));
}

function saveProxies(proxies) {
  const data = {};
  for (const p of proxies) data[p.name] = p.port;
  fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function resolveProxy(proxies, input) {
  const norm = (s) => s.toLowerCase().replace(/[\s_.-]/g, "");
  const key = norm(input);
  if (["clash", "clashverge", "verge"].includes(key)) {
    return proxies.find((p) => p.name === "Clash Verge");
  }
  if (["flclash", "fl"].includes(key)) {
    return proxies.find((p) => p.name === "FlClash");
  }
  return proxies.find((p) => norm(p.name) === key);
}

function probe({ host, port }) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(PROBE_TIMEOUT_MS);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
  });
}

async function detectProxy() {
  const proxies = loadProxies();
  for (const proxy of proxies) {
    if (await probe(proxy)) return proxy;
  }
  return null;
}

function usage() {
  console.log(
    [
      "ccproxy — 命令级代理（只作用于单条命令）",
      "",
      "用法:",
      "  node ccproxy.mjs run -- <命令...>              通过本地代理执行一条命令",
      "  node ccproxy.mjs detect                        输出检测到的代理（JSON）",
      "  node ccproxy.mjs port                          查看端口配置（终端内可两级修改）",
      "  node ccproxy.mjs port --json                   输出当前端口配置（JSON）",
      '  node ccproxy.mjs port --set "<软件名>=<端口>"   保存端口修改，如 "FlClash=7891"',
      "",
      "默认端口: Clash Verge 127.0.0.1:7897 → FlClash 127.0.0.1:7890",
      "配置文件: ~/.ccproxy.json（不存在时使用默认值）",
      "  旧版 ~/.claude/ccproxy.json 仍会读取；CCPROXY_CONFIG 可指定其他路径",
      "",
      "兜底用法: 确认网络层问题、且官方替代通道/国内镜像不可用时，才包一层执行",
      "不适用: MCP 搜索调用；非网络错误（404 / 401 / 权限）",
    ].join("\n"),
  );
}

async function portCommand(args) {
  const proxies = loadProxies();

  if (args[0] === "--json") {
    const data = {};
    for (const p of proxies) data[p.name] = p.port;
    console.log(JSON.stringify(data));
    return;
  }

  if (args[0] === "--set") {
    const spec = args[1] || "";
    const m = spec.match(/^(.+?)=(\d+)$/);
    if (!m) {
      console.error('用法: node ccproxy.mjs port --set "<软件名>=<端口>"');
      process.exit(1);
    }
    const proxy = resolveProxy(proxies, m[1].trim());
    if (!proxy) {
      console.error(`未知代理软件: ${m[1].trim()}（可选: ${proxies.map((p) => p.name).join(" / ")}）`);
      process.exit(1);
    }
    const port = Number(m[2]);
    if (!validPort(port)) {
      console.error("端口无效：必须是 1-65535 的整数");
      process.exit(1);
    }
    proxy.port = port;
    saveProxies(proxies);
    console.log(`已保存：${proxy.name} → ${proxy.host}:${port}`);
    console.log(`配置文件：${CONFIG_PATH}`);
    return;
  }

  console.log("当前代理端口:");
  for (const p of proxies) {
    console.log(`  ${p.name}: ${p.host}:${p.port}`);
  }
  console.log(`配置文件：${activeConfigPath()}${fs.existsSync(activeConfigPath()) ? "" : "（不存在，使用默认值）"}`);

  if (!process.stdin.isTTY) {
    console.log("");
    console.log('非交互环境：请用 port --set "<软件名>=<端口>" 保存修改。');
    return;
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log("");
    console.log("修改哪一个代理软件？");
    proxies.forEach((p, i) => console.log(`  [${i + 1}] ${p.name}（当前 ${p.port}）`));
    console.log(`  [${proxies.length + 1}] 不修改，退出（保持默认）`);

    const choice = (await rl.question("请选择: ")).trim();
    const idx = Number(choice) - 1;
    if (choice === "" || choice === "0" || choice === String(proxies.length + 1)) {
      console.log("已退出，未修改。");
      return;
    }
    if (!Number.isInteger(idx) || idx < 0 || idx >= proxies.length) {
      console.log("无效选择，已退出，未修改。");
      return;
    }

    const proxy = proxies[idx];
    console.log("");
    console.log(`输入 ${proxy.name} 的新端口（1-65535）`);
    console.log(`  [${proxies.length + 1}] 不修改，退出（保持当前 ${proxy.port}）`);

    const portInput = (await rl.question("新端口: ")).trim();
    if (portInput === "" || portInput === "0" || portInput === String(proxies.length + 1)) {
      console.log("已退出，未修改。");
      return;
    }
    const port = Number(portInput);
    if (!validPort(port)) {
      console.log("端口无效，已退出，未修改。");
      return;
    }
    proxy.port = port;
    saveProxies(proxies);
    console.log(`已保存：${proxy.name} → ${proxy.host}:${port}`);
  } finally {
    rl.close();
  }
}

// Windows command execution: start real executables directly (no shell), and
// only route .cmd/.bat shims through cmd.exe. Escaping follows cross-spawn's
// escapeArgument rules so metacharacters are not interpreted by cmd.
const CMD_META_CHARS = /([()\][%!^"<>&|;, *?])/g;
const CMD_SHIM_RE = /node_modules[\\/]\.bin[\\/][^\\/]+\.cmd$/i;
const EXECUTABLE_RE = /\.(?:com|exe)$/i;

function escapeCmdCommand(arg) {
  return `${arg}`.replace(CMD_META_CHARS, "^$1");
}

function escapeCmdArgument(arg, doubleEscapeMetaChars = false) {
  let value = `${arg}`;
  // Double backslashes that precede a quote, and trailing backslashes.
  value = value.replace(/(?=(\\+?)?)\1"/g, "$1$1\\\"");
  value = value.replace(/(?=(\\+?)?)\1$/, "$1$1");
  value = `"${value}"`;
  value = value.replace(CMD_META_CHARS, "^$1");
  if (doubleEscapeMetaChars) value = value.replace(CMD_META_CHARS, "^$1");
  return value;
}

function resolveCommand(command) {
  if (path.isAbsolute(command) || /[\\/]/.test(command)) return command;
  const pathExt = (process.env.PATHEXT || ".COM;.EXE;.BAT;.CMD")
    .split(";")
    .filter(Boolean);
  const dirs = (process.env.PATH || "").split(path.delimiter).filter(Boolean);
  for (const dir of dirs) {
    // Prefer PATHEXT executables; this also lets CMD_SHIM_RE see .cmd shims.
    for (const ext of [...pathExt, ""]) {
      const candidate = path.join(dir, command + ext);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return command;
}

function spawnCommand(args, env) {
  const opts = { stdio: "inherit", env, windowsHide: true };
  if (process.platform !== "win32") {
    return spawn(args[0], args.slice(1), opts);
  }

  const resolved = resolveCommand(args[0]);
  // Real executables can be started directly, without cmd.exe.
  if (EXECUTABLE_RE.test(resolved)) {
    return spawn(args[0], args.slice(1), { ...opts, shell: false });
  }

  // .cmd/.bat shims (npm, npx, ...) require cmd.exe.
  const needsDoubleEscape = CMD_SHIM_RE.test(resolved);
  const command = escapeCmdCommand(path.normalize(args[0]));
  const escapedArgs = args
    .slice(1)
    .map((arg) => escapeCmdArgument(arg, needsDoubleEscape));
  const shellCommand = [command, ...escapedArgs].join(" ");
  return spawn(
    process.env.ComSpec || "cmd.exe",
    ["/d", "/s", "/c", `"${shellCommand}"`],
    { ...opts, windowsVerbatimArguments: true },
  );
}

function buildEnv(proxyUrl) {
  return {
    ...process.env,
    HTTP_PROXY: proxyUrl,
    HTTPS_PROXY: proxyUrl,
    ALL_PROXY: proxyUrl,
    // Lowercase variants for tools that only check them (e.g. python urllib).
    http_proxy: proxyUrl,
    https_proxy: proxyUrl,
    all_proxy: proxyUrl,
    npm_config_proxy: proxyUrl,
    npm_config_https_proxy: proxyUrl,
    NO_PROXY: NO_PROXY_VALUE,
    no_proxy: NO_PROXY_VALUE,
  };
}

async function runCommand(args) {
  if (args.length === 0) {
    usage();
    process.exit(1);
  }

  const proxy = await detectProxy();
  if (!proxy) {
    console.error(
      "未检测到本地代理：请先启动 Clash Verge (127.0.0.1:7897) 或 FlClash (127.0.0.1:7890)，" +
        "或先用 port --set 调整端口",
    );
    process.exit(2);
  }

  const proxyUrl = `http://${proxy.host}:${proxy.port}`;
  const env = buildEnv(proxyUrl);

  if (process.platform === "win32" && args.some((arg) => /[\r\n]/.test(arg))) {
    console.error("[ccproxy] 参数包含换行符，拒绝通过 cmd.exe 执行");
    process.exit(1);
  }

  console.error(`[ccproxy] ${proxy.name} ${proxyUrl} -> ${args.join(" ")}`);

  const child = spawnCommand(args, env);

  child.on("error", (err) => {
    console.error(`[ccproxy] 无法启动命令: ${err.message}`);
    process.exit(127);
  });
  child.on("exit", (code, signal) => {
    process.exit(signal ? 1 : (code ?? 0));
  });
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);

  if (!command || command === "help" || command === "--help" || command === "-h") {
    usage();
    process.exit(command ? 0 : 1);
  }

  if (command === "detect") {
    const proxy = await detectProxy();
    console.log(JSON.stringify(proxy, null, 2));
    process.exit(0);
  }

  if (command === "port") {
    await portCommand(rest);
    return;
  }

  if (command !== "run") {
    console.error(`未知命令: ${command}\n`);
    usage();
    process.exit(1);
  }

  const args = rest[0] === "--" ? rest.slice(1) : rest;
  await runCommand(args);
}

main();
<<<END:ccproxy/ccproxy.mjs>>>

<<<FILE:ccproxy/package.json>>>
{
  "name": "ccproxy",
  "version": "4.1.0",
  "description": "Last-resort command-level proxy wrapper (Clash Verge / FlClash) for commands that need foreign resources",
  "type": "module",
  "bin": {
    "ccproxy": "ccproxy.mjs"
  },
  "engines": {
    "node": ">=18"
  },
  "repository": {
    "type": "git",
    "url": "git+https://github.com/clearspringxxx/ccproxy.git"
  },
  "keywords": ["proxy", "clash", "command-line", "skill"],
  "license": "MIT"
}
<<<END:ccproxy/package.json>>>
