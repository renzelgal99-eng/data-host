import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { buildConnectRunnerSource } from "@/lib/connect-runner-source";
import { buildStaticTerminalScriptUrl, getBaseUrl } from "@/lib/commands";
import { redactConnectRunnerSourceForLog } from "@/lib/redact-runner-log";
import {
  resolveTerminalScriptFlag,
  TerminalScriptFlagError,
} from "@/lib/terminal-script-flags";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

function maybeLogRunnerSource(flag: string, body: string) {
  const mode = process.env.DAAM_SERVER_LOG_RUNNER?.trim().toLowerCase();
  if (!mode || mode === "0" || mode === "false") return;

  const redacted = redactConnectRunnerSourceForLog(body);
  if (mode === "full") {
    console.info("[connect-runner GET] flag=%s bytes=%d\n%s", flag, body.length, redacted);
    return;
  }
  console.info(
    "[connect-runner GET] flag=%s bytes=%d head (redacted)=\n%s%s",
    flag,
    body.length,
    redacted.slice(0, 800),
    body.length > 800 ? "\n...(truncated; set DAAM_SERVER_LOG_RUNNER=full)\n" : "\n",
  );
}

export async function serveConnectRunner(req: NextRequest): Promise<Response> {
  const queryFlag = req.nextUrl.searchParams.get("flag");

  let flag: string;
  try {
    flag = resolveTerminalScriptFlag(queryFlag);
  } catch (e) {
    if (e instanceof TerminalScriptFlagError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }

  const baseUrl = getBaseUrl(req);
  const scriptUrl = buildStaticTerminalScriptUrl(baseUrl, flag);
  const body = buildConnectRunnerSource(scriptUrl);
  maybeLogRunnerSource(flag, body);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      ...NO_STORE,
    },
  });
}
