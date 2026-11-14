import type { NextRequest } from "next/server";

import { serveConnectRunner } from "@/lib/terminal/serve-connect-runner";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  return serveConnectRunner(req);
}
