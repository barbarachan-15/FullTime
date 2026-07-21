"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyCoachOfResponse } from "@/lib/push";

// Marca la convocatoria como "leída" cuando la jugadora abre su link.
// Solo cambia si estaba en "sent" (para no pisar una respuesta ya dada).
export async function markRead(token: string) {
  if (!token) return;
  const admin = createAdminClient();
  await admin
    .from("callup_responses")
    .update({ status: "read", read_at: new Date().toISOString() })
    .eq("response_token", token)
    .eq("status", "sent");
}

// La jugadora confirma o declina. Va por la "llave de servicio" porque no
// tiene cuenta; el token único la identifica de forma segura.
export async function respond(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const status = String(formData.get("status")) === "confirmed" ? "confirmed" : "declined";
  if (!token) return;

  const admin = createAdminClient();

  const { data: existingData } = await admin
    .from("callup_responses")
    .select("id, callup_id, status, read_at, player:players(name)")
    .eq("response_token", token)
    .single();
  const existing = existingData as unknown as {
    id: string;
    callup_id: string;
    status: string;
    read_at: string | null;
    player: { name: string } | null;
  } | null;
  if (!existing) return;

  const statusChanged = existing.status !== status;

  const nowIso = new Date().toISOString();
  const { error } = await admin
    .from("callup_responses")
    .update({
      status,
      responded_at: nowIso,
      read_at: existing.read_at ?? nowIso,
    })
    .eq("response_token", token);
  if (error) throw new Error(error.message);

  // Aviso push al Profe (mejor esfuerzo). Solo si la respuesta cambió,
  // para no molestar con avisos repetidos.
  if (statusChanged) {
    const playerName = existing.player?.name ?? "Una jugadora";
    try {
      await notifyCoachOfResponse(existing.callup_id, playerName, status);
    } catch {
      /* sin push, no pasa nada */
    }
  }

  revalidatePath(`/r/${token}`);
}
