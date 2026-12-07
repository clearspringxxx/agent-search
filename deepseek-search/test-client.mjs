// End-to-end test for the DeepSeek Search MCP server over stdio.
// Free scenarios run by default. Pass --live to make one real API call
// (billed at ~$0.00075 per successful search).

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";

const serverPath = fileURLToPath(new URL("./index.js", import.meta.url));
const live = process.argv.includes("--live");
const baseEnv = { ...process.env };
const hasKey = Boolean(baseEnv.DEEPSEEK_API_KEY);

let failures = 0;
const ok = (msg) => console.log(`[PASS] ${msg}`);
const fail = (msg) => {
  failures++;
  console.log(`[FAIL] ${msg}`);
};

function textOf(result) {
  return (result?.content ?? [])
    .map((c) => (c.type === "text" ? c.text : JSON.stringify(c)))
    .join("\n");
}

async function withClient(env, fn) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [serverPath],
    env,
    stderr: "inherit",
  });
  const client = new Client({ name: "deepseek-search-test", version: "1.0.0" });
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

const envNoKey = { ...baseEnv };
delete envNoKey.DEEPSEEK_API_KEY;

// 1. tools/list works without a key
await withClient(envNoKey, async (client) => {
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name);
  if (names.includes("deepseek_search")) {
    ok(`tools/list 包含 deepseek_search（共 ${names.length} 个工具）`);
  } else {
    fail(`tools/list 缺少 deepseek_search：${names.join(", ")}`);
  }
});

// 2. Missing key -> clear error, server stays alive
await withClient(envNoKey, async (client) => {
  const res = await client.callTool({ name: "deepseek_search", arguments: { query: "测试" } });
  const text = textOf(res);
  if (res.isError && text.includes("DEEPSEEK_API_KEY")) {
    ok("未设置 key 时返回明确的缺 key 提示");
  } else {
    fail(`未设置 key 时行为异常：isError=${res.isError} text=${text.slice(0, 200)}`);
  }
});

// 3. Blank query -> rejected before any request
await withClient(envNoKey, async (client) => {
  try {
    const res = await client.callTool({ name: "deepseek_search", arguments: { query: "   " } });
    const text = textOf(res);
    if (res.isError && /空白|query|invalid|validation/i.test(text)) {
      ok(`空白 query 被参数校验拦截：${text.slice(0, 140).replace(/\s+/g, " ")}`);
    } else {
      fail(`空白 query 未被拦截：isError=${res.isError} text=${text.slice(0, 200)}`);
    }
  } catch (err) {
    if (/空白|query|invalid|validation/i.test(err.message)) {
      ok(`空白 query 被参数校验拦截（client 侧异常）：${err.message.slice(0, 140)}`);
    } else {
      fail(`空白 query 校验异常：${err.message}`);
    }
  }
});

// 4. Optional real search
if (live) {
  if (!hasKey) {
    fail("--live 指定了但环境变量 DEEPSEEK_API_KEY 未设置");
  } else {
    await withClient(baseEnv, async (client) => {
      const t0 = Date.now();
      const res = await client.callTool({
        name: "deepseek_search",
        arguments: { query: "DeepSeek Search API 官方文档", count: 3 },
      });
      const elapsed = Date.now() - t0;
      const text = textOf(res);
      console.log(`--- live result (${elapsed}ms, isError=${Boolean(res.isError)}) ---`);
      console.log(text.slice(0, 3000));
      console.log("--- end ---");
      if (!res.isError && /找到 \d+ 条结果/.test(text)) {
        ok("真实搜索返回了结构化结果");
      } else {
        fail("真实搜索未返回预期结构");
      }
    });
  }
} else {
  console.log("[SKIP] 真实搜索（加 --live 运行，会消耗约 $0.00075）");
}

console.log(failures === 0 ? "ALL TESTS PASSED" : `${failures} TEST(S) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
