import { STREET } from "../grade/rules/contact";
import type { Resume } from "../resume/types";

// A copy safe to post where anyone can read it: no phone number and no street
// address. City, region and country stay, and so does the email, so people can still reach you.
export const publicCopy = (resume: Resume): Resume => {
  const { phone: _phone, ...basics } = resume.basics;
  const loc = basics.location;
  if (loc?.address && STREET.test(loc.address)) {
    const { address: _address, ...rest } = loc;
    basics.location = rest;
  }
  return { ...resume, basics };
};
