import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-ink-900/80 backdrop-blur-md">
        <div className="app-shell flex h-14 items-center justify-between">
          <Link href="/dashboard" aria-label="Inicio">
            <Logo size={30} />
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-lg px-2.5 py-1.5 text-sm text-content-muted transition hover:text-status-declined"
            >
              Salir
            </button>
          </form>
        </div>
      </header>
      <div className="app-shell pb-24">{children}</div>
    </div>
  );
}
