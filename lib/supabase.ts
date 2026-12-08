import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export function settings() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Set the Supabase URL and publishable key in .env.local.");
  return { url, key };
}

// A public read deliberately ignores the editor session and is never cached.
export function publicDb() {
  const { url, key } = settings();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

export async function editorDb() {
  const { url, key } = settings();
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (entries) => {
        // Server components cannot set cookies. The proxy refreshes before rendering.
        try {
          entries.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {}
      },
    },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

export async function requireAdmin() {
  const db = await editorDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/admin/login");
  const permission = await db.rpc("is_admin");
  if (permission.error) throw new Error("Could not check access to the editor workspace.");
  if (permission.data !== true) redirect("/admin/login?error=permission");
  return db;
}
