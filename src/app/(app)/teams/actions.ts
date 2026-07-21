"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Asegura que exista el perfil del Profe (por si el trigger no corrió).
async function ensureCoach() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  await supabase
    .from("coaches")
    .upsert({ id: user.id, email: user.email }, { onConflict: "id", ignoreDuplicates: true });
  return { supabase, user };
}

export async function createTeam(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim() || null;
  if (!name) return;

  const { supabase, user } = await ensureCoach();

  const { data, error } = await supabase
    .from("teams")
    .insert({ coach_id: user.id, name, category })
    .select("id")
    .single();

  if (error || !data) throw new Error(error?.message ?? "No se pudo crear el equipo.");

  revalidatePath("/dashboard");
  redirect(`/teams/${data.id}`);
}

export async function updateTeam(formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim() || null;
  if (!teamId || !name) return;

  const supabase = await createClient();
  const { error } = await supabase.from("teams").update({ name, category }).eq("id", teamId);
  if (error) throw new Error(error.message);

  revalidatePath(`/teams/${teamId}`);
  revalidatePath("/dashboard");
}

export async function deleteTeam(formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  if (!teamId) return;

  const supabase = await createClient();
  const { error } = await supabase.from("teams").delete().eq("id", teamId);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
