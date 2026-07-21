import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/server";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <main className="app-shell flex min-h-dvh flex-col py-8">
      <div className="flex items-center justify-between">
        <Logo />
        <Link href="/login" className="text-sm font-semibold text-content-muted hover:text-volt">
          Entrar
        </Link>
      </div>

      <section className="flex flex-1 flex-col justify-center py-10">
        <span className="kicker">Fútbol femenino · Panamá</span>
        <h1 className="mt-3 text-[2.75rem] font-bold leading-[1.05]">
          Convocá a tu equipo <span className="text-volt">sin caos</span> de WhatsApp.
        </h1>
        <p className="mt-4 text-lg text-content-muted">
          Creá la convocatoria con un clic. Cada jugadora recibe su link y responde con un toque.
          Vos mirás en vivo quién confirma, quién no puede y quién falta.
        </p>

        <div className="mt-8 space-y-3">
          <Link href="/login" className="btn-volt w-full text-lg">
            Empezar gratis
          </Link>
          <p className="text-center text-sm text-content-faint">
            Sin instalar nada. Funciona desde el navegador del teléfono.
          </p>
        </div>

        <ul className="mt-12 space-y-4">
          <Feature emoji="⚡" title="Un clic para convocar" desc="Elegí fecha, cancha y jugadoras. Listo." />
          <Feature emoji="👀" title="Estado en vivo" desc="Mirá quién leyó y quién confirmó, al instante." />
          <Feature emoji="📲" title="La jugadora no necesita cuenta" desc="Abre su link y responde con un toque." />
        </ul>
      </section>

      <footer className="border-t border-line pt-5 text-center text-xs text-content-faint">
        FullTime — hecho para las Profes de Panamá 🇵🇦
      </footer>
    </main>
  );
}

function Feature({ emoji, title, desc }: { emoji: string; title: string; desc: string }) {
  return (
    <li className="card flex items-start gap-4 p-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink-700 text-xl">
        {emoji}
      </span>
      <div>
        <p className="font-semibold text-content">{title}</p>
        <p className="text-sm text-content-muted">{desc}</p>
      </div>
    </li>
  );
}
