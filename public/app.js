const LANG_STORAGE_KEY = "openclaw-config-studio-lang";

const NAV_ITEMS = [
  { id: "overview", label: { zh: "总览", en: "Overview" } },
  { id: "gateway", label: { zh: "网关 / 控制台", en: "Gateway / Control UI" } },
  { id: "messages", label: { zh: "消息 / 命令", en: "Messages / Commands" } },
  { id: "agents-defaults", label: { zh: "Agent 默认", en: "Agent Defaults" } },
  { id: "agents-list", label: { zh: "Agent 列表", en: "Agent List" } },
  { id: "bindings", label: { zh: "路由绑定", en: "Bindings" } },
  { id: "feishu", label: { zh: "飞书", en: "Feishu" } },
  { id: "telegram", label: { zh: "Telegram", en: "Telegram" } },
  { id: "discord", label: { zh: "Discord", en: "Discord" } },
  { id: "advanced", label: { zh: "高级 JSON", en: "Advanced JSON" } },
];

const DOC_LABELS = {
  gateway: { zh: "网关配置", en: "Gateway Config" },
  controlUi: { zh: "官方控制台", en: "Official Control UI" },
  feishu: { zh: "飞书文档", en: "Feishu Docs" },
  telegram: { zh: "Telegram 文档", en: "Telegram Docs" },
  discord: { zh: "Discord 文档", en: "Discord Docs" },
  multiAgent: { zh: "多 Agent", en: "Multi-Agent" },
};

const UI_TEXT = {
  title: { zh: "中文可视化配置台", en: "Visual Config Studio" },
  eyebrow: { zh: "OpenClaw Config Studio", en: "OpenClaw Config Studio" },
  navKicker: { zh: "导航", en: "Navigation" },
  docsKicker: { zh: "官方文档", en: "Docs" },
  previewKicker: { zh: "实时 JSON", en: "Live JSON" },
  previewTitle: { zh: "右侧结果", en: "JSON Output" },
  reloadBtn: { zh: "重新读取", en: "Reload" },
  validateBtn: { zh: "校验", en: "Validate" },
  saveBtn: { zh: "保存", en: "Save" },
  forceSaveBtn: { zh: "强制保存", en: "Force Save" },
  refreshPreviewBtn: { zh: "重置右侧", en: "Reset Preview" },
  applyPreviewBtn: { zh: "用右侧覆盖左侧", en: "Apply Preview" },
  jsonReady: { zh: "JSON 就绪", en: "JSON ready" },
  jsonError: { zh: "JSON 错误", en: "JSON error" },
  loading: { zh: "读取中...", en: "Loading..." },
};

const state = {
  selectedSection: "overview",
  configPath: "",
  config: null,
  schema: null,
  validation: null,
  legacyBindings: [],
  backups: [],
  studioMeta: { feishuGroupNames: {} },
  jsonDraft: "",
  jsonError: "",
  advancedDrafts: {},
  banner: null,
  locale: localStorage.getItem(LANG_STORAGE_KEY) === "en" ? "en" : "zh",
  studio: {
    status: null,
    logs: "",
  },
};

const dom = {
  nav: document.querySelector("#nav"),
  editor: document.querySelector("#editor"),
  banner: document.querySelector("#banner"),
  topbarEyebrow: document.querySelector("#topbar-eyebrow"),
  topbarTitle: document.querySelector("#topbar-title"),
  topbarSubtitle: document.querySelector("#topbar-subtitle"),
  navKicker: document.querySelector("#nav-kicker"),
  docsKicker: document.querySelector("#docs-kicker"),
  previewKicker: document.querySelector("#preview-kicker"),
  previewTitle: document.querySelector("#preview-title"),
  docsLinks: document.querySelector("#docs-links"),
  jsonPreview: document.querySelector("#json-preview"),
  jsonStatus: document.querySelector("#json-status"),
  langToggleBtn: document.querySelector("#lang-toggle-btn"),
  reloadBtn: document.querySelector("#reload-btn"),
  validateBtn: document.querySelector("#validate-btn"),
  saveBtn: document.querySelector("#save-btn"),
  forceSaveBtn: document.querySelector("#force-save-btn"),
  refreshPreviewBtn: document.querySelector("#refresh-preview-btn"),
  applyPreviewBtn: document.querySelector("#apply-preview-btn"),
};

function t(key) {
  const record = UI_TEXT[key];
  if (!record) {
    return key;
  }
  return state.locale === "en" ? record.en : record.zh;
}

function pick(zh, en) {
  return state.locale === "en" ? en : zh;
}

function setLocale(nextLocale) {
  state.locale = nextLocale === "en" ? "en" : "zh";
  localStorage.setItem(LANG_STORAGE_KEY, state.locale);
  render();
}

function deepClone(value) {
  return structuredClone(value);
}

function pathParts(path) {
  return Array.isArray(path) ? path : String(path).split(".").filter(Boolean);
}

function normalizeDocPath(path) {
  const parts = pathParts(path).map((part) => String(part));
  const replaceAt = (index) => {
    if (parts[index] !== undefined) {
      parts[index] = "*";
    }
  };

  parts.forEach((part, index) => {
    if (/^\d+$/.test(part)) {
      replaceAt(index);
    }
  });

  if (parts[0] === "agents" && parts[1] === "list") {
    replaceAt(2);
  }
  if (parts[0] === "bindings") {
    replaceAt(1);
  }
  if (parts[0] === "channels" && parts[1] === "feishu" && parts[2] === "groups") {
    replaceAt(3);
  }
  if (parts[0] === "channels" && parts[1] === "telegram" && parts[2] === "groups") {
    replaceAt(3);
  }
  if (parts[0] === "channels" && parts[1] === "telegram" && parts[2] === "customCommands") {
    replaceAt(3);
  }
  if (parts[0] === "channels" && parts[1] === "discord" && parts[2] === "guilds") {
    replaceAt(3);
    const channelIndex = parts.indexOf("channels");
    if (channelIndex !== -1) {
      replaceAt(channelIndex + 1);
    }
  }
  if (
    parts[0] === "channels" &&
    parts[1] === "discord" &&
    parts[2] === "voice" &&
    parts[3] === "autoJoin"
  ) {
    replaceAt(4);
  }

  return parts.join(".");
}

function getFieldDoc(path) {
  const docPath = normalizeDocPath(path);
  return {
    docPath,
    doc: state.schema?.fieldDocs?.[docPath] || null,
  };
}

function getIn(object, path, fallback = undefined) {
  const parts = pathParts(path);
  let current = object;
  for (const part of parts) {
    if (current == null) {
      return fallback;
    }
    current = current[part];
  }
  return current === undefined ? fallback : current;
}

function setIn(object, path, value) {
  const parts = pathParts(path);
  let current = object;
  for (let index = 0; index < parts.length - 1; index += 1) {
    const key = parts[index];
    const nextKey = parts[index + 1];
    if (current[key] == null || typeof current[key] !== "object") {
      current[key] = /^\d+$/.test(nextKey) ? [] : {};
    }
    current = current[key];
  }
  current[parts[parts.length - 1]] = value;
}

function unsetIn(object, path) {
  const parts = pathParts(path);
  let current = object;
  for (let index = 0; index < parts.length - 1; index += 1) {
    current = current?.[parts[index]];
    if (current == null) {
      return;
    }
  }
  if (current && typeof current === "object") {
    delete current[parts[parts.length - 1]];
  }
}

function ensureArray(object, path) {
  const current = getIn(object, path);
  if (Array.isArray(current)) {
    return current;
  }
  setIn(object, path, []);
  return getIn(object, path);
}

function ensureRecord(object, path) {
  const current = getIn(object, path);
  if (current && typeof current === "object" && !Array.isArray(current)) {
    return current;
  }
  setIn(object, path, {});
  return getIn(object, path);
}

function removeArrayIndex(object, path, index) {
  const array = ensureArray(object, path);
  array.splice(index, 1);
}

function parseList(raw) {
  return String(raw || "")
    .split(/\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function listToText(list) {
  return Array.isArray(list) ? list.map(String).join("\n") : "";
}

function jsonToText(value) {
  return JSON.stringify(value ?? {}, null, 2);
}

function tryParseJson(raw) {
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

function updateConfig(mutator) {
  const next = deepClone(state.config);
  mutator(next);
  state.config = next;
  syncPreviewFromConfig();
  render();
}

function syncPreviewFromConfig() {
  state.jsonDraft = JSON.stringify(state.config, null, 2);
  state.jsonError = "";
}

function feishuGroupName(groupId) {
  return state.studioMeta?.feishuGroupNames?.[groupId] || "";
}

function decorateFeishuGroupId(groupId) {
  const name = feishuGroupName(groupId);
  return name ? `${name} (${groupId})` : groupId;
}

async function persistStudioMeta() {
  const payload = await fetchJson("/api/meta", {
    method: "POST",
    body: JSON.stringify({ studioMeta: state.studioMeta }),
  });
  state.studioMeta = payload.studioMeta;
}

function updateStudioMeta(mutator, options = {}) {
  const next = deepClone(state.studioMeta || { feishuGroupNames: {} });
  mutator(next);
  state.studioMeta = next;
  render();
  persistStudioMeta().catch((error) => {
    setBanner("error", pick(`保存配置台元数据失败: ${error.message}`, `Failed to save studio metadata: ${error.message}`));
  });
  if (options.successText) {
    setBanner("success", options.successText);
  }
}

function setBanner(kind, text) {
  state.banner = { kind, text };
  renderBanner();
}

function clearBanner() {
  state.banner = null;
  renderBanner();
}

function renderBanner() {
  if (!state.banner) {
    dom.banner.className = "banner hidden";
    dom.banner.textContent = "";
    return;
  }

  dom.banner.className = `banner ${state.banner.kind}`;
  dom.banner.textContent = state.banner.text;
}

function sectionTitle(title, description) {
  const wrapper = document.createElement("div");
  wrapper.className = "section-head";

  const titleEl = document.createElement("h2");
  titleEl.textContent = title;
  wrapper.appendChild(titleEl);

  if (description) {
    const desc = document.createElement("p");
    desc.className = "section-desc";
    desc.textContent = description;
    wrapper.appendChild(desc);
  }
  return wrapper;
}

function card(title, description) {
  const wrapper = document.createElement("section");
  wrapper.className = "card";

  const header = document.createElement("div");
  header.className = "card-head";

  const titleEl = document.createElement("h3");
  titleEl.textContent = title;
  header.appendChild(titleEl);

  if (description) {
    const desc = document.createElement("p");
    desc.className = "card-desc";
    desc.textContent = description;
    header.appendChild(desc);
  }

  wrapper.appendChild(header);
  return wrapper;
}

function buildEnumNotes(enumKey) {
  const enumItems = state.schema?.enums?.[enumKey] || [];
  if (enumItems.length === 0) {
    return null;
  }
  const list = document.createElement("ul");
  list.className = "enum-list";
  for (const item of enumItems) {
    const row = document.createElement("li");
    row.innerHTML = `<strong>${escapeHtml(item.label)}</strong>${item.description ? `：${escapeHtml(item.description)}` : ""}`;
    list.appendChild(row);
  }
  return list;
}

function buildFieldDocBlock(path) {
  const { doc } = getFieldDoc(path);
  if (!doc) {
    return null;
  }

  const block = document.createElement("div");
  block.className = "field-doc";

  if (doc.description) {
    const desc = document.createElement("p");
    desc.textContent = pick(`这是什么：${doc.description}`, `What this is: ${doc.description}`);
    block.appendChild(desc);
  }

  if (doc.impact) {
    const impact = document.createElement("p");
    impact.textContent = pick(`改了会怎样：${doc.impact}`, `What changes after editing: ${doc.impact}`);
    block.appendChild(impact);
  }

  if (doc.enumKey) {
    const title = document.createElement("p");
    title.textContent = pick("可选值说明：", "Enum values:");
    block.appendChild(title);
    const enumList = buildEnumNotes(doc.enumKey);
    if (enumList) {
      block.appendChild(enumList);
    }
  }

  return block;
}

function fieldWrapper(label, hint, docPath) {
  const wrapper = document.createElement("label");
  wrapper.className = "field";

  const title = document.createElement("span");
  title.className = "field-label";
  title.textContent = label;
  wrapper.appendChild(title);

  if (hint) {
    const hintEl = document.createElement("span");
    hintEl.className = "field-hint";
    hintEl.textContent = hint;
    wrapper.appendChild(hintEl);
  }

  if (docPath) {
    const block = buildFieldDocBlock(docPath);
    if (block) {
      wrapper.appendChild(block);
    }
  }
  return wrapper;
}

function addField(container, label, control, hint) {
  const docPath = control?.dataset?.docPath || control?.dataset?.metaDocPath || "";
  const wrapper = fieldWrapper(label, hint, docPath);
  wrapper.appendChild(control);
  container.appendChild(wrapper);
}

function textInput(path, options = {}) {
  const input = document.createElement(options.multiline ? "textarea" : "input");
  input.className = "control";
  if (!options.multiline) {
    input.type = options.type || "text";
  } else {
    input.rows = options.rows || 4;
  }
  const value = getIn(state.config, path, "");
  input.value = value == null ? "" : String(value);
  input.dataset.docPath = normalizeDocPath(path);
  input.placeholder = options.placeholder || "";
  input.addEventListener("change", () => {
    updateConfig((draft) => {
      const raw = input.value.trim();
      if (!raw) {
        unsetIn(draft, path);
      } else {
        setIn(draft, path, raw);
      }
    });
  });
  return input;
}

function passwordInput(path, options = {}) {
  return textInput(path, { ...options, type: "password" });
}

function numberInput(path, options = {}) {
  const input = document.createElement("input");
  input.className = "control";
  input.type = "number";
  if (options.min !== undefined) {
    input.min = String(options.min);
  }
  if (options.max !== undefined) {
    input.max = String(options.max);
  }
  if (options.step !== undefined) {
    input.step = String(options.step);
  }
  const value = getIn(state.config, path);
  input.value = value ?? "";
  input.dataset.docPath = normalizeDocPath(path);
  input.addEventListener("change", () => {
    updateConfig((draft) => {
      if (input.value === "") {
        unsetIn(draft, path);
      } else {
        setIn(draft, path, Number(input.value));
      }
    });
  });
  return input;
}

function checkboxInput(path) {
  const input = document.createElement("input");
  input.type = "checkbox";
  input.className = "toggle";
  input.dataset.docPath = normalizeDocPath(path);
  input.checked = Boolean(getIn(state.config, path, false));
  input.addEventListener("change", () => {
    updateConfig((draft) => {
      setIn(draft, path, input.checked);
    });
  });
  return input;
}

function selectInput(path, enumKey, options = {}) {
  const select = document.createElement("select");
  select.className = "control";
  select.dataset.docPath = normalizeDocPath(path);

  const emptyOption = document.createElement("option");
  emptyOption.value = "__empty__";
  emptyOption.textContent = options.allowEmpty === false ? pick("请选择", "Select") : pick("未设置", "Unset");
  select.appendChild(emptyOption);

  for (const option of state.schema.enums[enumKey] || []) {
    const el = document.createElement("option");
    el.value = JSON.stringify(option.value);
    el.textContent = option.label;
    el.title = option.description || "";
    select.appendChild(el);
  }

  const current = getIn(state.config, path);
  select.value = current === undefined ? "__empty__" : JSON.stringify(current);
  select.addEventListener("change", () => {
    updateConfig((draft) => {
      if (select.value === "__empty__") {
        unsetIn(draft, path);
      } else {
        setIn(draft, path, JSON.parse(select.value));
      }
    });
  });
  return select;
}

function listInput(path, options = {}) {
  const input = document.createElement("textarea");
  input.className = "control code";
  input.dataset.docPath = normalizeDocPath(path);
  input.rows = options.rows || 4;
  input.placeholder = options.placeholder || pick("每行一个值，也可用逗号分隔", "One value per line, commas are also supported");
  input.value = listToText(getIn(state.config, path, []));
  input.addEventListener("change", () => {
    updateConfig((draft) => {
      const values = parseList(input.value);
      if (values.length === 0) {
        unsetIn(draft, path);
      } else {
        setIn(draft, path, values);
      }
    });
  });
  return input;
}

function jsonInputSection(path, key) {
  const wrapper = card(
    key,
    pick(
      `直接编辑 ${key} 这一整段 JSON。适合当前页面未做表单覆盖的配置。`,
      `Edit the entire ${key} JSON block directly. Useful for config areas not covered by forms yet.`,
    ),
  );
  const draftKey = key;
  if (!(draftKey in state.advancedDrafts)) {
    state.advancedDrafts[draftKey] = jsonToText(getIn(state.config, path, {}));
  }

  const textarea = document.createElement("textarea");
  textarea.className = "control code block-editor";
  textarea.rows = 12;
  textarea.value = state.advancedDrafts[draftKey];
  textarea.addEventListener("input", () => {
    state.advancedDrafts[draftKey] = textarea.value;
  });
  wrapper.appendChild(textarea);

  const footer = document.createElement("div");
  footer.className = "inline-actions";

  const applyBtn = document.createElement("button");
  applyBtn.className = "ghost";
  applyBtn.textContent = pick(`应用 ${key}`, `Apply ${key}`);
  applyBtn.addEventListener("click", () => {
    const parsed = tryParseJson(textarea.value);
    if (!parsed.ok) {
      setBanner("error", pick(`${key} JSON 解析失败: ${parsed.error}`, `${key} JSON parse failed: ${parsed.error}`));
      return;
    }
    updateConfig((draft) => {
      setIn(draft, path, parsed.value);
    });
    setBanner("info", pick(`${key} 已更新到左侧配置。`, `${key} was applied to the form.`));
  });
  footer.appendChild(applyBtn);

  const resetBtn = document.createElement("button");
  resetBtn.className = "ghost";
  resetBtn.textContent = pick(`重置 ${key}`, `Reset ${key}`);
  resetBtn.addEventListener("click", () => {
    state.advancedDrafts[draftKey] = jsonToText(getIn(state.config, path, {}));
    render();
  });
  footer.appendChild(resetBtn);

  wrapper.appendChild(footer);
  return wrapper;
}

function enumSummary(enumKey) {
  return (state.schema.enums[enumKey] || []).map((item) => item.label).join(" / ");
}

function createArrayCardList(title, description, items, renderItem, onAdd) {
  const wrapper = document.createElement("div");
  wrapper.appendChild(sectionTitle(title, description));

  items.forEach((item, index) => {
    wrapper.appendChild(renderItem(item, index));
  });

  const addBtn = document.createElement("button");
  addBtn.className = "ghost";
  addBtn.textContent = pick(`新增 ${title}`, `Add ${title}`);
  addBtn.addEventListener("click", onAdd);
  wrapper.appendChild(addBtn);
  return wrapper;
}

function createRecordAddBar(label, onAdd) {
  const bar = document.createElement("div");
  bar.className = "inline-actions";

  const input = document.createElement("input");
  input.className = "control";
  input.placeholder = pick(`输入新的 ${label} key`, `Enter a new ${label} key`);
  bar.appendChild(input);

  const button = document.createElement("button");
  button.className = "ghost";
  button.textContent = pick(`新增 ${label}`, `Add ${label}`);
  button.addEventListener("click", () => {
    const value = input.value.trim();
    if (!value) {
      setBanner("error", pick(`请先输入 ${label} key`, `Please enter a ${label} key first.`));
      return;
    }
    onAdd(value);
    input.value = "";
  });
  bar.appendChild(button);

  return bar;
}

function renderOverview() {
  const wrapper = document.createElement("div");
  wrapper.appendChild(
    sectionTitle(
      pick("总览", "Overview"),
      pick(
        "这个页面的保存逻辑会先调用本机 OpenClaw CLI 校验配置，再决定是否写回 openclaw.json。",
        "This page validates through the local OpenClaw CLI before it writes back to openclaw.json.",
      ),
    ),
  );

  const summary = card(
    pick("当前状态", "Current State"),
    pick("这里显示你当前文件、校验结果和最近备份。", "Shows the active config file, validation result, and recent backups."),
  );
  const grid = document.createElement("div");
  grid.className = "stat-grid";
  grid.innerHTML = `
    <div class="stat-card">
      <span class="stat-label">${pick("配置文件", "Config File")}</span>
      <strong>${escapeHtml(state.configPath)}</strong>
    </div>
    <div class="stat-card">
      <span class="stat-label">${pick("校验结果", "Validation")}</span>
      <strong>${state.validation?.valid ? pick("通过", "Passed") : pick("未通过", "Failed")}</strong>
    </div>
    <div class="stat-card">
      <span class="stat-label">${pick("已配置 Agent", "Configured Agents")}</span>
      <strong>${state.config?.agents?.list?.length || 0}</strong>
    </div>
    <div class="stat-card">
      <span class="stat-label">${pick("已启用 Channel", "Configured Channels")}</span>
      <strong>${Object.keys(state.config?.channels || {}).length}</strong>
    </div>
  `;
  summary.appendChild(grid);
  wrapper.appendChild(summary);

  const metaCard = card(
    pick("配置台备注", "Studio Metadata"),
    pick(
      "这里的群名映射只服务于配置台阅读体验，不会写进 openclaw runtime schema。",
      "These Feishu group aliases only improve readability inside the studio and are never written into the OpenClaw runtime schema.",
    ),
  );
  const metaText = document.createElement("p");
  metaText.className = "empty-text";
  metaText.textContent = pick(
    `当前已记录 ${Object.keys(state.studioMeta?.feishuGroupNames || {}).length} 条飞书群名映射。`,
    `${Object.keys(state.studioMeta?.feishuGroupNames || {}).length} Feishu group aliases recorded.`,
  );
  metaCard.appendChild(metaText);
  wrapper.appendChild(metaCard);

  const studioCard = card(
    pick("配置台控制", "Studio Controls"),
    pick(
      "这里只控制当前这个 18896 配置台本身，不会改 Gateway 运行态。只要你能看到当前页面，就说明配置台已经启动。",
      "These actions control the studio itself on port 18896 and do not modify the running Gateway process.",
    ),
  );
  const studioStatus = document.createElement("p");
  studioStatus.className = "empty-text";
  if (state.studio.status) {
    studioStatus.textContent = pick(
      `运行中 | PID ${state.studio.status.pid} | 地址 ${state.studio.status.url} | 日志 ${state.studio.status.logPath}`,
      `Running | PID ${state.studio.status.pid} | URL ${state.studio.status.url} | Log ${state.studio.status.logPath}`,
    );
  } else {
    studioStatus.textContent = pick("正在读取配置台状态...", "Loading studio status...");
  }
  studioCard.appendChild(studioStatus);

  const studioActions = document.createElement("div");
  studioActions.className = "inline-actions";

  const refreshStudioBtn = document.createElement("button");
  refreshStudioBtn.className = "ghost";
  refreshStudioBtn.textContent = pick("刷新状态", "Refresh Status");
  refreshStudioBtn.addEventListener("click", () => {
    loadStudioStatus().catch((error) => {
      setBanner("error", pick(`读取配置台状态失败: ${error.message}`, `Failed to load studio status: ${error.message}`));
    });
  });
  studioActions.appendChild(refreshStudioBtn);

  const openStudioBtn = document.createElement("button");
  openStudioBtn.className = "ghost";
  openStudioBtn.textContent = pick("新标签打开", "Open in New Tab");
  openStudioBtn.addEventListener("click", () => {
    window.open(window.location.origin, "_blank", "noopener,noreferrer");
  });
  studioActions.appendChild(openStudioBtn);

  const logsStudioBtn = document.createElement("button");
  logsStudioBtn.className = "ghost";
  logsStudioBtn.textContent = pick("查看日志", "View Logs");
  logsStudioBtn.addEventListener("click", () => {
    loadStudioLogs().catch((error) => {
      setBanner("error", pick(`读取配置台日志失败: ${error.message}`, `Failed to load studio logs: ${error.message}`));
    });
  });
  studioActions.appendChild(logsStudioBtn);

  const restartStudioBtn = document.createElement("button");
  restartStudioBtn.className = "ghost";
  restartStudioBtn.textContent = pick("重启配置台", "Restart Studio");
  restartStudioBtn.addEventListener("click", () => {
    controlStudio("restart").catch((error) => {
      setBanner("error", pick(`重启配置台失败: ${error.message}`, `Failed to restart studio: ${error.message}`));
    });
  });
  studioActions.appendChild(restartStudioBtn);

  const stopStudioBtn = document.createElement("button");
  stopStudioBtn.className = "danger";
  stopStudioBtn.textContent = pick("停止配置台", "Stop Studio");
  stopStudioBtn.addEventListener("click", () => {
    if (!window.confirm(pick("停止后当前页面会断开，确定继续吗？", "Stopping the studio will disconnect this page. Continue?"))) {
      return;
    }
    controlStudio("stop").catch((error) => {
      setBanner("error", pick(`停止配置台失败: ${error.message}`, `Failed to stop studio: ${error.message}`));
    });
  });
  studioActions.appendChild(stopStudioBtn);

  studioCard.appendChild(studioActions);

  if (state.studio.logs) {
    const logs = document.createElement("pre");
    logs.className = "log-view";
    logs.textContent = state.studio.logs;
    studioCard.appendChild(logs);
  }
  wrapper.appendChild(studioCard);

  if (!state.validation?.valid) {
    const invalid = card(
      pick("当前配置存在校验问题", "Validation Issues"),
      pick("下方是 OpenClaw 返回的问题列表。", "Issues reported by OpenClaw are listed below."),
    );
    const list = document.createElement("ul");
    list.className = "issue-list";
    for (const issue of state.validation.issues || []) {
      const item = document.createElement("li");
      item.textContent = issue;
      list.appendChild(item);
    }
    invalid.appendChild(list);
    wrapper.appendChild(invalid);
  }

  if ((state.legacyBindings || []).length > 0) {
    const legacy = card(
      pick("发现旧版 bindings", "Legacy Bindings Detected"),
      pick(
        "这些条目不符合 OpenClaw 2026.3.1 新 schema，普通保存会被拦截。可以在 Bindings 页面改成新格式，或临时使用强制保存。",
        "These entries do not match the OpenClaw 2026.3.1 schema. Normal save is blocked until they are migrated or force-saved.",
      ),
    );
    const list = document.createElement("ul");
    list.className = "issue-list";
    for (const entry of state.legacyBindings) {
      const item = document.createElement("li");
      item.textContent = pick(
        `bindings[${entry.index}] 包含旧字段: ${Object.keys(entry.binding || {}).join(", ")}`,
        `bindings[${entry.index}] contains legacy keys: ${Object.keys(entry.binding || {}).join(", ")}`,
      );
      list.appendChild(item);
    }
    legacy.appendChild(list);
    wrapper.appendChild(legacy);
  }

  const backups = card(
    pick("最近备份", "Recent Backups"),
    pick("每次正常保存前，配置台都会先备份当前文件。", "The studio creates a backup before each normal save."),
  );
  const backupList = document.createElement("ul");
  backupList.className = "issue-list";
  for (const backup of state.backups || []) {
    const item = document.createElement("li");
    item.textContent = backup;
    backupList.appendChild(item);
  }
  if ((state.backups || []).length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-text";
    empty.textContent = pick("暂无由配置台创建的备份。", "No backups created by the studio yet.");
    backups.appendChild(empty);
  } else {
    backups.appendChild(backupList);
  }
  wrapper.appendChild(backups);
  return wrapper;
}

function renderGateway() {
  const wrapper = document.createElement("div");
  wrapper.appendChild(
    sectionTitle(
      "Gateway / Control UI",
      pick(
        "官方文档说明 Gateway 会监视配置文件并自动应用更改。这里重点配置端口、鉴权、Control UI 和 reload 模式。",
        "The official docs say Gateway watches the config file and applies changes automatically. This section focuses on port, auth, Control UI, and reload mode.",
      ),
    ),
  );

  const basic = card(
    pick("基础", "Basics"),
    pick(`bind: ${enumSummary("gatewayBind")}。auth.mode: ${enumSummary("gatewayAuthMode")}。`, `bind: ${enumSummary("gatewayBind")}. auth.mode: ${enumSummary("gatewayAuthMode")}.`),
  );
  addField(basic, "gateway.port", numberInput("gateway.port", { min: 1 }));
  addField(basic, "gateway.mode", selectInput("gateway.mode", "gatewayMode"));
  addField(basic, "gateway.bind", selectInput("gateway.bind", "gatewayBind"));
  addField(basic, "gateway.customBindHost", textInput("gateway.customBindHost"));
  addField(basic, "gateway.channelHealthCheckMinutes", numberInput("gateway.channelHealthCheckMinutes", { min: 0 }));
  wrapper.appendChild(basic);

  const auth = card(
    pick("鉴权", "Auth"),
    pick("token 模式最常见；trusted-proxy 适合反向代理统一鉴权。", "Token is the most common mode. trusted-proxy fits reverse proxies that centralize authentication."),
  );
  addField(auth, "gateway.auth.mode", selectInput("gateway.auth.mode", "gatewayAuthMode"));
  addField(auth, "gateway.auth.token", passwordInput("gateway.auth.token"));
  addField(auth, "gateway.auth.password", passwordInput("gateway.auth.password"));
  addField(auth, "gateway.auth.allowTailscale", checkboxInput("gateway.auth.allowTailscale"));
  addField(auth, "gateway.auth.trustedProxy.userHeader", textInput("gateway.auth.trustedProxy.userHeader"));
  addField(auth, "gateway.auth.trustedProxy.requiredHeaders", listInput("gateway.auth.trustedProxy.requiredHeaders"));
  addField(auth, "gateway.auth.trustedProxy.allowUsers", listInput("gateway.auth.trustedProxy.allowUsers"));
  wrapper.appendChild(auth);

  const ui = card(
    "Control UI",
    pick("如果你已经在跑 Gateway，这里的配置会直接影响官方 dashboard/control UI。", "If Gateway is already running, these values directly affect the official dashboard/control UI."),
  );
  addField(ui, "gateway.controlUi.enabled", checkboxInput("gateway.controlUi.enabled"));
  addField(ui, "gateway.controlUi.basePath", textInput("gateway.controlUi.basePath", { placeholder: "/control" }));
  addField(ui, "gateway.controlUi.root", textInput("gateway.controlUi.root"));
  addField(ui, "gateway.controlUi.allowedOrigins", listInput("gateway.controlUi.allowedOrigins"));
  addField(ui, "gateway.controlUi.allowInsecureAuth", checkboxInput("gateway.controlUi.allowInsecureAuth"));
  addField(ui, "gateway.controlUi.dangerouslyAllowHostHeaderOriginFallback", checkboxInput("gateway.controlUi.dangerouslyAllowHostHeaderOriginFallback"));
  addField(ui, "gateway.controlUi.dangerouslyDisableDeviceAuth", checkboxInput("gateway.controlUi.dangerouslyDisableDeviceAuth"));
  wrapper.appendChild(ui);

  const reload = card(
    "Reload / Tailscale",
    pick("hot 或 hybrid 更适合做可视化改配置。", "hot or hybrid usually fits a visual config workflow better."),
  );
  addField(reload, "gateway.reload.mode", selectInput("gateway.reload.mode", "gatewayReloadMode"));
  addField(reload, "gateway.reload.debounceMs", numberInput("gateway.reload.debounceMs", { min: 0 }));
  addField(reload, "gateway.tailscale.mode", selectInput("gateway.tailscale.mode", "tailscaleMode"));
  addField(reload, "gateway.tailscale.resetOnExit", checkboxInput("gateway.tailscale.resetOnExit"));
  wrapper.appendChild(reload);

  return wrapper;
}

function renderMessages() {
  const wrapper = document.createElement("div");
  wrapper.appendChild(
    sectionTitle(
      pick("消息与命令", "Messages / Commands"),
      pick("这里集中控制 ack reaction、native commands、owner ID 显示方式等全局行为。", "Centralized controls for ack reactions, native commands, owner ID display, and similar global behavior."),
    ),
  );

  const messages = card("messages", `ackReactionScope: ${enumSummary("ackReactionScope")}`);
  addField(messages, "messages.messagePrefix", textInput("messages.messagePrefix"));
  addField(messages, "messages.responsePrefix", textInput("messages.responsePrefix"));
  addField(messages, "messages.ackReaction", textInput("messages.ackReaction"));
  addField(messages, "messages.ackReactionScope", selectInput("messages.ackReactionScope", "ackReactionScope"));
  addField(messages, "messages.removeAckAfterReply", checkboxInput("messages.removeAckAfterReply"));
  addField(messages, "messages.suppressToolErrors", checkboxInput("messages.suppressToolErrors"));
  wrapper.appendChild(messages);

  const commands = card("commands", `native/nativeSkills: ${enumSummary("nativeCommand")}`);
  addField(commands, "commands.native", selectInput("commands.native", "nativeCommand"));
  addField(commands, "commands.nativeSkills", selectInput("commands.nativeSkills", "nativeCommand"));
  addField(commands, "commands.restart", checkboxInput("commands.restart"));
  addField(commands, "commands.text", checkboxInput("commands.text"));
  addField(commands, "commands.bash", checkboxInput("commands.bash"));
  addField(commands, "commands.config", checkboxInput("commands.config"));
  addField(commands, "commands.debug", checkboxInput("commands.debug"));
  addField(commands, "commands.useAccessGroups", checkboxInput("commands.useAccessGroups"));
  addField(commands, "commands.ownerDisplay", selectInput("commands.ownerDisplay", "ownerDisplay"));
  addField(commands, "commands.ownerDisplaySecret", passwordInput("commands.ownerDisplaySecret"));
  addField(commands, "commands.ownerAllowFrom", listInput("commands.ownerAllowFrom"));
  wrapper.appendChild(commands);
  return wrapper;
}

function renderAgentsDefaults() {
  const wrapper = document.createElement("div");
  wrapper.appendChild(
    sectionTitle(
      pick("Agent 默认", "Agent Defaults"),
      pick(
        "这些值会影响没有显式覆盖的 agent。模型下拉来源于当前 models.providers 里的已配置模型。",
        "These values apply to agents without explicit overrides. Model options come from the configured models.providers list.",
      ),
    ),
  );

  const basic = card(
    pick("基础默认值", "Default Basics"),
    pick("优先设置 primary/fallbacks、workspace、并发和压缩模式。", "Set primary/fallbacks, workspace, concurrency, and compaction mode first."),
  );
  addField(basic, "agents.defaults.model.primary", dynamicSelect("agents.defaults.model.primary", state.schema.dynamic.modelOptions));
  addField(basic, "agents.defaults.model.fallbacks", listInput("agents.defaults.model.fallbacks"));
  addField(basic, "agents.defaults.workspace", textInput("agents.defaults.workspace"));
  addField(basic, "agents.defaults.repoRoot", textInput("agents.defaults.repoRoot"));
  addField(basic, "agents.defaults.maxConcurrent", numberInput("agents.defaults.maxConcurrent", { min: 1 }));
  addField(basic, "agents.defaults.subagents.maxConcurrent", numberInput("agents.defaults.subagents.maxConcurrent", { min: 1 }));
  addField(basic, "agents.defaults.subagents.maxSpawnDepth", numberInput("agents.defaults.subagents.maxSpawnDepth", { min: 1, max: 5 }));
  wrapper.appendChild(basic);

  const runtime = card(
    pick("运行时", "Runtime"),
    pick("这些值对应 agent runtime 的常用默认项。", "These are common default values for the agent runtime."),
  );
  addField(runtime, "agents.defaults.compaction.mode", selectInput("agents.defaults.compaction.mode", "compactionMode"));
  addField(runtime, "agents.defaults.timeFormat", selectInput("agents.defaults.timeFormat", "timeFormat"));
  addField(runtime, "agents.defaults.userTimezone", textInput("agents.defaults.userTimezone", { placeholder: "Asia/Shanghai" }));
  addField(runtime, "agents.defaults.contextTokens", numberInput("agents.defaults.contextTokens", { min: 1 }));
  addField(runtime, "agents.defaults.timeoutSeconds", numberInput("agents.defaults.timeoutSeconds", { min: 1 }));
  addField(runtime, "agents.defaults.mediaMaxMb", numberInput("agents.defaults.mediaMaxMb", { min: 0, step: 0.1 }));
  addField(runtime, "agents.defaults.thinkingDefault", textInput("agents.defaults.thinkingDefault", { placeholder: "off / minimal / low / medium / high / xhigh / adaptive" }));
  addField(runtime, "agents.defaults.verboseDefault", textInput("agents.defaults.verboseDefault", { placeholder: "off / on / full" }));
  addField(runtime, "agents.defaults.elevatedDefault", textInput("agents.defaults.elevatedDefault", { placeholder: "off / on / ask / full" }));
  wrapper.appendChild(runtime);

  const aliases = card(
    "agents.defaults.models",
    pick("这里保留为整段 JSON，适合维护 alias / params / streaming。", "This block stays as raw JSON and is useful for alias / params / streaming settings."),
  );
  aliases.appendChild(jsonTextareaStandalone("agents.defaults.models"));
  wrapper.appendChild(aliases);

  return wrapper;
}

function dynamicSelect(path, options) {
  const select = document.createElement("select");
  select.className = "control";
  select.dataset.docPath = normalizeDocPath(path);

  const empty = document.createElement("option");
  empty.value = "__empty__";
  empty.textContent = pick("未设置", "Unset");
  select.appendChild(empty);

  for (const option of options || []) {
    const item = document.createElement("option");
    item.value = option.value;
    item.textContent = option.label;
    select.appendChild(item);
  }

  const current = getIn(state.config, path);
  select.value = current ?? "__empty__";
  select.addEventListener("change", () => {
    updateConfig((draft) => {
      if (select.value === "__empty__") {
        unsetIn(draft, path);
      } else {
        setIn(draft, path, select.value);
      }
    });
  });

  return select;
}

function jsonTextareaStandalone(path) {
  const wrapper = document.createElement("div");
  const textarea = document.createElement("textarea");
  textarea.className = "control code block-editor";
  textarea.rows = 10;
  textarea.value = jsonToText(getIn(state.config, path, {}));
  wrapper.appendChild(textarea);

  const button = document.createElement("button");
  button.className = "ghost";
  button.textContent = pick("应用 JSON", "Apply JSON");
  button.addEventListener("click", () => {
    const parsed = tryParseJson(textarea.value);
    if (!parsed.ok) {
      setBanner("error", pick(`${path} JSON 解析失败: ${parsed.error}`, `${path} JSON parse failed: ${parsed.error}`));
      return;
    }
    updateConfig((draft) => {
      setIn(draft, path, parsed.value);
    });
  });
  wrapper.appendChild(button);
  return wrapper;
}

function renderAgentsList() {
  const wrapper = document.createElement("div");
  wrapper.appendChild(
    sectionTitle(
      pick("Agents 列表", "Agent List"),
      pick(
        "这里是显式 agent 配置。每个 agent 可以独立设置 workspace、模型、身份和允许调用的 subagents。",
        "Explicit agent configs live here. Each agent can override workspace, model, identity, and allowed subagents.",
      ),
    ),
  );

  const agents = getIn(state.config, "agents.list", []);
  wrapper.appendChild(
    createArrayCardList(
      "Agent",
      pick("建议保持 id 稳定，避免 bindings、会话路由和审批记录失效。", "Keep ids stable to avoid breaking bindings, session routing, and approval records."),
      agents,
      (agent, index) => renderAgentCard(agent, index),
      () => {
        updateConfig((draft) => {
          const list = ensureArray(draft, "agents.list");
          list.push({
            id: `agent-${list.length + 1}`,
            workspace: "",
            identity: { name: "", emoji: "" },
            subagents: { allowAgents: [] },
          });
        });
      },
    ),
  );
  return wrapper;
}

function renderAgentCard(agent, index) {
  const section = card(
    agent.id || `agent ${index + 1}`,
    pick("单个 agent 的覆盖项。", "Overrides for a single agent."),
  );
  section.classList.add("repeater-card");

  addField(section, "id", textInput(["agents", "list", index, "id"]));
  addField(section, "default", checkboxInput(["agents", "list", index, "default"]));
  addField(section, "workspace", textInput(["agents", "list", index, "workspace"]));
  addField(section, "agentDir", textInput(["agents", "list", index, "agentDir"]));
  addField(section, "model.primary", textInput(["agents", "list", index, "model", "primary"]));
  addField(section, "identity.name", textInput(["agents", "list", index, "identity", "name"]));
  addField(section, "identity.emoji", textInput(["agents", "list", index, "identity", "emoji"]));
  addField(section, "subagents.allowAgents", listInput(["agents", "list", index, "subagents", "allowAgents"]));
  addField(section, "skills", listInput(["agents", "list", index, "skills"]));

  const footer = document.createElement("div");
  footer.className = "inline-actions";

  const removeBtn = document.createElement("button");
  removeBtn.className = "danger";
  removeBtn.textContent = pick("删除 Agent", "Delete Agent");
  removeBtn.addEventListener("click", () => {
    updateConfig((draft) => {
      removeArrayIndex(draft, "agents.list", index);
    });
  });
  footer.appendChild(removeBtn);

  section.appendChild(footer);
  return section;
}

function renderBindings() {
  const wrapper = document.createElement("div");
  wrapper.appendChild(
    sectionTitle(
      "Bindings",
      pick(
        "新 schema 需要 `agentId + match`。旧版 wildcard/platform/sourceType/sourceId 结构会被当前 OpenClaw 判定为非法。",
        "The new schema requires `agentId + match`. Legacy wildcard/platform/sourceType/sourceId entries are invalid in current OpenClaw builds.",
      ),
    ),
  );

  const bindings = (getIn(state.config, "bindings", []) || [])
    .map((binding, index) => ({ binding, index }))
    .filter((entry) => entry.binding?.agentId && entry.binding?.match);
  wrapper.appendChild(
    createArrayCardList(
      "Binding",
      pick("用于把特定 channel / peer / guild 直接固定路由到某个 agent。", "Route a specific channel / peer / guild directly to one agent."),
      bindings,
      (entry) => renderBindingCard(entry.binding, entry.index),
      () => {
        updateConfig((draft) => {
          const list = ensureArray(draft, "bindings");
          list.push({
            agentId: state.schema.dynamic.agentOptions[0]?.value || "",
            match: { channel: state.schema.dynamic.channelOptions[0]?.value || "feishu" },
          });
        });
      },
    ),
  );
  return wrapper;
}

function renderBindingCard(binding, index) {
  const bindingTitle =
    binding?.match?.channel === "feishu" && binding?.match?.peer?.id
      ? `${binding.agentId || `binding ${index + 1}`} | ${decorateFeishuGroupId(binding.match.peer.id)}`
      : binding.agentId || `binding ${index + 1}`;
  const section = card(bindingTitle, pick("配置新式 match rule。", "Configure a modern match rule."));
  section.classList.add("repeater-card");

  addField(section, "agentId", dynamicSelect(["bindings", index, "agentId"], state.schema.dynamic.agentOptions));
  addField(section, "comment", textInput(["bindings", index, "comment"]));
  addField(section, "match.channel", dynamicSelect(["bindings", index, "match", "channel"], state.schema.dynamic.channelOptions));
  addField(section, "match.accountId", textInput(["bindings", index, "match", "accountId"]));
  addField(section, "match.peer.kind", selectInput(["bindings", index, "match", "peer", "kind"], "bindingPeerKind"));
  addField(section, "match.peer.id", textInput(["bindings", index, "match", "peer", "id"]));
  addField(section, "match.guildId", textInput(["bindings", index, "match", "guildId"]));
  addField(section, "match.teamId", textInput(["bindings", index, "match", "teamId"]));
  addField(section, "match.roles", listInput(["bindings", index, "match", "roles"]));

  const footer = document.createElement("div");
  footer.className = "inline-actions";
  const removeBtn = document.createElement("button");
  removeBtn.className = "danger";
  removeBtn.textContent = pick("删除 Binding", "Delete Binding");
  removeBtn.addEventListener("click", () => {
    updateConfig((draft) => {
      removeArrayIndex(draft, "bindings", index);
    });
  });
  footer.appendChild(removeBtn);
  section.appendChild(footer);

  return section;
}

function renderFeishu() {
  const wrapper = document.createElement("div");
  wrapper.appendChild(
    sectionTitle(
      pick("飞书", "Feishu"),
      pick(
        "优先覆盖 appId/appSecret、DM 与群组策略、群粒度配置、群话题会话作用域、Card/流式表现，以及动态创建 agent。",
        "Configure app credentials, DM and group policy, per-group overrides, thread/session scope, card/streaming behavior, and dynamic agent creation.",
      ),
    ),
  );

  const base = card(
    pick("基础与接入", "Basics / Connection"),
    pick("domain 支持 feishu / lark / 自定义 https 域名。", "domain supports feishu / lark / custom https endpoints."),
  );
  addField(base, "channels.feishu.enabled", checkboxInput("channels.feishu.enabled"));
  addField(base, "channels.feishu.defaultAccount", textInput("channels.feishu.defaultAccount"));
  addField(base, "channels.feishu.appId", textInput("channels.feishu.appId"));
  addField(base, "channels.feishu.appSecret", passwordInput("channels.feishu.appSecret"));
  addField(base, "channels.feishu.encryptKey", passwordInput("channels.feishu.encryptKey"));
  addField(base, "channels.feishu.verificationToken", passwordInput("channels.feishu.verificationToken"));
  base.appendChild(feishuDomainControl());
  addField(base, "channels.feishu.connectionMode", selectInput("channels.feishu.connectionMode", "feishuConnectionMode"));
  addField(base, "channels.feishu.webhookPath", textInput("channels.feishu.webhookPath", { placeholder: "/feishu/events" }));
  wrapper.appendChild(base);

  const policy = card(
    pick("DM / 群策略", "DM / Group Policy"),
    pick(`dmPolicy: ${enumSummary("dmPolicy")}，groupPolicy: ${enumSummary("groupPolicy")}`, `dmPolicy: ${enumSummary("dmPolicy")}, groupPolicy: ${enumSummary("groupPolicy")}`),
  );
  addField(policy, "channels.feishu.dmPolicy", selectInput("channels.feishu.dmPolicy", "dmPolicy"));
  addField(policy, "channels.feishu.allowFrom", listInput("channels.feishu.allowFrom"));
  addField(policy, "channels.feishu.groupPolicy", selectInput("channels.feishu.groupPolicy", "groupPolicy"));
  addField(policy, "channels.feishu.groupAllowFrom", listInput("channels.feishu.groupAllowFrom"));
  addField(policy, "channels.feishu.groupSenderAllowFrom", listInput("channels.feishu.groupSenderAllowFrom"));
  addField(policy, "channels.feishu.requireMention", checkboxInput("channels.feishu.requireMention"));
  addField(policy, "channels.feishu.groupSessionScope", selectInput("channels.feishu.groupSessionScope", "feishuGroupSessionScope"));
  addField(policy, "channels.feishu.topicSessionMode", selectInput("channels.feishu.topicSessionMode", "feishuTopicSessionMode"));
  addField(policy, "channels.feishu.replyInThread", selectInput("channels.feishu.replyInThread", "feishuReplyInThread"));
  wrapper.appendChild(policy);

  const experience = card(
    pick("表现与流式", "Rendering / Streaming"),
    pick("renderMode、streaming、reactionNotifications、chunking 等都在这里。", "renderMode, streaming, reactionNotifications, chunking, and related delivery behavior live here."),
  );
  addField(experience, "channels.feishu.renderMode", selectInput("channels.feishu.renderMode", "feishuRenderMode"));
  addField(experience, "channels.feishu.streaming", checkboxInput("channels.feishu.streaming"));
  addField(experience, "channels.feishu.textChunkLimit", numberInput("channels.feishu.textChunkLimit", { min: 1 }));
  addField(experience, "channels.feishu.chunkMode", selectInput("channels.feishu.chunkMode", "chunkMode"));
  addField(experience, "channels.feishu.historyLimit", numberInput("channels.feishu.historyLimit", { min: 0 }));
  addField(experience, "channels.feishu.dmHistoryLimit", numberInput("channels.feishu.dmHistoryLimit", { min: 0 }));
  addField(experience, "channels.feishu.mediaMaxMb", numberInput("channels.feishu.mediaMaxMb", { min: 0, step: 0.1 }));
  addField(experience, "channels.feishu.reactionNotifications", selectInput("channels.feishu.reactionNotifications", "reactionNotifications"));
  addField(experience, "channels.feishu.typingIndicator", checkboxInput("channels.feishu.typingIndicator"));
  addField(experience, "channels.feishu.resolveSenderNames", checkboxInput("channels.feishu.resolveSenderNames"));
  wrapper.appendChild(experience);

  const tools = card(
    pick("飞书 tools", "Feishu Tools"),
    pick("doc/chat/wiki/drive/scopes 默认更安全；perm 更敏感。", "doc/chat/wiki/drive/scopes are safer defaults; perm is more sensitive."),
  );
  addField(tools, "channels.feishu.tools.doc", checkboxInput("channels.feishu.tools.doc"));
  addField(tools, "channels.feishu.tools.chat", checkboxInput("channels.feishu.tools.chat"));
  addField(tools, "channels.feishu.tools.wiki", checkboxInput("channels.feishu.tools.wiki"));
  addField(tools, "channels.feishu.tools.drive", checkboxInput("channels.feishu.tools.drive"));
  addField(tools, "channels.feishu.tools.perm", checkboxInput("channels.feishu.tools.perm"));
  addField(tools, "channels.feishu.tools.scopes", checkboxInput("channels.feishu.tools.scopes"));
  wrapper.appendChild(tools);

  const dynamic = card(
    pick("动态创建 Agent", "Dynamic Agent Creation"),
    pick("适合一人一 agent 的飞书 DM 工作流。", "Useful for one-user-one-agent Feishu DM workflows."),
  );
  addField(dynamic, "channels.feishu.dynamicAgentCreation.enabled", checkboxInput("channels.feishu.dynamicAgentCreation.enabled"));
  addField(dynamic, "channels.feishu.dynamicAgentCreation.workspaceTemplate", textInput("channels.feishu.dynamicAgentCreation.workspaceTemplate"));
  addField(dynamic, "channels.feishu.dynamicAgentCreation.agentDirTemplate", textInput("channels.feishu.dynamicAgentCreation.agentDirTemplate"));
  addField(dynamic, "channels.feishu.dynamicAgentCreation.maxAgents", numberInput("channels.feishu.dynamicAgentCreation.maxAgents", { min: 1 }));
  wrapper.appendChild(dynamic);

  wrapper.appendChild(renderFeishuGroupNames());
  wrapper.appendChild(renderFeishuGroups());
  return wrapper;
}

function feishuDomainControl() {
  const block = fieldWrapper(
    pick("飞书域名类型 (channels.feishu.domain)", "Feishu domain type (channels.feishu.domain)"),
    pick("官方 schema 允许 feishu / lark / 自定义 https URL。", "The official schema allows feishu / lark / custom https URLs."),
    "channels.feishu.domain",
  );
  const current = getIn(state.config, "channels.feishu.domain", "feishu");
  const select = document.createElement("select");
  select.className = "control";

  for (const option of state.schema.enums.feishuDomain) {
    const element = document.createElement("option");
    element.value = option.value;
    element.textContent = option.label;
    select.appendChild(element);
  }

  const customInput = document.createElement("input");
  customInput.className = "control";
  customInput.placeholder = "https://open.feishu.cn";

  const isCustom = current && !["feishu", "lark"].includes(current);
  select.value = isCustom ? "__custom__" : current;
  customInput.value = isCustom ? current : "";
  customInput.style.display = select.value === "__custom__" ? "block" : "none";

  function commit() {
    updateConfig((draft) => {
      if (select.value === "__custom__") {
        const raw = customInput.value.trim();
        if (!raw) {
          unsetIn(draft, "channels.feishu.domain");
        } else {
          setIn(draft, "channels.feishu.domain", raw);
        }
      } else {
        setIn(draft, "channels.feishu.domain", select.value);
      }
    });
  }

  select.addEventListener("change", () => {
    customInput.style.display = select.value === "__custom__" ? "block" : "none";
    commit();
  });
  customInput.addEventListener("change", commit);

  block.appendChild(select);
  block.appendChild(customInput);
  return block;
}

function renderFeishuGroupNames() {
  const section = card(
    pick("飞书群名映射", "Feishu Group Aliases"),
    pick("把群 ID 备注成中文群名，方便你在群配置、bindings 和白名单里快速识别。", "Alias group IDs with readable names so you can identify them quickly across group config, bindings, and allowlists."),
  );
  const candidateIds = [
    ...new Set([
      ...Object.keys(state.studioMeta?.feishuGroupNames || {}),
      ...Object.keys(getIn(state.config, "channels.feishu.groups", {}) || {}),
      ...(getIn(state.config, "channels.feishu.groupAllowFrom", []) || []),
    ]),
  ].filter(Boolean);

  if (candidateIds.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-text";
    empty.textContent = pick("还没有飞书群映射。你可以先新增一条，把 oc_xxx 备注成可读群名。", "No Feishu group aliases yet. Add one first to map an oc_xxx id to a readable name.");
    section.appendChild(empty);
  }

  for (const groupId of candidateIds) {
    const row = card(decorateFeishuGroupId(groupId), pick("仅配置台备注，不影响 OpenClaw 运行时 schema。", "Studio-only metadata. Does not affect the OpenClaw runtime schema."));
    row.classList.add("repeater-card");

    const idInput = document.createElement("input");
    idInput.className = "control code";
    idInput.value = groupId;
    idInput.readOnly = true;
    idInput.dataset.metaDocPath = "studioMeta.feishuGroupNames.*";
    addField(row, pick("群 ID", "Group ID"), idInput, pick("只读，用来确认当前备注对应哪个飞书群。", "Read-only. Confirms which Feishu group this alias belongs to."));

    const nameInput = document.createElement("input");
    nameInput.className = "control";
    nameInput.value = feishuGroupName(groupId);
    nameInput.placeholder = pick("例如：产品需求群 / 皇后总群", "Example: Product Team / Main Queen Group");
    nameInput.dataset.metaDocPath = "studioMeta.feishuGroupNames.*";
    nameInput.addEventListener("change", () => {
      updateStudioMeta((draft) => {
        draft.feishuGroupNames ||= {};
        const raw = nameInput.value.trim();
        if (!raw) {
          delete draft.feishuGroupNames[groupId];
        } else {
          draft.feishuGroupNames[groupId] = raw;
        }
      });
    });
    addField(row, pick("群聊名称备注", "Group Alias"), nameInput, pick("你给自己看的中文名。之后各处会显示为“群名 (群 ID)”。", "Your readable alias. It will be shown as “Name (Group ID)”."));

    const removeBtn = document.createElement("button");
    removeBtn.className = "danger";
    removeBtn.textContent = pick("删除备注", "Delete Alias");
    removeBtn.addEventListener("click", () => {
      updateStudioMeta((draft) => {
        draft.feishuGroupNames ||= {};
        delete draft.feishuGroupNames[groupId];
      });
    });
    row.appendChild(removeBtn);
    section.appendChild(row);
  }

  section.appendChild(
    createRecordAddBar(pick("飞书群名备注", "Feishu Group Alias"), (groupId) => {
      updateStudioMeta((draft) => {
        draft.feishuGroupNames ||= {};
        draft.feishuGroupNames[groupId] ||= "";
      });
    }),
  );
  return section;
}

function renderFeishuGroups() {
  const section = card(
    "Feishu groups",
    pick("key 是群 chat_id。这里适合精细化配置单群启用、提及策略、systemPrompt 和会话粒度。", "Keys are group chat_ids. Use this section for per-group enablement, mention policy, systemPrompt, and session granularity."),
  );
  const groups = getIn(state.config, "channels.feishu.groups", {});

  for (const [groupId] of Object.entries(groups || {})) {
    section.appendChild(renderFeishuGroupCard(groupId));
  }

  section.appendChild(
    createRecordAddBar(pick("飞书群", "Feishu Group"), (groupId) => {
      updateConfig((draft) => {
        const record = ensureRecord(draft, "channels.feishu.groups");
        record[groupId] = { enabled: true };
      });
    }),
  );
  return section;
}

function renderFeishuGroupCard(groupId) {
  const path = ["channels", "feishu", "groups", groupId];
  const cardEl = card(decorateFeishuGroupId(groupId), pick("单个飞书群的精细策略。", "Fine-grained settings for a single Feishu group."));
  cardEl.classList.add("repeater-card");
  const nameInput = document.createElement("input");
  nameInput.className = "control";
  nameInput.value = feishuGroupName(groupId);
  nameInput.placeholder = pick("给这个群起个中文备注名", "Give this group a readable alias");
  nameInput.dataset.metaDocPath = "studioMeta.feishuGroupNames.*";
  nameInput.addEventListener("change", () => {
    updateStudioMeta((draft) => {
      draft.feishuGroupNames ||= {};
      const raw = nameInput.value.trim();
      if (!raw) {
        delete draft.feishuGroupNames[groupId];
      } else {
        draft.feishuGroupNames[groupId] = raw;
      }
    });
  });
  addField(cardEl, pick("群聊名称备注", "Group Alias"), nameInput, pick("只保存在配置台元数据里，方便你识别群 ID。", "Stored only in studio metadata for easier group ID recognition."));
  addField(cardEl, "enabled", checkboxInput([...path, "enabled"]));
  addField(cardEl, "requireMention", checkboxInput([...path, "requireMention"]));
  addField(cardEl, "allowFrom", listInput([...path, "allowFrom"]));
  addField(cardEl, "skills", listInput([...path, "skills"]));
  addField(cardEl, "systemPrompt", textInput([...path, "systemPrompt"], { multiline: true, rows: 5 }));
  addField(cardEl, "groupSessionScope", selectInput([...path, "groupSessionScope"], "feishuGroupSessionScope"));
  addField(cardEl, "topicSessionMode", selectInput([...path, "topicSessionMode"], "feishuTopicSessionMode"));
  addField(cardEl, "replyInThread", selectInput([...path, "replyInThread"], "feishuReplyInThread"));

  const footer = document.createElement("div");
  footer.className = "inline-actions";
  const removeBtn = document.createElement("button");
  removeBtn.className = "danger";
  removeBtn.textContent = pick("删除群配置", "Delete Group Config");
  removeBtn.addEventListener("click", () => {
    updateConfig((draft) => {
      const record = ensureRecord(draft, "channels.feishu.groups");
      delete record[groupId];
    });
  });
  footer.appendChild(removeBtn);
  cardEl.appendChild(footer);
  return cardEl;
}

function renderTelegram() {
  const wrapper = document.createElement("div");
  wrapper.appendChild(
    sectionTitle(
      "Telegram",
      pick(
        "这里覆盖 botToken、webhook、群策略、replyToMode、streaming 和 customCommands。replyToMode 枚举来自官方 schema：off / first / all。",
        "Configure bot token, webhook, group policy, replyToMode, streaming, and custom commands. replyToMode follows the official schema: off / first / all.",
      ),
    ),
  );

  const base = card(
    pick("基础", "Basics"),
    pick("支持单账号，也支持 accounts 多账号；当前页面先覆盖最常见的顶层项。", "Supports a single account and accounts-based multi-account setups. This page covers the most common top-level options first."),
  );
  addField(base, "channels.telegram.enabled", checkboxInput("channels.telegram.enabled"));
  addField(base, "channels.telegram.defaultAccount", textInput("channels.telegram.defaultAccount"));
  addField(base, "channels.telegram.botToken", passwordInput("channels.telegram.botToken"));
  addField(base, "channels.telegram.tokenFile", textInput("channels.telegram.tokenFile"));
  addField(base, "channels.telegram.defaultTo", textInput("channels.telegram.defaultTo"));
  addField(base, "channels.telegram.proxy", textInput("channels.telegram.proxy"));
  wrapper.appendChild(base);

  const policy = card(
    pick("DM / 群策略", "DM / Group Policy"),
    pick(`dmPolicy: ${enumSummary("dmPolicy")}，groupPolicy: ${enumSummary("groupPolicy")}。`, `dmPolicy: ${enumSummary("dmPolicy")}, groupPolicy: ${enumSummary("groupPolicy")}.`),
  );
  addField(policy, "channels.telegram.dmPolicy", selectInput("channels.telegram.dmPolicy", "dmPolicy"));
  addField(policy, "channels.telegram.allowFrom", listInput("channels.telegram.allowFrom"));
  addField(policy, "channels.telegram.groupPolicy", selectInput("channels.telegram.groupPolicy", "groupPolicy"));
  addField(policy, "channels.telegram.groupAllowFrom", listInput("channels.telegram.groupAllowFrom"));
  addField(policy, "channels.telegram.replyToMode", selectInput("channels.telegram.replyToMode", "replyToMode"));
  addField(policy, "channels.telegram.historyLimit", numberInput("channels.telegram.historyLimit", { min: 0 }));
  addField(policy, "channels.telegram.dmHistoryLimit", numberInput("channels.telegram.dmHistoryLimit", { min: 0 }));
  wrapper.appendChild(policy);

  const delivery = card(
    pick("消息表现 / 网络", "Delivery / Network"),
    pick("streaming 在当前版本会被规范化为枚举值。", "streaming is normalized into enum values in the current version."),
  );
  addField(delivery, "channels.telegram.streaming", selectInput("channels.telegram.streaming", "previewStreaming"));
  addField(delivery, "channels.telegram.textChunkLimit", numberInput("channels.telegram.textChunkLimit", { min: 1 }));
  addField(delivery, "channels.telegram.chunkMode", selectInput("channels.telegram.chunkMode", "chunkMode"));
  addField(delivery, "channels.telegram.mediaMaxMb", numberInput("channels.telegram.mediaMaxMb", { min: 0, step: 0.1 }));
  addField(delivery, "channels.telegram.timeoutSeconds", numberInput("channels.telegram.timeoutSeconds", { min: 1 }));
  addField(delivery, "channels.telegram.reactionNotifications", selectInput("channels.telegram.reactionNotifications", "reactionNotifications"));
  addField(delivery, "channels.telegram.reactionLevel", selectInput("channels.telegram.reactionLevel", "telegramReactionLevel"));
  addField(delivery, "channels.telegram.capabilities.inlineButtons", selectInput("channels.telegram.capabilities.inlineButtons", "telegramInlineButtonsScope"));
  addField(delivery, "channels.telegram.network.autoSelectFamily", checkboxInput("channels.telegram.network.autoSelectFamily"));
  addField(delivery, "channels.telegram.network.dnsResultOrder", selectInput("channels.telegram.network.dnsResultOrder", "telegramDnsResultOrder"));
  wrapper.appendChild(delivery);

  const webhook = card(
    "Webhook",
    pick("如果设置 webhookUrl，官方 schema 要求同时提供 webhookSecret。", "If webhookUrl is set, the official schema also requires webhookSecret."),
  );
  addField(webhook, "channels.telegram.webhookUrl", textInput("channels.telegram.webhookUrl"));
  addField(webhook, "channels.telegram.webhookSecret", passwordInput("channels.telegram.webhookSecret"));
  addField(webhook, "channels.telegram.webhookPath", textInput("channels.telegram.webhookPath"));
  addField(webhook, "channels.telegram.webhookHost", textInput("channels.telegram.webhookHost"));
  addField(webhook, "channels.telegram.webhookPort", numberInput("channels.telegram.webhookPort", { min: 0 }));
  wrapper.appendChild(webhook);

  wrapper.appendChild(renderTelegramGroups());
  wrapper.appendChild(renderTelegramCommands());
  return wrapper;
}

function renderTelegramGroups() {
  const section = card(
    "Telegram groups",
    pick("key 是 group chat id。每个群可单独配置 requireMention / allowFrom / skills / systemPrompt。", "Keys are Telegram group chat ids. Each group can override requireMention / allowFrom / skills / systemPrompt."),
  );
  const groups = getIn(state.config, "channels.telegram.groups", {});
  for (const [groupId] of Object.entries(groups || {})) {
    const path = ["channels", "telegram", "groups", groupId];
    const groupCard = card(groupId, pick("单群配置。", "Single-group settings."));
    groupCard.classList.add("repeater-card");
    addField(groupCard, "enabled", checkboxInput([...path, "enabled"]));
    addField(groupCard, "requireMention", checkboxInput([...path, "requireMention"]));
    addField(groupCard, "groupPolicy", selectInput([...path, "groupPolicy"], "groupPolicy"));
    addField(groupCard, "allowFrom", listInput([...path, "allowFrom"]));
    addField(groupCard, "skills", listInput([...path, "skills"]));
    addField(groupCard, "systemPrompt", textInput([...path, "systemPrompt"], { multiline: true, rows: 4 }));
    const removeBtn = document.createElement("button");
    removeBtn.className = "danger";
    removeBtn.textContent = pick("删除群配置", "Delete Group Config");
    removeBtn.addEventListener("click", () => {
      updateConfig((draft) => {
        const record = ensureRecord(draft, "channels.telegram.groups");
        delete record[groupId];
      });
    });
    groupCard.appendChild(removeBtn);
    section.appendChild(groupCard);
  }
  section.appendChild(
    createRecordAddBar(pick("Telegram 群", "Telegram Group"), (groupId) => {
      updateConfig((draft) => {
        const record = ensureRecord(draft, "channels.telegram.groups");
        record[groupId] = { enabled: true };
      });
    }),
  );
  return section;
}

function renderTelegramCommands() {
  const section = card(
    "Telegram customCommands",
    pick("command 名会在 OpenClaw 里继续走官方命名规范校验。", "Command names still go through OpenClaw's naming validation."),
  );
  const commands = getIn(state.config, "channels.telegram.customCommands", []);
  commands.forEach((command, index) => {
    const commandCard = card(command.command || `command ${index + 1}`, pick("一个自定义 Telegram 命令。", "One custom Telegram command."));
    commandCard.classList.add("repeater-card");
    addField(commandCard, "command", textInput(["channels", "telegram", "customCommands", index, "command"]));
    addField(commandCard, "description", textInput(["channels", "telegram", "customCommands", index, "description"]));
    const removeBtn = document.createElement("button");
    removeBtn.className = "danger";
    removeBtn.textContent = pick("删除命令", "Delete Command");
    removeBtn.addEventListener("click", () => {
      updateConfig((draft) => {
        removeArrayIndex(draft, "channels.telegram.customCommands", index);
      });
    });
    commandCard.appendChild(removeBtn);
    section.appendChild(commandCard);
  });
  const addBtn = document.createElement("button");
  addBtn.className = "ghost";
  addBtn.textContent = pick("新增 Telegram 命令", "Add Telegram Command");
  addBtn.addEventListener("click", () => {
    updateConfig((draft) => {
      const list = ensureArray(draft, "channels.telegram.customCommands");
      list.push({ command: "", description: "" });
    });
  });
  section.appendChild(addBtn);
  return section;
}

function renderDiscord() {
  const wrapper = document.createElement("div");
  wrapper.appendChild(
    sectionTitle(
      "Discord",
      pick(
        "这里覆盖 token、guild/channel allowlist、thread bindings、voice、presence 和 PluralKit。guilds 是 Discord 配置里最重要的精细化层级。",
        "Configure token, guild/channel allowlists, thread bindings, voice, presence, and PluralKit. Guild-level settings are the most important fine-grained layer.",
      ),
    ),
  );

  const base = card(
    pick("基础", "Basics"),
    pick("Discord IDs 在官方 schema 中要求字符串。", "Discord IDs are expected to be strings in the official schema."),
  );
  addField(base, "channels.discord.enabled", checkboxInput("channels.discord.enabled"));
  addField(base, "channels.discord.defaultAccount", textInput("channels.discord.defaultAccount"));
  addField(base, "channels.discord.token", passwordInput("channels.discord.token"));
  addField(base, "channels.discord.proxy", textInput("channels.discord.proxy"));
  addField(base, "channels.discord.allowBots", checkboxInput("channels.discord.allowBots"));
  addField(base, "channels.discord.dangerouslyAllowNameMatching", checkboxInput("channels.discord.dangerouslyAllowNameMatching"));
  addField(base, "channels.discord.defaultTo", textInput("channels.discord.defaultTo"));
  wrapper.appendChild(base);

  const policy = card(
    pick("DM / 群策略", "DM / Group Policy"),
    pick(`replyToMode: ${enumSummary("replyToMode")}，groupPolicy: ${enumSummary("groupPolicy")}`, `replyToMode: ${enumSummary("replyToMode")}, groupPolicy: ${enumSummary("groupPolicy")}`),
  );
  addField(policy, "channels.discord.dmPolicy", selectInput("channels.discord.dmPolicy", "dmPolicy"));
  addField(policy, "channels.discord.allowFrom", listInput("channels.discord.allowFrom"));
  addField(policy, "channels.discord.groupPolicy", selectInput("channels.discord.groupPolicy", "groupPolicy"));
  addField(policy, "channels.discord.replyToMode", selectInput("channels.discord.replyToMode", "replyToMode"));
  addField(policy, "channels.discord.historyLimit", numberInput("channels.discord.historyLimit", { min: 0 }));
  addField(policy, "channels.discord.dmHistoryLimit", numberInput("channels.discord.dmHistoryLimit", { min: 0 }));
  wrapper.appendChild(policy);

  const delivery = card(
    pick("消息表现", "Delivery"),
    pick("streaming / eventQueue / maxLinesPerMessage 都在这里。", "streaming / eventQueue / maxLinesPerMessage live here."),
  );
  addField(delivery, "channels.discord.streaming", selectInput("channels.discord.streaming", "previewStreaming"));
  addField(delivery, "channels.discord.textChunkLimit", numberInput("channels.discord.textChunkLimit", { min: 1 }));
  addField(delivery, "channels.discord.chunkMode", selectInput("channels.discord.chunkMode", "chunkMode"));
  addField(delivery, "channels.discord.maxLinesPerMessage", numberInput("channels.discord.maxLinesPerMessage", { min: 1 }));
  addField(delivery, "channels.discord.mediaMaxMb", numberInput("channels.discord.mediaMaxMb", { min: 0, step: 0.1 }));
  addField(delivery, "channels.discord.ackReactionScope", selectInput("channels.discord.ackReactionScope", "ackReactionScope"));
  addField(delivery, "channels.discord.eventQueue.listenerTimeout", numberInput("channels.discord.eventQueue.listenerTimeout", { min: 1 }));
  addField(delivery, "channels.discord.eventQueue.maxQueueSize", numberInput("channels.discord.eventQueue.maxQueueSize", { min: 1 }));
  addField(delivery, "channels.discord.eventQueue.maxConcurrency", numberInput("channels.discord.eventQueue.maxConcurrency", { min: 1 }));
  wrapper.appendChild(delivery);

  const presence = card(
    pick("Presence / 线程 / Voice", "Presence / Threads / Voice"),
    pick("activityType=1 时要求 activityUrl。", "activityType=1 requires activityUrl."),
  );
  addField(presence, "channels.discord.status", selectInput("channels.discord.status", "discordStatus"));
  addField(presence, "channels.discord.activity", textInput("channels.discord.activity"));
  addField(presence, "channels.discord.activityType", selectInput("channels.discord.activityType", "discordActivityType"));
  addField(presence, "channels.discord.activityUrl", textInput("channels.discord.activityUrl"));
  addField(presence, "channels.discord.threadBindings.enabled", checkboxInput("channels.discord.threadBindings.enabled"));
  addField(presence, "channels.discord.threadBindings.idleHours", numberInput("channels.discord.threadBindings.idleHours", { min: 0 }));
  addField(presence, "channels.discord.threadBindings.maxAgeHours", numberInput("channels.discord.threadBindings.maxAgeHours", { min: 0 }));
  addField(presence, "channels.discord.threadBindings.spawnSubagentSessions", checkboxInput("channels.discord.threadBindings.spawnSubagentSessions"));
  addField(presence, "channels.discord.threadBindings.spawnAcpSessions", checkboxInput("channels.discord.threadBindings.spawnAcpSessions"));
  addField(presence, "channels.discord.intents.presence", checkboxInput("channels.discord.intents.presence"));
  addField(presence, "channels.discord.intents.guildMembers", checkboxInput("channels.discord.intents.guildMembers"));
  addField(presence, "channels.discord.voice.enabled", checkboxInput("channels.discord.voice.enabled"));
  addField(presence, "channels.discord.voice.daveEncryption", checkboxInput("channels.discord.voice.daveEncryption"));
  addField(presence, "channels.discord.voice.decryptionFailureTolerance", numberInput("channels.discord.voice.decryptionFailureTolerance", { min: 0 }));
  addField(presence, "channels.discord.pluralkit.enabled", checkboxInput("channels.discord.pluralkit.enabled"));
  addField(presence, "channels.discord.pluralkit.token", passwordInput("channels.discord.pluralkit.token"));
  addField(presence, "channels.discord.ui.components.accentColor", textInput("channels.discord.ui.components.accentColor", { placeholder: "#D97706" }));
  wrapper.appendChild(presence);

  wrapper.appendChild(renderDiscordGuilds());
  wrapper.appendChild(renderDiscordVoiceAutoJoin());
  return wrapper;
}

function renderDiscordGuilds() {
  const section = card(
    "Discord guilds",
    pick("key 是 guild id。每个 guild 下还有 channels.<channelId> 二级配置。", "Keys are guild ids. Each guild also contains channels.<channelId> nested config."),
  );
  const guilds = getIn(state.config, "channels.discord.guilds", {});
  for (const [guildId] of Object.entries(guilds || {})) {
    section.appendChild(renderDiscordGuildCard(guildId));
  }
  section.appendChild(
    createRecordAddBar("Guild", (guildId) => {
      updateConfig((draft) => {
        const record = ensureRecord(draft, "channels.discord.guilds");
        record[guildId] = { channels: {} };
      });
    }),
  );
  return section;
}

function renderDiscordGuildCard(guildId) {
  const path = ["channels", "discord", "guilds", guildId];
  const cardEl = card(guildId, pick("Guild 级配置。", "Guild-level settings."));
  cardEl.classList.add("repeater-card");
  addField(cardEl, "slug", textInput([...path, "slug"]));
  addField(cardEl, "requireMention", checkboxInput([...path, "requireMention"]));
  addField(cardEl, "reactionNotifications", selectInput([...path, "reactionNotifications"], "discordReactionNotifications"));
  addField(cardEl, "users", listInput([...path, "users"]));
  addField(cardEl, "roles", listInput([...path, "roles"]));

  const channelsEditor = document.createElement("div");
  channelsEditor.className = "nested-block";
  const title = document.createElement("p");
  title.className = "nested-title";
  title.textContent = "guild.channels";
  channelsEditor.appendChild(title);

  const channels = getIn(state.config, [...path, "channels"], {});
  for (const [channelId] of Object.entries(channels || {})) {
    const channelPath = [...path, "channels", channelId];
    const item = card(channelId, pick("Channel 级配置。", "Channel-level settings."));
    item.classList.add("repeater-card", "nested-card");
    addField(item, "allow", checkboxInput([...channelPath, "allow"]));
    addField(item, "requireMention", checkboxInput([...channelPath, "requireMention"]));
    addField(item, "users", listInput([...channelPath, "users"]));
    addField(item, "roles", listInput([...channelPath, "roles"]));
    addField(item, "systemPrompt", textInput([...channelPath, "systemPrompt"], { multiline: true, rows: 4 }));
    addField(item, "includeThreadStarter", checkboxInput([...channelPath, "includeThreadStarter"]));
    addField(item, "autoThread", checkboxInput([...channelPath, "autoThread"]));
    const removeChannelBtn = document.createElement("button");
    removeChannelBtn.className = "danger";
    removeChannelBtn.textContent = pick("删除 Channel", "Delete Channel");
    removeChannelBtn.addEventListener("click", () => {
      updateConfig((draft) => {
        const record = ensureRecord(draft, [...path, "channels"]);
        delete record[channelId];
      });
    });
    item.appendChild(removeChannelBtn);
    channelsEditor.appendChild(item);
  }

  channelsEditor.appendChild(
    createRecordAddBar("Channel", (channelId) => {
      updateConfig((draft) => {
        const record = ensureRecord(draft, [...path, "channels"]);
        record[channelId] = { allow: true };
      });
    }),
  );

  cardEl.appendChild(channelsEditor);

  const footer = document.createElement("div");
  footer.className = "inline-actions";
  const removeBtn = document.createElement("button");
  removeBtn.className = "danger";
  removeBtn.textContent = pick("删除 Guild", "Delete Guild");
  removeBtn.addEventListener("click", () => {
    updateConfig((draft) => {
      const record = ensureRecord(draft, "channels.discord.guilds");
      delete record[guildId];
    });
  });
  footer.appendChild(removeBtn);
  cardEl.appendChild(footer);
  return cardEl;
}

function renderDiscordVoiceAutoJoin() {
  const section = card(
    "voice.autoJoin",
    pick("数组项由 guildId / channelId 组成。", "Entries are made of guildId / channelId."),
  );
  const entries = getIn(state.config, "channels.discord.voice.autoJoin", []);
  entries.forEach((entry, index) => {
    const item = card(`autoJoin ${index + 1}`, pick("开机自动加入的语音频道。", "Voice channel to auto-join on startup."));
    item.classList.add("repeater-card");
    addField(item, "guildId", textInput(["channels", "discord", "voice", "autoJoin", index, "guildId"]));
    addField(item, "channelId", textInput(["channels", "discord", "voice", "autoJoin", index, "channelId"]));
    const removeBtn = document.createElement("button");
    removeBtn.className = "danger";
    removeBtn.textContent = pick("删除 autoJoin", "Delete autoJoin");
    removeBtn.addEventListener("click", () => {
      updateConfig((draft) => {
        removeArrayIndex(draft, "channels.discord.voice.autoJoin", index);
      });
    });
    item.appendChild(removeBtn);
    section.appendChild(item);
  });
  const addBtn = document.createElement("button");
  addBtn.className = "ghost";
  addBtn.textContent = pick("新增 voice.autoJoin", "Add voice.autoJoin");
  addBtn.addEventListener("click", () => {
    updateConfig((draft) => {
      const list = ensureArray(draft, "channels.discord.voice.autoJoin");
      list.push({ guildId: "", channelId: "" });
    });
  });
  section.appendChild(addBtn);
  return section;
}

function renderAdvanced() {
  const wrapper = document.createElement("div");
  wrapper.appendChild(
    sectionTitle(
      pick("高级 JSON", "Advanced JSON"),
      pick(
        "为了覆盖尽量完整的 OpenClaw 根配置，这里保留根节点级 JSON 编辑器。适合 auth/models/tools/session/plugins/cron/hooks 等复杂块。",
        "Root-level JSON editors for the rest of the OpenClaw config, including auth/models/tools/session/plugins/cron/hooks and other complex blocks.",
      ),
    ),
  );

  for (const section of state.schema.rootJsonSections || []) {
    wrapper.appendChild(jsonInputSection(section.key, section.key));
  }
  return wrapper;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;");
}

function renderNav() {
  dom.nav.innerHTML = "";
  NAV_ITEMS.forEach((item) => {
    const button = document.createElement("button");
    button.className = `nav-item ${state.selectedSection === item.id ? "active" : ""}`;
    button.textContent = state.locale === "en" ? item.label.en : item.label.zh;
    button.addEventListener("click", () => {
      state.selectedSection = item.id;
      render();
    });
    dom.nav.appendChild(button);
  });
}

function renderDocs() {
  dom.docsLinks.innerHTML = "";
  for (const [label, href] of Object.entries(state.schema.docs || {})) {
    const link = document.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noreferrer";
    const item = DOC_LABELS[label];
    link.textContent = item ? (state.locale === "en" ? item.en : item.zh) : label;
    dom.docsLinks.appendChild(link);
  }
}

function renderEditor() {
  dom.editor.innerHTML = "";
  let content;
  switch (state.selectedSection) {
    case "gateway":
      content = renderGateway();
      break;
    case "messages":
      content = renderMessages();
      break;
    case "agents-defaults":
      content = renderAgentsDefaults();
      break;
    case "agents-list":
      content = renderAgentsList();
      break;
    case "bindings":
      content = renderBindings();
      break;
    case "feishu":
      content = renderFeishu();
      break;
    case "telegram":
      content = renderTelegram();
      break;
    case "discord":
      content = renderDiscord();
      break;
    case "advanced":
      content = renderAdvanced();
      break;
    case "overview":
    default:
      content = renderOverview();
      break;
  }
  dom.editor.appendChild(content);
}

function renderPreview() {
  if (dom.jsonPreview.value !== state.jsonDraft) {
    dom.jsonPreview.value = state.jsonDraft;
  }
  dom.jsonStatus.textContent = state.jsonError ? `${t("jsonError")}: ${state.jsonError}` : t("jsonReady");
  dom.jsonStatus.className = state.jsonError ? "error-text" : "";
}

function renderHeader() {
  const valid = state.validation?.valid ? pick("通过", "Passed") : pick("未通过", "Failed");
  const channels = Object.keys(state.config?.channels || {}).join(state.locale === "en" ? ", " : "、") || pick("无", "None");
  dom.topbarSubtitle.textContent = pick(
    `${state.configPath} | 校验结果：${valid} | Agent 数：${state.config?.agents?.list?.length || 0} | 已配置渠道：${channels}`,
    `${state.configPath} | Validation: ${valid} | Agents: ${state.config?.agents?.list?.length || 0} | Channels: ${channels}`,
  );
}

function renderChrome() {
  document.title = `OpenClaw Config Studio | ${state.locale === "en" ? "Visual Config Studio" : "中文可视化配置台"}`;
  dom.topbarEyebrow.textContent = t("eyebrow");
  dom.topbarTitle.textContent = t("title");
  dom.navKicker.textContent = t("navKicker");
  dom.docsKicker.textContent = t("docsKicker");
  dom.previewKicker.textContent = t("previewKicker");
  dom.previewTitle.textContent = t("previewTitle");
  dom.langToggleBtn.textContent = state.locale === "en" ? "中文" : "EN";
  dom.reloadBtn.textContent = t("reloadBtn");
  dom.validateBtn.textContent = t("validateBtn");
  dom.saveBtn.textContent = t("saveBtn");
  dom.forceSaveBtn.textContent = t("forceSaveBtn");
  dom.refreshPreviewBtn.textContent = t("refreshPreviewBtn");
  dom.applyPreviewBtn.textContent = t("applyPreviewBtn");
}

function render() {
  if (!state.config || !state.schema) {
    return;
  }
  renderChrome();
  renderBanner();
  renderHeader();
  renderNav();
  renderDocs();
  renderEditor();
  renderPreview();
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload.error || response.statusText);
    error.payload = payload;
    throw error;
  }
  return payload;
}

async function loadState() {
  clearBanner();
  setBanner("info", pick("正在读取 openclaw.json ...", "Loading openclaw.json ..."));
  const payload = await fetchJson("/api/state");
  state.configPath = payload.configPath;
  state.config = payload.config;
  state.schema = payload.schema;
  state.validation = payload.validation;
  state.legacyBindings = payload.legacyBindings || [];
  state.backups = payload.backups || [];
  state.studioMeta = payload.studioMeta || { feishuGroupNames: {} };
  state.advancedDrafts = {};
  syncPreviewFromConfig();
  clearBanner();
  render();
  loadStudioStatus().catch(() => {});
}

async function loadStudioStatus() {
  const payload = await fetchJson("/api/studio/status");
  state.studio.status = payload;
  render();
}

async function loadStudioLogs() {
  setBanner("info", pick("正在读取配置台日志...", "Loading studio logs..."));
  const payload = await fetchJson("/api/studio/logs");
  state.studio.logs = payload.text || "";
  setBanner("success", pick("配置台日志已刷新。", "Studio logs refreshed."));
  render();
}

async function controlStudio(action) {
  setBanner(
    "info",
    action === "restart" ? pick("正在重启配置台...", "Restarting studio...") : pick("正在停止配置台...", "Stopping studio..."),
  );
  const payload = await fetchJson("/api/studio/control", {
    method: "POST",
    body: JSON.stringify({ action }),
  });
  if (action === "restart") {
    setBanner("info", pick("配置台正在重启，页面会短暂断开，1 秒后自动重新连接。", "Studio is restarting. This page will reconnect in about 1 second."));
    window.setTimeout(() => {
      window.location.reload();
    }, 1000);
    return payload;
  }
  setBanner("info", pick("配置台已停止。之后重新进入请执行 `openclaw visual`。", "Studio stopped. Run `openclaw visual` to open it again."));
  return payload;
}

async function validateCurrent() {
  setBanner("info", pick("正在调用本机 OpenClaw 校验配置...", "Validating with the local OpenClaw CLI..."));
  const validation = await fetchJson("/api/validate", {
    method: "POST",
    body: JSON.stringify({ config: state.config }),
  });
  state.validation = validation;
  if (validation.valid) {
    setBanner("success", pick("校验通过。", "Validation passed."));
  } else {
    setBanner("error", pick(`校验失败，共 ${validation.issues.length} 个问题。`, `Validation failed with ${validation.issues.length} issue(s).`));
  }
  render();
}

async function saveCurrent(force = false) {
  setBanner("info", force ? pick("正在强制保存...", "Force saving...") : pick("正在保存并校验...", "Saving and validating..."));
  try {
    const payload = await fetchJson("/api/save", {
      method: "POST",
      body: JSON.stringify({ config: state.config, force }),
    });
    state.configPath = payload.state.configPath;
    state.config = payload.state.config;
    state.schema = payload.state.schema;
    state.validation = payload.state.validation;
    state.legacyBindings = payload.state.legacyBindings || [];
    state.backups = payload.state.backups || [];
    state.studioMeta = payload.state.studioMeta || { feishuGroupNames: {} };
    state.advancedDrafts = {};
    syncPreviewFromConfig();
    setBanner(
      "success",
      force
        ? pick(`强制保存完成，备份已创建: ${payload.backupPath}`, `Force save completed. Backup created: ${payload.backupPath}`)
        : pick(`保存完成，备份已创建: ${payload.backupPath}`, `Save completed. Backup created: ${payload.backupPath}`),
    );
    render();
  } catch (error) {
    if (error.payload?.validation) {
      state.validation = error.payload.validation;
      setBanner("error", pick("保存前校验未通过。你可以先修正错误，或明确使用“强制保存”。", "Validation failed before save. Fix the issues or explicitly use force save."));
      render();
      return;
    }
    setBanner("error", error.message);
  }
}

function applyPreviewJson() {
  const parsed = tryParseJson(dom.jsonPreview.value);
  if (!parsed.ok) {
    state.jsonError = parsed.error;
    renderPreview();
    setBanner("error", pick(`右侧 JSON 解析失败: ${parsed.error}`, `Preview JSON parse failed: ${parsed.error}`));
    return;
  }
  state.config = parsed.value;
  state.schema = {
    ...state.schema,
    dynamic: deriveDynamic(parsed.value),
  };
  state.advancedDrafts = {};
  state.jsonError = "";
  syncPreviewFromConfig();
  setBanner("success", pick("已用右侧 JSON 覆盖左侧表单。", "Applied preview JSON to the form."));
  render();
}

function deriveDynamic(config) {
  const modelOptions = [];
  for (const [providerId, provider] of Object.entries(config.models?.providers || {})) {
    for (const model of provider?.models || []) {
      if (model?.id) {
        modelOptions.push({ value: `${providerId}/${model.id}`, label: `${providerId}/${model.id}` });
      }
    }
  }
  return {
    modelOptions,
    agentOptions: (config.agents?.list || []).map((agent) => ({ value: agent.id, label: agent.id })),
    channelOptions: [
      ...new Set([
        "feishu",
        "telegram",
        "discord",
        ...Object.keys(config.channels || {}),
        ...((config.bindings || []).map((binding) => binding?.match?.channel).filter(Boolean)),
      ]),
    ].map((value) => ({ value, label: value })),
  };
}

dom.reloadBtn.addEventListener("click", () => {
  loadState().catch((error) => setBanner("error", error.message));
});

dom.validateBtn.addEventListener("click", () => {
  validateCurrent().catch((error) => setBanner("error", error.message));
});

dom.saveBtn.addEventListener("click", () => {
  saveCurrent(false).catch((error) => setBanner("error", error.message));
});

dom.forceSaveBtn.addEventListener("click", () => {
  saveCurrent(true).catch((error) => setBanner("error", error.message));
});

dom.refreshPreviewBtn.addEventListener("click", () => {
  syncPreviewFromConfig();
  renderPreview();
  setBanner("info", pick("右侧 JSON 已重置为左侧当前状态。", "The preview JSON was reset to the current form state."));
});

dom.applyPreviewBtn.addEventListener("click", applyPreviewJson);

dom.langToggleBtn.addEventListener("click", () => {
  setLocale(state.locale === "en" ? "zh" : "en");
});

dom.jsonPreview.addEventListener("input", () => {
  state.jsonDraft = dom.jsonPreview.value;
  const parsed = tryParseJson(state.jsonDraft);
  state.jsonError = parsed.ok ? "" : parsed.error;
  renderPreview();
});

renderChrome();
loadState().catch((error) => {
  setBanner("error", error.message);
});
