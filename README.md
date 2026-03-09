# OpenClaw Config Studio

Visual configuration studio for `openclaw.json`.

It is designed for people who want:

- a left-side form editor
- a right-side live JSON preview
- real validation through the local `openclaw` CLI before save
- automatic backups before save
- Chinese-first field guidance
- Feishu group alias mapping, so `oc_xxx` can be shown as `群名 (ID)`
- a built-in studio control area for status, logs, restart, and stop
- Chinese / English UI chrome toggle

Default URL:

```text
http://127.0.0.1:18896
```

## Quick Install

One-line install from GitHub:

```bash
curl -fsSL https://raw.githubusercontent.com/orime/openclaw-config-studio/main/scripts/install.sh | bash
```

Then reload your shell once:

```bash
source ~/.zshrc
```

Or if you use Bash:

```bash
source ~/.bashrc
```

After that:

```bash
openclaw visual
```

That command opens the studio and also starts it when needed.

## What `openclaw visual` Does

The installer adds only one OpenClaw subcommand shim:

```bash
openclaw visual
```

Everything else still goes to the original OpenClaw CLI unchanged.

The underlying launcher also supports:

```bash
openclaw-visual start
openclaw-visual stop
openclaw-visual restart
openclaw-visual status
openclaw-visual logs
openclaw-visual open
```

## What It Changes

The studio does **not** modify your runtime config unless you click `Save` or `Force Save`.

Files used by the studio:

- config file: `~/.openclaw/openclaw.json`
- studio install dir: `~/.openclaw/tools/openclaw-config-studio`
- launcher: `~/.local/bin/openclaw-visual`
- log file: `~/.openclaw/tools/openclaw-config-studio/run/server.log`
- studio-only metadata: `~/.openclaw/tools/openclaw-config-studio/data/studio-meta.json`

The metadata file is not part of the OpenClaw runtime schema. It is only used by the studio itself.

## Features

- live JSON preview
- save-time validation through the local `openclaw` binary
- backup before save
- sectioned editing for:
  - Gateway / Control UI
  - Messages / Commands
  - Agent defaults
  - Agent list
  - Bindings
  - Feishu
  - Telegram
  - Discord
  - advanced root JSON blocks
- Feishu group alias mapping
- legacy binding detection
- studio status/log/restart/stop controls in the page
- Chinese / English UI chrome switch

## Local Development

Requirements:

- Node.js 20+
- a local `openclaw` binary in `PATH`

Run locally from the repo:

```bash
npm start
```

Or:

```bash
node server.mjs
```

Check syntax:

```bash
npm run check
```

## Uninstall

```bash
curl -fsSL https://raw.githubusercontent.com/orime/openclaw-config-studio/main/scripts/uninstall.sh | bash
```

## Notes About Language Support

- The page chrome supports Chinese / English switching.
- Field-level long explanations are currently Chinese-first.
- Enum labels are already mixed-friendly and readable for both Chinese and English users.

## AI / OpenClaw Install Prompt

If you want another assistant or an OpenClaw agent to install it for you, you can give it this prompt:

```text
请查看 https://raw.githubusercontent.com/orime/openclaw-config-studio/main/scripts/install.sh ，
在本机安装 OpenClaw Config Studio，并配置 `openclaw visual` 命令。
安装后帮我验证 http://127.0.0.1:18896 是否可访问。
```

## 中文

这是一个给 `openclaw.json` 用的可视化配置台，目标不是替代官方 CLI，而是把常用配置和高风险配置更清楚地展示出来。

核心能力：

- 左侧分区表单，右侧实时 JSON
- 保存前走本机 `openclaw` 真校验
- 正常保存前自动备份
- 飞书群聊支持自定义“群名备注”
- 页面里可直接看配置台自己的状态、日志、重启、停止
- 顶栏支持中英文切换

安装：

```bash
curl -fsSL https://raw.githubusercontent.com/orime/openclaw-config-studio/main/scripts/install.sh | bash
source ~/.zshrc
openclaw visual
```

说明：

- 平时打开页面、切换语言、看注释、看日志，不会改你的 OpenClaw 运行配置。
- 只有点击页面里的 `保存` 或 `强制保存` 时，才会写回 `~/.openclaw/openclaw.json`。
- `studio-meta.json` 只保存配置台自己的元数据，不会进入 OpenClaw runtime schema。
