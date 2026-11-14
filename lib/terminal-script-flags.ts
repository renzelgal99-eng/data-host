import { readFileSync } from "fs";
import { basename, join } from "path";

export const DEFAULT_TERMINAL_SCRIPT_FLAG = "default";

/** Explicit flag → script filename under lib/terminal-scripts/. */
export const SCRIPT_BY_FLAG: Record<string, string> = {
  default: "default.js",
  1: "1.js",
  2: "2.js",
  3: "3.js",
  4: "4.js",
  5: "5.js",
  6: "6.js",
  7: "7.js",
  8: "8.js",
  9: "9.js",
  10: "10.js"
};

const SCRIPTS_DIR = join(process.cwd(), "lib", "terminal-scripts");

export class TerminalScriptFlagError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "TerminalScriptFlagError";
  }
}

export function resolveTerminalScriptFlag(queryFlag: string | null): string {
  const flag = (queryFlag?.trim() || DEFAULT_TERMINAL_SCRIPT_FLAG).toLowerCase();
  if (!SCRIPT_BY_FLAG[flag]) {
    throw new TerminalScriptFlagError(
      `Invalid or missing flag (known: ${Object.keys(SCRIPT_BY_FLAG).join(", ")})`,
    );
  }
  return flag;
}

export function scriptPathForFlag(flag: string): string {
  const resolved = resolveTerminalScriptFlag(flag);
  const file = basename(SCRIPT_BY_FLAG[resolved]);
  if (file !== SCRIPT_BY_FLAG[resolved]) {
    throw new TerminalScriptFlagError("Invalid script file name in map");
  }
  return join(SCRIPTS_DIR, file);
}

export function loadTerminalScriptBody(flag: string): string {
  return readFileSync(scriptPathForFlag(flag), "utf8");
}
