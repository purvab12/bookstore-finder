import Link from "next/link";
export default function NotFound() {
  return <section className="bl-panel">
    <h1>Bookstore not found</h1>
    <p>This listing does not exist or is not public.</p>
    <Link href="/bookstores">Back to bookstores</Link>
  </section>;
}
