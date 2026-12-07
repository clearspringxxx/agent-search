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
