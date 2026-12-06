// The only schemes a link built from parsed, stored or fetched text may use.
const WEB = ["http:", "https:"];

// A normalised absolute URL, or undefined when the text is not a plain web
// (or other allowed) link. Use for every href that is not a literal.
export const safeHref = (raw: unknown, schemes: string[] = WEB): string | undefined => {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 2000) return undefined;
  try {
    const u = new URL(raw.trim());
    return schemes.includes(u.protocol) ? u.href : undefined;
  } catch {
    return undefined;
  }
};

// Same, for text a person typed without a scheme ("dvh.sh/work").
export const webHref = (raw: unknown): string | undefined => {
  if (typeof raw !== "string") return undefined;
  const t = raw.trim();
  // "host:8080/x" is a host and port, not a scheme.
  return safeHref(/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(t) ? t : `https://${t}`);
};
