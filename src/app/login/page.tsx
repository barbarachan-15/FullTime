import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rawNext = params.next ?? "";
  const next =
    rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.includes("\\")
      ? rawNext
      : "/dashboard";
  const initialError =
    params.error === "link_invalido"
      ? "Ese link ya venció o no es válido. Pedí uno nuevo."
      : undefined;

  return (
    <main className="app-shell flex min-h-dvh flex-col justify-center py-10">
      <div className="mb-8 text-center">
        <Logo size={44} className="justify-center" />
        <h1 className="mt-6 text-3xl font-bold leading-tight">
          Convocá a tu equipo <span className="text-volt">con un clic</span>
        </h1>
        <p className="mt-2 text-content-muted">
          Se acabó el caos de WhatsApp. Mirá en vivo quién confirma.
        </p>
      </div>

      <LoginForm next={next} initialError={initialError} />

      <p className="mt-6 text-center text-xs text-content-faint">
        Al continuar aceptás usar FullTime para gestionar tus convocatorias.
      </p>
    </main>
  );
}
