"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/env";

export type AuthState = { error?: string; message?: string };

function safeNext(next: FormDataEntryValue | null): string {
  const value = typeof next === "string" ? next : "";
  // Solo rutas internas. Rechazamos "//" y "\" (los navegadores normalizan
  // "\" a "/", lo que permitiría un open redirect tipo /\evil.com).
  const ok =
    value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") && !value.includes("://");
  return ok ? value : "/dashboard";
}

export async function authenticate(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const intent = String(formData.get("intent") ?? "login");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const next = safeNext(formData.get("next"));

  if (!email) return { error: "Escribí tu correo." };

  const supabase = await createClient();

  // ---- Link mágico (sin contraseña) ----
  if (intent === "magic") {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) return { error: traducirError(error.message) };
    return { message: `Te enviamos un link a ${email}. Abrilo desde este teléfono.` };
  }

  if (!password || password.length < 6) {
    return { error: "La contraseña debe tener al menos 6 caracteres." };
  }

  // ---- Registro ----
  if (intent === "signup") {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) return { error: traducirError(error.message) };
    // Si el proyecto NO exige confirmar correo, ya viene sesión: entramos.
    if (data.session) redirect(next);
    return { message: `¡Casi listo! Confirmá tu cuenta desde el link que te enviamos a ${email}.` };
  }

  // ---- Inicio de sesión ----
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: traducirError(error.message) };
  redirect(next);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

function traducirError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Ese correo ya tiene cuenta. Iniciá sesión.";
  if (m.includes("email not confirmed")) return "Confirmá tu correo antes de entrar.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Muchos intentos seguidos. Esperá un momento.";
  return msg;
}
