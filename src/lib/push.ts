import "server-only";

import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/env";
import { formatPanamaShort } from "@/lib/utils";

// -----------------------------------------------------------------------------
// Web Push (VAPID). Todo esto es OPCIONAL: si el fundador todavía no generó
// las llaves VAPID, estas funciones simplemente no hacen nada (la app sigue
// funcionando perfecto, solo sin avisos push).
// -----------------------------------------------------------------------------

let configured = false;

export function isPushConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

function ensureConfigured(): boolean {
  if (configured) return true;
  if (!isPushConfigured()) return false;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:hola@fulltime.app",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  configured = true;
  return true;
}

type Sub = { id: string; endpoint: string; p256dh: string; auth: string };
type Payload = { title: string; body: string; url?: string; tag?: string };

async function deliver(sub: Sub, payload: Payload) {
  const admin = createAdminClient();
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
    );
  } catch (err) {
    const statusCode = (err as { statusCode?: number })?.statusCode;
    // 404/410 => la suscripción ya no existe. La limpiamos.
    if (statusCode === 404 || statusCode === 410) {
      await admin.from("push_subscriptions").delete().eq("id", sub.id);
    }
  }
}

// Aviso a las jugadoras cuando se crea una convocatoria.
// Cada una recibe un aviso que abre SU propio link de respuesta.
export async function notifyNewCallup(callupId: string): Promise<void> {
  if (!ensureConfigured()) return;
  const admin = createAdminClient();

  const { data: callupData } = await admin
    .from("callups")
    .select("id, type, title, event_at, location, team:teams(name)")
    .eq("id", callupId)
    .single();
  const callup = callupData as unknown as {
    id: string;
    type: "match" | "training";
    title: string | null;
    event_at: string;
    location: string;
    team: { name: string } | null;
  } | null;
  if (!callup) return;

  const { data: responses } = await admin
    .from("callup_responses")
    .select("player_id, response_token")
    .eq("callup_id", callupId);
  if (!responses?.length) return;

  const playerIds = responses.map((r) => r.player_id);
  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth, player_id")
    .in("player_id", playerIds);
  if (!subs?.length) return;

  const tokenByPlayer = new Map(responses.map((r) => [r.player_id, r.response_token]));
  const site = getSiteUrl();
  const teamName = callup.team?.name ?? "Tu equipo";
  const kind = callup.type === "match" ? "Partido" : "Entrenamiento";
  const body = `${kind} · ${formatPanamaShort(callup.event_at)} · ${callup.location}`;

  await Promise.allSettled(
    subs.map((s) => {
      const token = tokenByPlayer.get(s.player_id as string);
      return deliver(s, {
        title: `📋 ${teamName} te convocó`,
        body,
        url: token ? `${site}/r/${token}` : site,
        tag: `callup-${callupId}`,
      });
    }),
  );
}

// Aviso al Profe cuando una jugadora responde.
export async function notifyCoachOfResponse(
  callupId: string,
  playerName: string,
  status: "confirmed" | "declined",
): Promise<void> {
  if (!ensureConfigured()) return;
  const admin = createAdminClient();

  const { data: callupData } = await admin
    .from("callups")
    .select("id, team_id, title, type, team:teams(name, coach_id)")
    .eq("id", callupId)
    .single();
  const callup = callupData as unknown as {
    id: string;
    team_id: string;
    title: string | null;
    type: "match" | "training";
    team: { name: string; coach_id: string } | null;
  } | null;
  if (!callup) return;

  const coachId = callup.team?.coach_id;
  if (!coachId) return;

  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("coach_id", coachId);
  if (!subs?.length) return;

  const verb = status === "confirmed" ? "✅ confirmó" : "❌ no puede";
  const site = getSiteUrl();

  await Promise.allSettled(
    subs.map((s) =>
      deliver(s, {
        title: `${playerName} ${verb}`,
        body: callup.title || (callup.type === "match" ? "Partido" : "Entrenamiento"),
        url: `${site}/teams/${callup.team_id}/callups/${callupId}`,
        tag: `resp-${callupId}`,
      }),
    ),
  );
}
