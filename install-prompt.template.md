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
{{AGENTS_MD}}
<<<END:AGENTS.md>>>

<<<FILE:strategy-search/SKILL.md>>>
{{STRATEGY_SKILL_MD}}
<<<END:strategy-search/SKILL.md>>>

<<<FILE:strategy-search/reference.md>>>
{{STRATEGY_REFERENCE_MD}}
<<<END:strategy-search/reference.md>>>

<<<FILE:ccproxy/SKILL.md>>>
{{CCPROXY_SKILL_MD}}
<<<END:ccproxy/SKILL.md>>>

<<<FILE:ccproxy/ccproxy.mjs>>>
{{CCPROXY_MJS}}
<<<END:ccproxy/ccproxy.mjs>>>

<<<FILE:ccproxy/package.json>>>
{{CCPROXY_PACKAGE_JSON}}
<<<END:ccproxy/package.json>>>
