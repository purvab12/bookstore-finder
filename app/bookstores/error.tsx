"use client";
export default function DirectoryError({ reset }: { reset: () => void }) {
  return <section className="bl-panel">
    <h1>Bookstores are temporarily unavailable</h1>
    <p>We couldn’t load the directory. Please try again.</p>
    <button type="button" onClick={reset}>Try again</button>
  </section>;
}
