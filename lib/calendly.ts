/** Shared Calendly booking URL for footer CTA and outreach templates. */
export function getCalendlyUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_CALENDLY_URL?.trim();
  if (fromEnv?.startsWith("http")) {
    return fromEnv;
  }
  if (process.env.NODE_ENV === "production") {
    console.warn(
      "[daam-demo] Set NEXT_PUBLIC_CALENDLY_URL to Alexander's Tailormind booking link.",
    );
  }
  return "https://calendly.com/alexanderlahn/30min";
}
