"use client";

import Link from "next/link";

// Red de seguridad: si algo falla (una acción, una consulta), mostramos un
// mensaje claro en vez de una pantalla en blanco.
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="app-shell flex min-h-dvh flex-col items-center justify-center py-10 text-center">
      <div className="mb-5 text-5xl">😵‍💫</div>
      <h1 className="text-2xl font-bold">Algo salió mal</h1>
      <p className="mt-2 max-w-xs text-content-muted">
        {error.message && error.message.length < 140
          ? error.message
          : "Hubo un problema. Probá de nuevo en un momento."}
      </p>
      <div className="mt-6 flex w-full max-w-xs flex-col gap-2">
        <button onClick={reset} className="btn-volt w-full">
          Reintentar
        </button>
        <Link href="/dashboard" className="btn-ghost w-full">
          Ir a mi panel
        </Link>
      </div>
    </main>
  );
}
