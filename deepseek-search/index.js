#!/usr/bin/env node
// DeepSeek Search MCP — generic local stdio server.
// No API key is embedded. The user supplies DEEPSEEK_API_KEY through the
// MCP client's env configuration. Optional DEEPSEEK_BASE_URL overrides the
// API endpoint (e.g. a compatible gateway).

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const DEFAULT_BASE_URL = "https://api.deepseek.com";

function getConfig() {
  const apiKey = process.env.DEEPSEEK_API_KEY || "";
  const baseUrl = (process.env.DEEPSEEK_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  return { apiKey, baseUrl };
}

function toErrorText(status, bodyText) {
  let detail = "";
  try {
    const parsed = JSON.parse(bodyText);
    detail = parsed?.error?.message || "";
  } catch {
    detail = bodyText.slice(0, 300);
  }
  const suffix = detail ? `：${detail}` : "";
  switch (status) {
    case 400:
      return `请求参数有误${suffix}`;
    case 401:
      return `API key 无效${suffix}`;
    case 402:
      return `DeepSeek 账户余额不足${suffix}`;
    case 403:
      return `请求被安全策略拦截${suffix}`;
    case 404:
      return `目标内容不可用${suffix}`;
    case 408:
      return `请求超时，可稍后重试${suffix}`;
    case 413:
      return `请求体过大${suffix}`;
    case 429:
      return `触发限流（Search 100 QPS），请稍后重试${suffix}`;
    default:
      if (status >= 500) return `DeepSeek 服务端错误（HTTP ${status}），请稍后重试${suffix}`;
      return `请求失败（HTTP ${status}）${suffix}`;
  }
}

function formatResults(data, query) {
  const results = Array.isArray(data?.results) ? data.results : [];
  if (results.length === 0) return `未找到与「${query}」相关的结果。`;

  const lines = [`搜索「${query}」找到 ${results.length} 条结果：`, ""];
  results.forEach((r, i) => {
    lines.push(`${i + 1}. ${r.title || "(无标题)"}`);
    lines.push(`   URL: ${r.url || ""}`);
    const meta = [];
    if (r.site_name) meta.push(`站点: ${r.site_name}`);
    if (r.date) meta.push(`日期: ${r.date}`);
    if (typeof r.authority === "number") meta.push(`权威度: ${r.authority}`);
    if (typeof r.rerank_score === "number") meta.push(`相关性: ${r.rerank_score}`);
    if (meta.length) lines.push(`   ${meta.join(" | ")}`);
    if (r.summary) lines.push(`   摘要: ${r.summary}`);
    else if (r.snippet) lines.push(`   摘要: ${r.snippet}`);
    if (r.content) {
      lines.push("   正文:");
      lines.push(r.content);
    }
    lines.push("");
  });
  return lines.join("\n");
}

const server = new McpServer({ name: "deepseek-search", version: "1.0.0" });

server.registerTool(
  "deepseek_search",
  {
    title: "DeepSeek Web Search",
    description:
      "Search the live web through DeepSeek's official search API. Returns ranked results with title, URL, " +
      "publication date, authority tier, relevance score and a model-ready summary. Supports search operators: " +
      "site:, -site:, \"exact phrase\", -term, lang:zh,en, after:YYYY-MM-DD, before:YYYY-MM-DD. " +
      "Billing: $0.75 per 1,000 successful requests; failed or empty searches are free and count does not change the price. " +
      "Requires the DEEPSEEK_API_KEY environment variable supplied by the user in the MCP client config.",
    inputSchema: {
      query: z
        .string()
        .min(1)
        .max(128)
        .refine((s) => s.trim().length > 0, { message: "query 不能为空白" })
        .describe("搜索查询词，1-128 字符。支持 site:/lang:/after:/before: 等操作符"),
      count: z.number().int().min(1).max(50).default(10).describe("返回结果数量，1-50，默认 10"),
      need_content: z.boolean().default(false).describe("是否返回网页正文，默认 false"),
      ori_question: z
        .string()
        .min(1)
        .max(128)
        .optional()
        .describe("用户的原始问题，帮助理解查询意图，1-128 字符"),
      localization: z.string().optional().describe("用于结果本地化的 IP 地址"),
    },
  },
  async ({ query, count, need_content, ori_question, localization }) => {
    const { apiKey, baseUrl } = getConfig();
    if (!apiKey) {
      return {
        content: [
          {
            type: "text",
            text: "未设置 DEEPSEEK_API_KEY。请在 MCP 客户端配置的 env 中提供 DeepSeek API Key（platform.deepseek.com 获取）。",
          },
        ],
        isError: true,
      };
    }

    const body = { query, count, need_content };
    const ori = typeof ori_question === "string" ? ori_question.trim() : "";
    if (ori) body.ori_question = ori;
    if (localization !== undefined) body.localization = localization;

    let response;
    try {
      response = await fetch(`${baseUrl}/v1/tools/search`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (err) {
      const reason =
        err?.name === "TimeoutError"
          ? "请求超时（30 秒），可稍后重试"
          : `网络请求失败：${err?.message || String(err)}`;
      return { content: [{ type: "text", text: reason }], isError: true };
    }

    const text = await response.text();
    if (!response.ok) {
      return { content: [{ type: "text", text: toErrorText(response.status, text) }], isError: true };
    }

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { content: [{ type: "text", text: "DeepSeek 返回了无法解析的响应。" }], isError: true };
    }

    return { content: [{ type: "text", text: formatResults(data, query) }] };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
