/**
 * @file src/lib/edit/public-copy.ts
 * @desc Makes a copy of a resume that is safe to post publicly, without a phone number
 *       or street address.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { STREET } from "../grade/rules/contact";
import type { Resume } from "../resume/types";

/**
 * Make a copy safe to post where anyone can read it: no phone number and no street address. City, region and country stay, and so does the email, so people can still reach you.
 * @param resume - the resume to copy
 * @returns the copy with private contact details removed
 */
export const publicCopy = (resume: Resume): Resume => {
  const { phone: _phone, ...basics } = resume.basics;
  const loc = basics.location;
  if (loc?.address && STREET.test(loc.address)) {
    const { address: _address, ...rest } = loc;
    basics.location = rest;
  }
  return { ...resume, basics };
};
