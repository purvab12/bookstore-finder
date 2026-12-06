"use client";
import { BookloopButton } from "@/app/components/bookloop-action";
export default function AdminError({ reset }: { reset: () => void }) {
  return <section className="bl-panel">
    <h1>The editor couldn't load</h1>
    <p>Please check that the database is available and try again.</p>
    <BookloopButton onClick={reset}>Try again</BookloopButton>
  </section>;
}
