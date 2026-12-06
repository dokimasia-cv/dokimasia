/**
 * @file src/lib/certs/index.ts
 * @desc The certification list built from data.json, each cert tagged as legally
 *       required or merely valued, plus lookups and re-exports of the resume matcher.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import DATA from "./data.json";
import { EQUIVALENT, REQUIRED, type Requirement } from "./signal";

export type Cert = {
  id: string;
  name: string;
  issuer: string;
  aliases: string[];
  field: string;
  level: "entry" | "associate" | "professional" | "expert";
  costUsd?: number;
  /** Years until it must be renewed; undefined = never expires. */
  renewYears?: number;
  url: string;
  source?: string;
  /** Cost and renewal confirmed on the issuer's or exam vendor's own page. */
  verified: boolean;
  checked: string;
  signal: "required" | "valued";
  required?: Requirement;
};

export const CERTS: Cert[] = (DATA as Omit<Cert, "signal" | "required">[]).map((c) => ({
  ...c,
  signal: REQUIRED[c.id] ? "required" : "valued",
  ...(REQUIRED[c.id] && { required: REQUIRED[c.id] }),
}));
export const CERT = new Map(CERTS.map((c) => [c.id, c]));

/** The cert itself plus every cert that stands in for it. */
export const satisfies = (id: string): string[] => [id, ...(EQUIVALENT[id] ?? [])];

export { type CertHit, expiresAt, findCerts, resumeCerts } from "./match";
