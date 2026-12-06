/**
 * @file src/lib/share/link.ts
 * @desc Encodes a resume into a share link fragment and decodes it back. The fragment is
 *       never sent to a server, so the resume goes from one browser to the other inside the
 *       link itself.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Resume } from "../resume/types";
import { cleanResume } from "../store/guard";

// A shared resume travels in the URL fragment (after "#"). Browsers never send the
// fragment to a server, so the resume goes from one browser to the other inside the
// link itself: Dokimasia stores nothing and GitHub Pages never sees it.
const PREFIX = "v1.";
// Compressed. A real resume is a few KB; anything far past this is not one.
export const MAX_SHARE_CHARS = 60_000;
const MAX_JSON_BYTES = 500_000;

/**
 * Encode bytes as URL-safe base64 without padding.
 * @param bytes - the bytes to encode
 * @returns the text
 */
const toBase64Url = (bytes: Uint8Array): string => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

/**
 * Decode URL-safe base64 text to bytes.
 * @param text - the encoded text
 * @returns the bytes
 */
const fromBase64Url = (text: string): Uint8Array => {
  const s = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
};

/**
 * Run bytes through a compression or decompression stream. Output over the limit is refused before it is all in memory, so a tiny link that inflates to megabytes fails early.
 * @param bytes - the input bytes
 * @param stream - the stream to pipe through
 * @param limit - the most output bytes allowed
 * @returns the output bytes
 */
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

/**
 * Turn a resume into a compressed, versioned share fragment.
 * @param resume - the resume to share
 * @returns the fragment text, without the leading hash
 */
export const encodeShare = async (resume: Resume): Promise<string> => {
  const json = new TextEncoder().encode(JSON.stringify(cleanResume(resume)));
  return PREFIX + toBase64Url(await pipe(json, new CompressionStream("deflate-raw")));
};

export type Decoded = { ok: true; resume: Resume } | { ok: false; error: string };

/**
 * Read a resume back out of a share fragment. Bad prefixes, oversized links and damaged data come back as readable errors.
 * @param fragment - the URL fragment, with or without the leading hash
 * @returns the resume, or an error message
 */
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
