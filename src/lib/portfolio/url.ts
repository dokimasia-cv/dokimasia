/**
 * @file src/lib/portfolio/url.ts
 * @desc Link helpers that only let allowed schemes through for hrefs built from parsed,
 *       stored or fetched text.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

// The only schemes a link built from parsed, stored or fetched text may use.
const WEB = ["http:", "https:"];

/**
 * Normalise a URL, or refuse it when it is not a plain web link or another allowed scheme. Use for every href that is not a literal.
 * @param raw - the value to check
 * @param schemes - allowed protocols, web links by default
 * @returns the normalised absolute URL, or undefined
 */
export const safeHref = (raw: unknown, schemes: string[] = WEB): string | undefined => {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 2000) return undefined;
  try {
    const u = new URL(raw.trim());
    return schemes.includes(u.protocol) ? u.href : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Same as safeHref, for text a person typed without a scheme such as example.com/work. A host and port is not read as a scheme.
 * @param raw - the value to check
 * @returns the normalised URL, or undefined
 */
export const webHref = (raw: unknown): string | undefined => {
  if (typeof raw !== "string") return undefined;
  const t = raw.trim();
  // "host:8080/x" is a host and port, not a scheme.
  return safeHref(/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(t) ? t : `https://${t}`);
};
