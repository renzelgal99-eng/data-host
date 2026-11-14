import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { buildStaticConnectRunnerUrl, getBaseUrl } from "@/lib/commands";
import {
  resolveTerminalScriptFlag,
  TerminalScriptFlagError,
} from "@/lib/terminal-script-flags";
import { serveWindowsBootstrap } from "@/lib/terminal/serve-windows-bootstrap";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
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
  const runnerUrl = buildStaticConnectRunnerUrl(baseUrl, flag);
  return serveWindowsBootstrap(runnerUrl);
}
