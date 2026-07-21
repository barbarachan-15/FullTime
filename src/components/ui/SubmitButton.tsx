"use client";

import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

// Botón de envío que se pone en "cargando" automáticamente mientras
// corre la Server Action del formulario.
export function SubmitButton({
  children,
  className,
  variant = "volt",
  pendingText,
  disabled = false,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: "volt" | "ghost" | "danger";
  pendingText?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  const base =
    variant === "volt" ? "btn-volt" : variant === "danger" ? "btn-danger" : "btn-ghost";

  return (
    <button type="submit" disabled={pending || disabled} className={cn(base, className)}>
      {pending ? (
        <>
          <Spinner />
          {pendingText ?? "Un momento…"}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
