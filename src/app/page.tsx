import { Grader } from "./grader";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-lg">offerready</h1>
      <p className="mt-2 text-muted">Grade your resume in the browser. Nothing leaves your machine.</p>
      <Grader />
    </main>
  );
}
