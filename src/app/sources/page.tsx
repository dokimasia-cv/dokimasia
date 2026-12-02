import { STUDIES } from "@/data/studies";

export const metadata = { title: "Sources · OfferReady", description: "The peer-reviewed studies behind OfferReady's grading weights." };

export default function Sources() {
  return (
    <>
      <h1>Sources</h1>
      <p>
        These peer-reviewed studies set the weight of the grading rules named under each one. Every DOI was checked. Most studies tested
        entry-level clerical, sales or graduate jobs, not software roles, so the population line says who was studied.
      </p>
      <ul>
        {STUDIES.map((s) => (
          <li key={s.id} id={s.id}>
            <p>
              {s.authors.join("; ")} ({s.year}). <em>{s.title}</em>. {s.venue}.{" "}
              <a href={`https://doi.org/${s.doi}`}>doi:{s.doi}</a>
            </p>
            <p>{s.finding}</p>
            <p>Studied: {s.population}. For the grader: {s.direction}. Rules: {s.rules.join(", ")}.</p>
          </li>
        ))}
      </ul>
    </>
  );
}
