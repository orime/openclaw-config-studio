# OpenClaw Config Studio

默认中文、可切英文的 OpenClaw 可视化配置台。

![OpenClaw Config Studio 截图](./docs/screenshot-home.png)

## 中文

这是一个给 `openclaw.json` 用的可视化配置台，目标不是替代官方 CLI，而是把常用配置、高风险配置、群聊配置、路由配置更清楚地展示出来。

默认地址：

```text
http://127.0.0.1:18896
```

### 功能

- 左侧分区表单，右侧实时 JSON
- 保存前调用本机 `openclaw` 做真实校验
- 正常保存前自动备份当前 `openclaw.json`
- 总览页可直接看配置台自己的状态、日志、重启、停止
- 飞书群聊支持群 ID 对应群名备注，显示为 `群名 (群 ID)`
- 支持 Feishu / Telegram / Discord / Bindings / Agents / Gateway 等常用配置
- 支持中英双语切换
- 默认语言为中文

### 一键安装

```bash
curl -fsSL https://raw.githubusercontent.com/orime/openclaw-config-studio/main/scripts/install.sh | bash
```

安装后重新加载 shell：

```bash
source ~/.zshrc
```

如果你用的是 Bash：

```bash
source ~/.bashrc
```

然后直接打开：

```bash
openclaw visual
```

### `openclaw visual` 会做什么

安装脚本只会给 OpenClaw 增加一个子命令入口：

```bash
openclaw visual
```

其他所有 `openclaw xxx` 命令仍然会走原本的 OpenClaw CLI，不会被改坏。

底层 launcher 也支持这些命令：

```bash
openclaw-visual start
openclaw-visual stop
openclaw-visual restart
openclaw-visual status
openclaw-visual logs
openclaw-visual open
```

### 安装后会写到哪里

- 配置文件：`~/.openclaw/openclaw.json`
- 配置台目录：`~/.openclaw/tools/openclaw-config-studio`
- launcher：`~/.local/bin/openclaw-visual`
- 日志：`~/.openclaw/tools/openclaw-config-studio/run/server.log`
- 配置台元数据：`~/.openclaw/tools/openclaw-config-studio/data/studio-meta.json`

### 这套东西会不会影响原本的 OpenClaw

不会默认乱改。

- 平时打开页面、切语言、看日志、看注释、编辑右侧 JSON，都不会写回 OpenClaw 配置。
- 只有点击页面里的 `保存` 或 `强制保存` 时，才会写回 `~/.openclaw/openclaw.json`。
- `studio-meta.json` 只属于配置台自己，不属于 OpenClaw runtime schema。
- 安装脚本只加 `openclaw visual` 这个入口，不会替换你原本其他 OpenClaw 命令行为。

### 本地开发

要求：

- Node.js 20+
- 本机 `PATH` 中可执行 `openclaw`

启动：

```bash
npm start
```

或：

```bash
node server.mjs
```

语法检查：

```bash
npm run check
```

### 卸载

```bash
curl -fsSL https://raw.githubusercontent.com/orime/openclaw-config-studio/main/scripts/uninstall.sh | bash
```

### 给 AI / OpenClaw 的安装提示词

你可以把这段话直接发给别的 AI 或 OpenClaw agent：

```text
请查看 https://raw.githubusercontent.com/orime/openclaw-config-studio/main/scripts/install.sh ，
在本机安装 OpenClaw Config Studio，并配置 `openclaw visual` 命令。
安装后帮我验证 http://127.0.0.1:18896 是否可访问。
```

## English

OpenClaw Config Studio is a visual editor for `openclaw.json`.

It is Chinese-first by default, but the UI supports Chinese / English switching.

### Features

- left-side form editor
- right-side live JSON preview
- real validation through the local `openclaw` CLI before save
- automatic backup before save
- built-in studio status / logs / restart / stop controls
- Feishu group alias mapping shown as `Name (Group ID)`
- coverage for Gateway, Agents, Bindings, Feishu, Telegram, Discord, and advanced root JSON blocks
- Chinese / English UI switching

### Install

```bash
curl -fsSL https://raw.githubusercontent.com/orime/openclaw-config-studio/main/scripts/install.sh | bash
source ~/.zshrc
openclaw visual
```

### Uninstall

```bash
curl -fsSL https://raw.githubusercontent.com/orime/openclaw-config-studio/main/scripts/uninstall.sh | bash
```

### Notes

- The README and product default to Chinese.
- The page chrome and major section copy support language switching.
- Field-level long explanations are still Chinese-first today.
