import type { NextRequest } from "next/server";

import { serveTerminalScript } from "@/lib/terminal/serve-terminal-script";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  return serveTerminalScript(req);
}
