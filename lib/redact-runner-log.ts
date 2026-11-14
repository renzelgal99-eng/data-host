/** Sanitize generated runner source for server logs (legacy `?token=` URLs). */
export function redactConnectRunnerSourceForLog(source: string): string {
  return source.replace(/\?token=[^"&]+/g, "?token=REDACTED");
}
