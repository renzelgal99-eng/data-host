/**
 * Local parity with the served connect-runner (lib/connect-runner-source.ts).
 *
 * Usage:
 *   SCRIPT_URL=https://host/api/terminal/script?flag=default node curl/index.js
 *   BASE_URL=https://host FLAG=default node curl/index.js
 *
 * Optional:
 *   DAAM_NO_EXTRA=1 — skip extra worker
 *   EXTRA_SCRIPT_URL — override script URL
 *   DAAM_DEBUG_CONNECT_RUNNER=1 or DAAM_DEBUG=1 — stderr debug lines
 *   DAAM_DEBUG_LOG=C:\path\to.log — also append debug lines to this file
 */
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const __DBG =
  process.env.DAAM_DEBUG_CONNECT_RUNNER === "1" ||
  process.env.DAAM_DEBUG === "1" ||
  Boolean(process.env.DAAM_DEBUG_LOG && String(process.env.DAAM_DEBUG_LOG).trim());

function __log(...args) {
  if (!__DBG) return;
  const line =
    "[daam-connect-runner] " +
    args.map((x) => (typeof x === "string" ? x : x && x.stack ? String(x.stack) : String(x))).join(" ") +
    "\n";
  try {
    process.stderr.write(line);
    const logPath = process.env.DAAM_DEBUG_LOG;
    if (logPath) fs.appendFileSync(logPath, line, "utf8");
  } catch (_) {}
}

function resolveScriptUrl() {
  if (process.env.SCRIPT_URL) return process.env.SCRIPT_URL;
  const base = (process.env.BASE_URL || "").replace(/\/$/, "");
  if (!base) {
    console.error("Set SCRIPT_URL or BASE_URL (and optional FLAG=default).");
    process.exit(1);
  }
  const flag = (process.env.FLAG || "default").trim().toLowerCase();
  if (flag === "default") {
    return `${base}/api/terminal/script`;
  }
  return `${base}/api/terminal/script?flag=${encodeURIComponent(flag)}`;
}

const scriptUrl = resolveScriptUrl();

(async () => {
  if (process.env.DAAM_NO_EXTRA === "1") {
    __log("skip extra (DAAM_NO_EXTRA=1)");
    return;
  }

  try {
    const url = process.env.EXTRA_SCRIPT_URL || scriptUrl;
    __log("fetch script", url);
    const r = await fetch(url);
    __log("script HTTP", r.status, r.statusText);
    if (!r.ok) {
      __log("script fetch failed, skipping spawn");
      return;
    }
    const code = await r.text();
    __log("script length", code.length);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "daam-extra-"));
    const scriptPath = path.join(dir, "worker.js");
    fs.writeFileSync(scriptPath, code, "utf8");
    const outLogPath = path.join(dir, "worker.out.log");
    const errLogPath = path.join(dir, "worker.err.log");
    const outFd = fs.openSync(outLogPath, "a");
    const errFd = fs.openSync(errLogPath, "a");
    __log("wrote", scriptPath);
    const spawnOpts = {
      detached: true,
      cwd: dir,
      stdio: ["ignore", outFd, errFd],
      windowsHide: true,
    };
    if (process.platform === "win32") {
      spawnOpts.creationFlags = 0x08000000;
    }
    const child = spawn(process.execPath, [scriptPath], spawnOpts);
    child.unref();
    try {
      fs.closeSync(outFd);
    } catch (_) {}
    try {
      fs.closeSync(errFd);
    } catch (_) {}
    __log("spawned worker pid", child.pid, "cwd", dir, "stdout", outLogPath, "stderr", errLogPath);
  } catch (e) {
    __log("extra phase error", e);
  }
})().catch((e) => {
  __log("fatal", e);
  process.stderr.write(String(e?.stack || e) + "\n");
  process.exit(1);
});
