import { BookloopButton } from "@/app/components/bookloop-action";
import { signIn, signOut } from "../actions";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <section className="bl-hero">
    <p className="eyebrow"><span className="eyebrow-dot" aria-hidden="true" />Bookloop team</p>
    <h1>Admin sign-in</h1>
    {error && <p role="alert">{error === "permission"
      ? "This account does not have admin access." : "That email or password didn’t work."}</p>}
    <form className="bl-form bl-panel" action={signIn}>
      <label className="bl-field">Email<input name="email" type="email" autoComplete="username" required /></label>
      <label className="bl-field">Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <BookloopButton type="submit" arrow>Sign in</BookloopButton>
    </form>
    {error === "permission" && <form action={signOut}><BookloopButton type="submit" variant="secondary">Sign out</BookloopButton></form>}
  </section>;
}
