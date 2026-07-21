"use client";

// Cliente de Supabase para el NAVEGADOR (componentes del cliente).
// Usa la llave pública (anon). Toda operación pasa por RLS, así que es seguro
// exponerla. Sirve, sobre todo, para Realtime (estado en vivo).

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/types";

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
