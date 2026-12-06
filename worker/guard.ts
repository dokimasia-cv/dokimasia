/**
 * @file worker/guard.ts
 * @desc Pure request guards shared by both Worker entrypoints: target URL checks,
 *       private address ranges, DNS answers and capped body reads.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

const BLOCKED_TLDS =
  /\.(?:local|localhost|internal|intranet|lan|home|corp|private|test|example|invalid|onion|arpa|localdomain)$/;
const MAX_URL = 2000;

/**
 * Parses a target address and refuses anything that is not a plain public web page:
 * non-http schemes, credentials, odd ports, every IP literal (the URL parser has
 * already folded decimal, hex and octal forms into dotted quads), single-label and
 * internal hostnames, and the Worker's own host.
 * @param raw - address as typed; "https://" is added when there is no scheme
 * @param selfHost - the Worker's own hostname
 * @returns the cleaned URL, or null when it is refused
 */
export const safeUrl = (raw: unknown, selfHost = ""): URL | null => {
  if (typeof raw !== "string" || !raw || raw.length > MAX_URL) return null;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (u.username || u.password) return null;
  if (u.port && u.port !== "80" && u.port !== "443") return null;
  // A trailing dot is the same host: "localhost." must not slip past the checks.
  const h = u.hostname.toLowerCase().replace(/\.+$/, "");
  if (!h || h.length > 253 || !h.includes(".")) return null;
  if (h.startsWith("[") || /^[\d.]+$/.test(h) || /^0x[\da-f.]+$/.test(h)) return null;
  if (!/^[a-z0-9.-]+$/.test(h) || BLOCKED_TLDS.test(h)) return null;
  if (selfHost && h === selfHost.toLowerCase()) return null;
  u.hostname = h;
  u.hash = "";
  return u;
};

/**
 * The four octets of a dotted IPv4 address.
 * @param ip - candidate address
 * @returns octets, or null when the text is not IPv4
 */
const v4 = (ip: string): number[] | null => {
  const p = ip.split(".");
  if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || Number(x) > 255)) return null;
  return p.map(Number);
};

/**
 * True for IPv4 space that is not public unicast.
 * @param octets - the first three octets are enough
 */
const privateV4 = ([a, b, c]: number[]): boolean =>
  a === 0 ||
  a === 10 ||
  a === 127 ||
  a >= 224 ||
  (a === 100 && b >= 64 && b <= 127) ||
  (a === 169 && b === 254) ||
  (a === 172 && b >= 16 && b <= 31) ||
  (a === 192 && b === 168) ||
  (a === 192 && b === 0 && (c === 0 || c === 2)) ||
  (a === 192 && b === 88 && c === 99) ||
  (a === 198 && (b === 18 || b === 19)) ||
  (a === 198 && b === 51 && c === 100) ||
  (a === 203 && b === 0 && c === 113);

/**
 * Eight 16-bit groups of an IPv6 address.
 * @param ip - candidate address, brackets and zone allowed
 * @returns groups, or null when the text is not IPv6
 */
const v6 = (ip: string): number[] | null => {
  let s = ip
    .replace(/^\[|\]$/g, "")
    .split("%")[0]
    .toLowerCase();
  const tail = s.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (tail) {
    const q = v4(tail[1]);
    if (!q) return null;
    s = `${s.slice(0, -tail[1].length)}${((q[0] << 8) | q[1]).toString(16)}:${((q[2] << 8) | q[3]).toString(16)}`;
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = halves.length === 2 ? 8 - head.length - rest.length : 0;
  if (fill < 0 || (halves.length === 1 && head.length !== 8)) return null;
  const groups = [...head, ...Array<string>(fill).fill("0"), ...rest];
  if (groups.length !== 8 || groups.some((g) => !/^[\da-f]{1,4}$/.test(g))) return null;
  return groups.map((g) => parseInt(g, 16));
};

/**
 * True for anything that is not a public unicast address, including text that
 * does not parse as an address at all.
 * @param ip - an address from a DNS answer
 */
export const isPrivateIp = (ip: unknown): boolean => {
  if (typeof ip !== "string") return true;
  const q = v4(ip);
  if (q) return privateV4(q);
  const g = v6(ip);
  if (!g) return true;
  const embedded = (hi: number, lo: number) => privateV4([hi >> 8, hi & 255, lo >> 8, lo & 255]);
  if (g.slice(0, 5).every((x) => x === 0) && (g[5] === 0xffff || g[5] === 0))
    return g[5] === 0 && g[6] === 0 && g[7] <= 1 ? true : embedded(g[6], g[7]);
  if (g[0] === 0x64 && g[1] === 0xff9b) return embedded(g[6], g[7]); // NAT64
  if (g[0] === 0x2002) return embedded(g[1], g[2]); // 6to4
  if (g[0] === 0x2001 && (g[1] === 0 || g[1] === 0xdb8)) return true; // Teredo, documentation
  if ((g[0] & 0xfe00) === 0xfc00) return true; // unique local
  if ((g[0] & 0xffc0) === 0xfe80 || (g[0] & 0xffc0) === 0xfec0) return true; // link and site local
  if ((g[0] & 0xff00) === 0xff00) return true; // multicast
  return (g[0] & 0xe000) !== 0x2000; // only 2000::/3 is global unicast
};

/**
 * Reads DNS-over-HTTPS JSON answers. Public only when the name resolves and every
 * address it resolves to is public.
 * @param replies - one parsed reply per record type (A, AAAA)
 */
export const publicAnswers = (...replies: unknown[]): boolean => {
  const ips: string[] = [];
  for (const r of replies) {
    if (!r || typeof r !== "object" || (r as { Status?: unknown }).Status !== 0) continue;
    const answer = (r as { Answer?: unknown }).Answer;
    for (const a of Array.isArray(answer) ? answer : [])
      if (a?.type === 1 || a?.type === 28) ips.push(String(a.data));
  }
  return ips.length > 0 && !ips.some(isPrivateIp);
};

/**
 * Best effort against names that point at private space. A Worker cannot pin the
 * address fetch() then connects to, so a rebinding name can still differ between
 * this lookup and the request; Cloudflare's egress is the backstop.
 * @param host - hostname to look up
 * @param signal - aborts the lookups
 * @param doh - fetch used for the lookups (tests pass a stub)
 */
export const resolvesPublic = async (
  host: string,
  signal?: AbortSignal,
  doh: typeof fetch = fetch,
): Promise<boolean> => {
  const ask = async (type: string): Promise<unknown> => {
    const res = await doh(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`,
      { headers: { Accept: "application/dns-json" }, signal },
    );
    return res.ok ? res.json() : null;
  };
  try {
    return publicAnswers(...(await Promise.all([ask("A"), ask("AAAA")])));
  } catch {
    return false;
  }
};

/**
 * Exact-match origin allowlist.
 * @param value - the comma-separated ALLOWED_ORIGINS var
 * @returns origins without trailing slashes; wildcards and paths are dropped
 */
export const parseOrigins = (value: unknown): string[] =>
  String(value ?? "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter((o) => /^https?:\/\/[^/*\s]+$/.test(o));

/**
 * Reads a request body as text, giving up as soon as it passes `max` bytes.
 * @param req - incoming request
 * @param max - most bytes read
 * @returns the body, or null when it is too large
 */
export const readCapped = async (req: Request, max: number): Promise<string | null> => {
  if (Number(req.headers.get("Content-Length") ?? 0) > max) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(bytes);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(all);
};
