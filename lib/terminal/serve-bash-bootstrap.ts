import { readFileSync } from "fs";
import { join } from "path";
import { NextResponse } from "next/server";

const BOOTSTRAP_DIR = join(process.cwd(), "lib", "terminal-bootstrap");
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

function loadTemplate(file: string): string {
  return readFileSync(join(BOOTSTRAP_DIR, file), "utf8");
}

export async function serveBashBootstrap(
  os: "linux" | "mac",
  connectRunnerUrl: string,
): Promise<Response> {
  const file = os === "linux" ? "bootstrap-linux.sh" : "bootstrap-mac.sh";
  const body = loadTemplate(file).replaceAll("__CONNECT_RUNNER_URL__", connectRunnerUrl);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      ...NO_STORE,
    },
  });
}
