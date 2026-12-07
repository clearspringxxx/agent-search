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
