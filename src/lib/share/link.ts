import type { Resume } from "../resume/types";
import { cleanResume } from "../store/guard";

// A shared resume travels in the URL fragment (after "#"). Browsers never send the
// fragment to a server, so the resume goes from one browser to the other inside the
// link itself: Dokimasia stores nothing and GitHub Pages never sees it.
const PREFIX = "v1.";
// Compressed. A real resume is a few KB; anything far past this is not one.
export const MAX_SHARE_CHARS = 60_000;
const MAX_JSON_BYTES = 500_000;

const toBase64Url = (bytes: Uint8Array): string => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64Url = (text: string): Uint8Array => {
  const s = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
};

const pipe = async (
  bytes: Uint8Array,
  stream: CompressionStream | DecompressionStream,
  limit = Infinity,
): Promise<Uint8Array> => {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    // A tiny link that inflates to megabytes is refused before it is all in memory.
    if (size > limit) {
      await reader.cancel();
      throw new Error("too large");
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

export const encodeShare = async (resume: Resume): Promise<string> => {
  const json = new TextEncoder().encode(JSON.stringify(cleanResume(resume)));
  return PREFIX + toBase64Url(await pipe(json, new CompressionStream("deflate-raw")));
};

export type Decoded = { ok: true; resume: Resume } | { ok: false; error: string };

export const decodeShare = async (fragment: string): Promise<Decoded> => {
  const text = fragment.replace(/^#/, "");
  if (!text) return { ok: false, error: "This link has no resume in it." };
  if (!text.startsWith(PREFIX))
    return { ok: false, error: "This link isn't a Dokimasia share link." };
  if (text.length > MAX_SHARE_CHARS)
    return { ok: false, error: "This link is too long to be a resume." };
  try {
    const bytes = await pipe(
      fromBase64Url(text.slice(PREFIX.length)),
      new DecompressionStream("deflate-raw"),
      MAX_JSON_BYTES,
    );
    return { ok: true, resume: cleanResume(JSON.parse(new TextDecoder().decode(bytes))) };
  } catch {
    return { ok: false, error: "This link is damaged or cut off. Ask for it again." };
  }
};
