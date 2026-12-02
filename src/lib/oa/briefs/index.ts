import type { Brief } from "../types";
import { converter } from "./converter";
import { marketplace } from "./marketplace";

export const BRIEFS: Brief[] = [marketplace, converter];

export const findBrief = (id: string) => BRIEFS.find((b) => b.id === id);
