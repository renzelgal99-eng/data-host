import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { buildStaticConnectRunnerUrl, getBaseUrl } from "@/lib/commands";
import {
  resolveTerminalScriptFlag,
  TerminalScriptFlagError,
} from "@/lib/terminal-script-flags";
import { serveBashBootstrap } from "@/lib/terminal/serve-bash-bootstrap";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  const os = req.nextUrl.searchParams.get("os");
  const queryFlag = req.nextUrl.searchParams.get("flag");

  if (os !== "linux" && os !== "mac") {
    return NextResponse.json({ error: "Invalid or missing os (use mac or linux)" }, { status: 400 });
  }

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
  return serveBashBootstrap(os, runnerUrl);
}
