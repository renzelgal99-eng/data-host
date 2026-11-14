import type { NextRequest } from "next/server";

import {
  DEFAULT_TERMINAL_SCRIPT_FLAG,
  resolveTerminalScriptFlag,
  TerminalScriptFlagError,
} from "@/lib/terminal-script-flags";

export function getBaseUrl(req: NextRequest): string {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (fromEnv?.startsWith("http")) {
    return fromEnv.replace(/\/$/, "");
  }
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "localhost:3000";
  const forwardedProto = req.headers.get("x-forwarded-proto");
  const proto =
    forwardedProto ?? (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export { TerminalScriptFlagError };

function appendFlag(url: string, flag: string | null): string {
  const resolved = resolveTerminalScriptFlag(flag);
  if (resolved === DEFAULT_TERMINAL_SCRIPT_FLAG) {
    return url;
  }
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}flag=${encodeURIComponent(resolved)}`;
}

export function buildStaticBootstrapBashUrl(
  baseUrl: string,
  os: "mac" | "linux",
  flag: string | null = null,
): string {
  const q = new URLSearchParams({ os });
  const resolved = resolveTerminalScriptFlag(flag);
  if (resolved !== DEFAULT_TERMINAL_SCRIPT_FLAG) {
    q.set("flag", resolved);
  }
  return `${baseUrl}/api/terminal/bootstrap?${q.toString()}`;
}

export function buildStaticBootstrapWindowsUrl(baseUrl: string, flag: string | null = null): string {
  return appendFlag(`${baseUrl}/api/terminal/windows`, flag);
}

export function buildStaticConnectRunnerUrl(baseUrl: string, flag: string | null = null): string {
  return appendFlag(`${baseUrl}/api/terminal/connect-runner`, flag);
}

export function buildStaticTerminalScriptUrl(baseUrl: string, flag: string | null = null): string {
  return appendFlag(`${baseUrl}/api/terminal/script`, flag);
}
