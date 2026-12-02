import { App } from "./app";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-lg">offerready</h1>
      <p className="mt-2 text-muted">Grade and edit your resume in the browser. Nothing leaves your machine.</p>
      <App />
    </main>
  );
}
