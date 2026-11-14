import { readFileSync } from "fs";
import { join } from "path";
import { NextResponse } from "next/server";

const BOOTSTRAP_DIR = join(process.cwd(), "lib", "terminal-bootstrap");
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function serveWindowsBootstrap(connectRunnerUrl: string): Promise<Response> {
  const body = readFileSync(join(BOOTSTRAP_DIR, "bootstrap-windows.ps1"), "utf8").replaceAll(
    "__CONNECT_RUNNER_URL__",
    connectRunnerUrl,
  );

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      ...NO_STORE,
    },
  });
}
