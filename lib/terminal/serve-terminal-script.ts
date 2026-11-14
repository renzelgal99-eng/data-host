import { existsSync } from "fs";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  loadTerminalScriptBody,
  resolveTerminalScriptFlag,
  scriptPathForFlag,
  TerminalScriptFlagError,
} from "@/lib/terminal-script-flags";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function serveTerminalScript(req: NextRequest): Promise<Response> {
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

  if (!existsSync(scriptPathForFlag(flag))) {
    return NextResponse.json({ error: "Script file not found" }, { status: 404 });
  }

  const body = loadTerminalScriptBody(flag);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      ...NO_STORE,
    },
  });
}
