import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="app-shell flex min-h-dvh flex-col items-center justify-center py-10 text-center">
      <Logo size={40} />
      <div className="mt-8 text-6xl">🧤</div>
      <h1 className="mt-4 text-2xl font-bold">No encontramos esta página</h1>
      <p className="mt-2 text-content-muted">Quizás el link cambió o ya no existe.</p>
      <Link href="/dashboard" className="btn-volt mt-6">
        Ir a mi panel
      </Link>
    </main>
  );
}
