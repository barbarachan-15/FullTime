"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { notifyNewCallup, remindPendingNow } from "@/lib/push";
import type { CallupType } from "@/lib/types";

export async function createCallup(formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const type: CallupType = String(formData.get("type")) === "match" ? "match" : "training";
  const opponent = String(formData.get("opponent") ?? "").trim() || null;
  let title = String(formData.get("title") ?? "").trim() || null;
  const location = String(formData.get("location") ?? "").trim();
  const eventAt = String(formData.get("event_at") ?? ""); // ISO (ya convertido en el cliente)
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const playerIds = formData.getAll("players").map(String).filter(Boolean);

  if (!teamId || !location || !eventAt) {
    throw new Error("Faltan datos: revisá lugar y fecha/hora.");
  }
  if (playerIds.length === 0) {
    throw new Error("Elegí al menos una jugadora para convocar.");
  }

  // Título por defecto para partidos: "vs Rival".
  if (!title && type === "match" && opponent) title = `vs ${opponent}`;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: callup, error } = await supabase
    .from("callups")
    .insert({
      team_id: teamId,
      created_by: user?.id ?? null,
      type,
      title,
      opponent,
      location,
      event_at: eventAt,
      notes,
      status: "sent",
    })
    .select("id")
    .single();
  if (error || !callup) throw new Error(error?.message ?? "No se pudo crear la convocatoria.");

  // Una fila de respuesta por jugadora convocada (cada una con su token único).
  const rows = playerIds.map((player_id) => ({ callup_id: callup.id, player_id }));
  const { error: respErr } = await supabase.from("callup_responses").insert(rows);
  if (respErr) {
    // Evitamos una convocatoria "huérfana" (sin jugadoras): la borramos.
    await supabase.from("callups").delete().eq("id", callup.id);
    throw new Error("No se pudo enviar la convocatoria. Probá de nuevo.");
  }

  // Aviso push a las jugadoras (mejor esfuerzo; nunca frena la creación).
  try {
    await notifyNewCallup(callup.id);
  } catch {
    /* sin push, no pasa nada */
  }

  revalidatePath(`/teams/${teamId}`);
  redirect(`/teams/${teamId}/callups/${callup.id}`);
}

// Recordatorio manual: el Profe toca "Recordar a las que faltan".
// Verificamos (vía RLS) que la convocatoria sea suya y disparamos el push.
export async function remindPending(callupId: string): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.from("callups").select("id").eq("id", callupId).single();
  if (!data) return 0;
  try {
    return await remindPendingNow(callupId);
  } catch {
    return 0;
  }
}
