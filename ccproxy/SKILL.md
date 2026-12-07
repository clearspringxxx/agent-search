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
