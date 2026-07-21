import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// Guarda una suscripción Web Push. Sirve para el Profe (rol "coach") y,
// pensando en el futuro, para la jugadora (rol "player").
export async function POST(req: NextRequest) {
  let body: {
    subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
    role?: "coach" | "player";
    token?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const sub = body.subscription;
  if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
    return NextResponse.json({ error: "Suscripción incompleta" }, { status: 400 });
  }

  const record: Record<string, string | null> = {
    endpoint: sub.endpoint,
    p256dh: sub.keys.p256dh,
    auth: sub.keys.auth,
    user_agent: req.headers.get("user-agent"),
    coach_id: null,
    player_id: null,
  };

  const admin = createAdminClient();

  if (body.role === "coach") {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    record.coach_id = user.id;
  } else if (body.role === "player" && body.token) {
    // La identidad de la jugadora se deriva del token (no se confía en el cliente).
    const { data: resp } = await admin
      .from("callup_responses")
      .select("player_id")
      .eq("response_token", body.token)
      .single();
    if (!resp?.player_id) {
      return NextResponse.json({ error: "Token inválido" }, { status: 400 });
    }
    record.player_id = resp.player_id;
  } else {
    return NextResponse.json({ error: "Rol inválido" }, { status: 400 });
  }
  const { error } = await admin
    .from("push_subscriptions")
    .upsert(record, { onConflict: "endpoint" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
