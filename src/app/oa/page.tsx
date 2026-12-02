import type { Metadata } from "next";
import { BriefList } from "@/components/oa/brief-list";

export const metadata: Metadata = {
  title: "Take-home practice · OfferReady",
  description: "Practise take-home assessments: commit to decisions, justify them, then see the trade-offs. Nothing leaves your browser.",
};

export default function OaPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-lg">take-home practice</h1>
      <p className="mt-2 max-w-3xl text-muted">
        Pick a brief, commit to your decisions in writing, then see the trade-offs and the questions an interviewer would ask. The app never writes the solution. This is practice: do not use it for live help during a real assessment.
      </p>
      <BriefList />
    </main>
  );
}
