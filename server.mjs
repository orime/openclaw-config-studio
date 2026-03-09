import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rm, stat, writeFile, copyFile } from "node:fs/promises";
import { existsSync, openSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildStudioSchema } from "./schema.mjs";

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, "public");

const PORT = Number(process.env.OPENCLAW_CONFIG_STUDIO_PORT || 18896);
const CONFIG_PATH = process.env.OPENCLAW_STUDIO_CONFIG_PATH || path.resolve(process.cwd(), "openclaw.json");
const BACKUP_DIR = path.dirname(CONFIG_PATH);
const OPENCLAW_BIN = process.env.OPENCLAW_BIN || "openclaw";
const DATA_DIR = path.join(__dirname, "data");
const META_PATH = path.join(DATA_DIR, "studio-meta.json");
const RUN_DIR = path.join(__dirname, "run");
const STUDIO_LOG_PATH = process.env.OPENCLAW_STUDIO_LOG_PATH || path.join(RUN_DIR, "server.log");
const STUDIO_STARTED_AT = new Date().toISOString();

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

async function readJsonFile(filePath) {
  const raw = await readFile(filePath, "utf8");
  return JSON.parse(raw);
}

async function readStudioMeta() {
  await mkdir(DATA_DIR, { recursive: true });
  if (!existsSync(META_PATH)) {
    return {
      feishuGroupNames: {},
    };
  }
  try {
    return await readJsonFile(META_PATH);
  } catch {
    return {
      feishuGroupNames: {},
    };
  }
}

async function writeStudioMeta(studioMeta) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(META_PATH, `${JSON.stringify(studioMeta, null, 2)}\n`, "utf8");
  return studioMeta;
}

function studioStatusPayload() {
  return {
    ok: true,
    pid: process.pid,
    port: PORT,
    url: `http://127.0.0.1:${PORT}`,
    configPath: CONFIG_PATH,
    logPath: STUDIO_LOG_PATH,
    startedAt: STUDIO_STARTED_AT,
  };
}

async function readTail(filePath, maxLines = 120) {
  if (!existsSync(filePath)) {
    return "";
  }
  const raw = await readFile(filePath, "utf8");
  return raw.split(/\r?\n/).slice(-maxLines).join("\n").trim();
}

async function restartStudioProcess() {
  await mkdir(RUN_DIR, { recursive: true });
  const stdoutFd = openSync(STUDIO_LOG_PATH, "a");
  const child = spawn(process.execPath, [__filename], {
    cwd: path.dirname(CONFIG_PATH),
    env: process.env,
    detached: true,
    stdio: ["ignore", stdoutFd, stdoutFd],
  });
  child.unref();
  return child.pid;
}

function jsonResponse(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload));
}

async function readRequestJson(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) {
    return {};
  }
  return JSON.parse(raw);
}

function normalizeValidationOutput(output) {
  const text = (output || "").replace(/\r/g, "");
  const lines = text.split("\n");
  const issues = [];
  let inProblem = false;
  for (const line of lines) {
    if (line.startsWith("Problem:")) {
      inProblem = true;
      continue;
    }
    if (inProblem) {
      const match = line.match(/^\s*-\s+(.*)$/);
      if (match) {
        issues.push(match[1]);
        continue;
      }
      if (line.trim() === "") {
        continue;
      }
      if (!line.startsWith(" ")) {
        inProblem = false;
      }
    }
  }

  if (issues.length === 0) {
    for (const line of lines) {
      const match = line.match(/^\s*-\s+(.*)$/);
      if (match) {
        issues.push(match[1]);
      }
    }
  }

  return {
    issues: [...new Set(issues)],
    text,
  };
}

export async function validateConfig(config) {
  const tempDir = path.join(os.tmpdir(), "openclaw-config-studio");
  await mkdir(tempDir, { recursive: true });
  const tempFile = path.join(tempDir, `${randomUUID()}.json`);

  await writeFile(tempFile, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  try {
    await execFileAsync(OPENCLAW_BIN, ["config", "file"], {
      env: {
        ...process.env,
        OPENCLAW_CONFIG_PATH: tempFile,
      },
      timeout: 20000,
      maxBuffer: 1024 * 1024 * 4,
    });
    return {
      valid: true,
      issues: [],
      output: "",
    };
  } catch (error) {
    const combined = `${error.stdout || ""}\n${error.stderr || ""}`.trim();
    const normalized = normalizeValidationOutput(combined);
    return {
      valid: false,
      issues: normalized.issues,
      output: normalized.text,
    };
  } finally {
    await rm(tempFile, { force: true });
  }
}

function listLegacyBindings(config) {
  return (config.bindings ?? [])
    .map((binding, index) => ({ binding, index }))
    .filter(({ binding }) => !binding?.agentId || !binding?.match);
}

async function listBackups() {
  const entries = await readdir(BACKUP_DIR);
  return entries
    .filter((name) => name.startsWith(`${path.basename(CONFIG_PATH)}.bak.config-studio-`))
    .sort()
    .reverse()
    .slice(0, 10);
}

export async function loadState() {
  const config = await readJsonFile(CONFIG_PATH);
  const validation = await validateConfig(config);
  return {
    configPath: CONFIG_PATH,
    config,
    validation,
    schema: buildStudioSchema(config),
    legacyBindings: listLegacyBindings(config),
    backups: await listBackups(),
    studioMeta: await readStudioMeta(),
  };
}

export async function saveConfig(config) {
  const timestamp = new Date().toISOString().replaceAll(":", "").replaceAll(".", "");
  const backupPath = path.join(
    BACKUP_DIR,
    `${path.basename(CONFIG_PATH)}.bak.config-studio-${timestamp}`,
  );

  if (existsSync(CONFIG_PATH)) {
    await copyFile(CONFIG_PATH, backupPath);
  }

  await writeFile(CONFIG_PATH, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  return backupPath;
}

function sendStaticFile(res, filePath) {
  return readFile(filePath)
    .then((content) => {
      const ext = path.extname(filePath);
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(content);
    })
    .catch(() => {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
    });
}

export const server = createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);

    if (req.method === "GET" && requestUrl.pathname === "/api/state") {
      jsonResponse(res, 200, await loadState());
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/validate") {
      const body = await readRequestJson(req);
      if (!body?.config || typeof body.config !== "object") {
        jsonResponse(res, 400, { error: "config payload missing" });
        return;
      }
      jsonResponse(res, 200, await validateConfig(body.config));
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/save") {
      const body = await readRequestJson(req);
      const config = body?.config;
      const force = body?.force === true;

      if (!config || typeof config !== "object") {
        jsonResponse(res, 400, { error: "config payload missing" });
        return;
      }

      const validation = await validateConfig(config);
      if (!validation.valid && !force) {
        jsonResponse(res, 422, {
          error: "validation_failed",
          validation,
        });
        return;
      }

      const backupPath = await saveConfig(config);
      jsonResponse(res, 200, {
        ok: true,
        backupPath,
        validation,
        state: await loadState(),
      });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/meta") {
      const body = await readRequestJson(req);
      const studioMeta = body?.studioMeta;
      if (!studioMeta || typeof studioMeta !== "object") {
        jsonResponse(res, 400, { error: "studioMeta payload missing" });
        return;
      }
      await writeStudioMeta(studioMeta);
      jsonResponse(res, 200, {
        ok: true,
        studioMeta: await readStudioMeta(),
      });
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/api/health") {
      const stats = existsSync(CONFIG_PATH) ? await stat(CONFIG_PATH) : null;
      jsonResponse(res, 200, {
        ok: true,
        configPath: CONFIG_PATH,
        configExists: Boolean(stats),
        updatedAt: stats?.mtime?.toISOString() ?? null,
      });
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/api/studio/status") {
      jsonResponse(res, 200, studioStatusPayload());
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/api/studio/logs") {
      const lines = Math.max(20, Math.min(400, Number(requestUrl.searchParams.get("lines") || 120)));
      jsonResponse(res, 200, {
        ok: true,
        logPath: STUDIO_LOG_PATH,
        text: await readTail(STUDIO_LOG_PATH, lines),
      });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/studio/control") {
      const body = await readRequestJson(req);
      const action = String(body?.action || "").trim();
      if (action === "restart") {
        const nextPid = await restartStudioProcess();
        jsonResponse(res, 200, {
          ok: true,
          action,
          nextPid,
          url: `http://127.0.0.1:${PORT}`,
        });
        setTimeout(() => {
          process.exit(0);
        }, 150);
        return;
      }
      if (action === "stop") {
        jsonResponse(res, 200, {
          ok: true,
          action,
        });
        setTimeout(() => {
          process.exit(0);
        }, 150);
        return;
      }
      jsonResponse(res, 400, { error: "unsupported action" });
      return;
    }

    const relativePath = requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname;
    const resolvedPath = path.normalize(path.join(publicDir, relativePath));
    if (!resolvedPath.startsWith(publicDir)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }

    await sendStaticFile(res, resolvedPath);
  } catch (error) {
    jsonResponse(res, 500, {
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

export function startServer() {
  server.listen(PORT, "127.0.0.1", () => {
    console.log(
      JSON.stringify({
        ok: true,
        port: PORT,
        url: `http://127.0.0.1:${PORT}`,
        configPath: CONFIG_PATH,
      }),
    );
  });
}

const entryPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (entryPath === __filename) {
  startServer();
}
