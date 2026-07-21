"use client";

import { useActionState, useState } from "react";
import { authenticate, type AuthState } from "./actions";
import { Spinner } from "@/components/ui/SubmitButton";
import { cn } from "@/lib/utils";

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(authenticate, {
    error: initialError,
  });

  return (
    <div className="card p-5 sm:p-6">
      {/* Selector Entrar / Crear cuenta */}
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-ink-900/70 p-1">
        <Tab active={mode === "login"} onClick={() => setMode("login")}>
          Entrar
        </Tab>
        <Tab active={mode === "signup"} onClick={() => setMode("signup")}>
          Crear cuenta
        </Tab>
      </div>

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />

        {mode === "signup" && (
          <div>
            <label className="label" htmlFor="full_name">
              Tu nombre
            </label>
            <input
              id="full_name"
              name="full_name"
              className="field"
              placeholder="Profe Ana Gómez"
              autoComplete="name"
            />
          </div>
        )}

        <div>
          <label className="label" htmlFor="email">
            Correo
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="field"
            placeholder="profe@equipo.com"
            autoComplete="email"
            inputMode="email"
          />
        </div>

        <div>
          <label className="label" htmlFor="password">
            Contraseña
          </label>
          <input
            id="password"
            name="password"
            type="password"
            className="field"
            placeholder="Mínimo 6 caracteres"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
          />
        </div>

        {state.error && (
          <p className="rounded-xl border border-status-declined/30 bg-status-declined/10 px-3 py-2.5 text-sm text-status-declined">
            {state.error}
          </p>
        )}
        {state.message && (
          <p className="rounded-xl border border-status-confirmed/30 bg-status-confirmed/10 px-3 py-2.5 text-sm text-status-confirmed">
            {state.message}
          </p>
        )}

        {/* Botón principal: su value define la intención */}
        <button
          type="submit"
          name="intent"
          value={mode}
          disabled={isPending}
          className="btn-volt w-full"
        >
          {isPending ? <Spinner /> : null}
          {mode === "login" ? "Entrar" : "Crear mi cuenta"}
        </button>

        {/* Link mágico */}
        <button
          type="submit"
          name="intent"
          value="magic"
          disabled={isPending}
          className="btn-ghost w-full btn-sm"
        >
          ✨ Enviarme un link mágico
        </button>
      </form>
    </div>
  );
}

function Tab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-xl py-2.5 text-sm font-semibold transition",
        active ? "bg-volt-grad text-ink-900" : "text-content-muted hover:text-content",
      )}
    >
      {children}
    </button>
  );
}
