"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addPlayer(formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const position = String(formData.get("position") ?? "").trim() || null;
  const jerseyRaw = String(formData.get("jersey") ?? "").trim();
  const jersey = jerseyRaw ? Number(jerseyRaw) : null;
  if (!teamId || !name) return;

  const supabase = await createClient();
  const { error } = await supabase.from("players").insert({
    team_id: teamId,
    name,
    phone,
    position,
    jersey: Number.isFinite(jersey as number) ? jersey : null,
  });
  if (error) throw new Error(error.message);

  revalidatePath(`/teams/${teamId}`);
}

export async function updatePlayer(formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const playerId = String(formData.get("player_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const position = String(formData.get("position") ?? "").trim() || null;
  const jerseyRaw = String(formData.get("jersey") ?? "").trim();
  const jersey = jerseyRaw ? Number(jerseyRaw) : null;
  if (!teamId || !playerId || !name) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("players")
    .update({ name, phone, position, jersey: Number.isFinite(jersey as number) ? jersey : null })
    .eq("id", playerId);
  if (error) throw new Error(error.message);

  revalidatePath(`/teams/${teamId}`);
}

// Baja "suave": no borramos la jugadora para conservar el historial de
// convocatorias, solo la marcamos inactiva.
export async function removePlayer(formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const playerId = String(formData.get("player_id") ?? "");
  if (!teamId || !playerId) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("players")
    .update({ is_active: false })
    .eq("id", playerId);
  if (error) throw new Error(error.message);

  revalidatePath(`/teams/${teamId}`);
}
