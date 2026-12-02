export type Seniority = "intern" | "junior" | "mid" | "senior" | "staff";

export type JobRequirements = {
  /** Skill names from the built-in dictionary found in the requirements part. */
  required: string[];
  /** Skill names found in nice-to-have / preferred parts. */
  preferred: string[];
  /** Minimum years of experience asked for, if stated. */
  years?: number;
  seniority?: Seniority;
  degree?: "required" | "preferred";
};

export type JobListing = {
  id: string;
  company: string;
  title: string;
  location?: string;
  remote?: boolean;
  url?: string;
  source: "greenhouse" | "ashby" | "pasted";
  fetchedAt?: string;
  text: string;
  req: JobRequirements;
};
