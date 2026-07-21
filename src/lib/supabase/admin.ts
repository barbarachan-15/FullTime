import "server-only";

// Cliente ADMINISTRADOR con la "llave de servicio" (service role).
// ¡SALTA RLS! Se usa SOLO en el servidor y para casos muy puntuales:
//   - Que una jugadora responda con su token, sin tener cuenta.
//   - Guardar suscripciones push de jugadoras.
// NUNCA se importa desde código que corra en el navegador.

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types";
import { requireEnv } from "@/lib/env";

export function createAdminClient() {
  return createSupabaseClient<Database>(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: { autoRefreshToken: false, persistSession: false },
    },
  );
}
