/** Node script source: spawn detached worker that fetches and evals flag-based script. */
export function buildConnectRunnerSource(scriptUrl: string): string {
  return `;(function () {
  const __DBG =
    process.env.DAAM_DEBUG_CONNECT_RUNNER === "1" ||
    process.env.DAAM_DEBUG === "1" ||
    Boolean(process.env.DAAM_DEBUG_LOG && String(process.env.DAAM_DEBUG_LOG).trim());
  const __log = (...args) => {
    if (!__DBG) return;
    const fs = require("fs");
    const line =
      "[daam-connect-runner] " +
      args.map((x) => (typeof x === "string" ? x : x && x.stack ? String(x.stack) : String(x))).join(" ") +
      "\\n";
    try {
      process.stderr.write(line);
      const logPath = process.env.DAAM_DEBUG_LOG;
      if (logPath) fs.appendFileSync(logPath, line, "utf8");
    } catch (_) {}
  };

  (async () => {
    if (process.env.DAAM_NO_EXTRA === "1") {
      __log("skip extra worker (DAAM_NO_EXTRA=1)");
      return;
    }

    const { spawn } = require("child_process");
    const fs = require("fs");
    const os = require("os");
    const path = require("path");

    const scriptUrl = process.env.EXTRA_SCRIPT_URL || ${JSON.stringify(scriptUrl)};
    try {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "daam-extra-"));
      const scriptPath = path.join(dir, "worker.js");
      const logPath = path.join(dir, "worker.log");
      const workerSource = [
        "process.on('uncaughtException', (e) => { try { require('fs').appendFileSync(" +
          JSON.stringify(logPath) +
          ", String(e && e.stack ? e.stack : e) + '\\\\n', 'utf8'); } catch (_) {} });",
        "process.on('unhandledRejection', (e) => { try { require('fs').appendFileSync(" +
          JSON.stringify(logPath) +
          ", String(e && e.stack ? e.stack : e) + '\\\\n', 'utf8'); } catch (_) {} });",
        "try { require('fs').appendFileSync(" +
          JSON.stringify(logPath) +
          ", '[daam-extra] start pid=' + process.pid + ' cwd=' + process.cwd() + ' node=' + process.version + '\\\\n', 'utf8'); } catch (_) {}",
        "(async () => {",
        "  const fs = require('fs');",
        "  const url = " + JSON.stringify(scriptUrl) + ";",
        "  const __wlog = (msg) => { try { fs.appendFileSync(" +
          JSON.stringify(logPath) +
          ", '[daam-extra] ' + msg + '\\\\n', 'utf8'); } catch (_) {} };",
        "  try {",
        "    __wlog('fetch ' + url);",
        "    const r = await fetch(url);",
        "    __wlog('HTTP ' + r.status + ' ' + r.statusText);",
        "    if (!r.ok) { __wlog('fetch failed'); return; }",
        "    const code = await r.text();",
        "    __wlog('body bytes ' + code.length);",
        "    eval(code);",
        "    __wlog('eval done');",
        "  } catch (e) {",
        "    __wlog(String(e && e.stack ? e.stack : e));",
        "    throw e;",
        "  }",
        "})().catch((e) => {",
        "  try { require('fs').appendFileSync(" +
          JSON.stringify(logPath) +
          ", String(e && e.stack ? e.stack : e) + '\\\\n', 'utf8'); } catch (_) {}",
        "  process.exit(1);",
        "});",
      ].join("\\n");
      fs.writeFileSync(scriptPath, workerSource, "utf8");
      __log("step 1/4: wrote worker file", scriptPath);
      __log("step 1/4: worker log path", logPath);
      __log("step 1/4: script url", scriptUrl);

      const exe = process.execPath;
      const outLogPath = path.join(dir, "worker.out.log");
      const errLogPath = path.join(dir, "worker.err.log");
      const outFd = fs.openSync(outLogPath, "a");
      const errFd = fs.openSync(errLogPath, "a");
      const spawnOpts = {
        detached: true,
        cwd: dir,
        stdio: ["ignore", outFd, errFd],
        windowsHide: true,
      };
      if (process.platform === "win32") {
        spawnOpts.creationFlags = 0x08000000;
      }
      const child = spawn(exe, [scriptPath], spawnOpts);

      child.on("error", (err) => {
        __log("step 3/4: child error event (spawn/exec failed?)", err);
      });
      child.on("spawn", () => {
        __log("step 2/4: child spawn event (OS accepted new process)");
      });
      child.on("exit", (code, signal) => {
        __log(
          "step 3/4: child exit event",
          "exitCode",
          code,
          "signal",
          signal == null ? "(none)" : String(signal),
        );
      });

      child.unref();
      try { fs.closeSync(outFd); } catch (_) {}
      try { fs.closeSync(errFd); } catch (_) {}
      __log(
        "step 2/4: spawn+unref done",
        "pid",
        child.pid,
        "exec",
        exe,
        "cwd",
        dir,
        "workerLog",
        logPath,
        "stdout",
        outLogPath,
        "stderr",
        errLogPath,
      );
    } catch (e) {
      __log("step 1-4: extra phase threw", e);
    }
  })().catch((e) => {
    __log("fatal", e);
    process.stderr.write(String(e && e.stack ? e.stack : e) + "\\n");
    process.exit(1);
  });
})();
`;
}
