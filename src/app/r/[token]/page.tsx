import { Logo } from "@/components/Logo";
import { EnablePush } from "@/components/EnablePush";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPanama, typeEmoji, typeLabel } from "@/lib/utils";
import type { ResponseStatus } from "@/lib/types";
import { MarkRead } from "./MarkRead";
import { respond } from "./actions";

export const dynamic = "force-dynamic";

type ResponseData = {
  id: string;
  status: ResponseStatus;
  player_id: string;
  player: { name: string; jersey: number | null } | null;
  callup: {
    type: "match" | "training";
    title: string | null;
    opponent: string | null;
    location: string;
    event_at: string;
    notes: string | null;
    team: { name: string } | null;
  } | null;
};

export default async function RespondPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = createAdminClient();

  const { data } = await admin
    .from("callup_responses")
    .select(
      "id, status, player_id, player:players(name, jersey), callup:callups(type, title, opponent, location, event_at, notes, team:teams(name))",
    )
    .eq("response_token", token)
    .single();

  const res = data as unknown as ResponseData | null;

  if (!res || !res.callup) {
    return (
      <main className="app-shell flex min-h-dvh flex-col items-center justify-center py-10 text-center">
        <div className="mb-6 text-5xl">🤔</div>
        <h1 className="text-2xl font-bold">Este link no es válido</h1>
        <p className="mt-2 text-content-muted">
          Puede que haya vencido o esté mal copiado. Pedile a tu Profe que te lo reenvíe.
        </p>
      </main>
    );
  }

  const { callup, player, status } = res;
  const what = callup.title || typeLabel(callup.type);
  const responded = status === "confirmed" || status === "declined";

  return (
    <main className="app-shell flex min-h-dvh flex-col py-8">
      <MarkRead token={token} />

      <div className="flex items-center justify-center">
        <Logo size={30} />
      </div>

      <div className="flex flex-1 flex-col justify-center py-6">
        <div className="text-center">
          {callup.team?.name && <span className="kicker">{callup.team.name}</span>}
          <h1 className="mt-2 text-3xl font-bold">
            Hola{player?.name ? `, ${player.name.split(" ")[0]}` : ""} 👋
          </h1>
          <p className="mt-1 text-content-muted">Te convocaron. ¿Podés asistir?</p>
        </div>

        {/* Tarjeta del evento */}
        <div className="card mt-6 p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-ink-700 text-3xl">
              {typeEmoji(callup.type)}
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-volt">
                {typeLabel(callup.type)}
              </p>
              <p className="text-lg font-bold leading-tight">{what}</p>
            </div>
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            <Row icon="📅" value={cap(formatPanama(callup.event_at))} />
            <Row icon="📍" value={callup.location} />
            {callup.notes && <Row icon="📝" value={callup.notes} />}
          </dl>
        </div>

        {/* Estado / botones */}
        {responded ? (
          <div className="mt-6">
            <div
              className={
                "card p-5 text-center " +
                (status === "confirmed"
                  ? "border-status-confirmed/40 bg-status-confirmed/5"
                  : "border-status-declined/40 bg-status-declined/5")
              }
            >
              <div className="text-4xl">{status === "confirmed" ? "✅" : "😔"}</div>
              <p className="mt-2 text-xl font-bold">
                {status === "confirmed" ? "¡Estás dentro!" : "Avisaste que no podés"}
              </p>
              <p className="mt-1 text-sm text-content-muted">
                {status === "confirmed"
                  ? "Tu Profe ya lo vio. ¡Nos vemos en la cancha!"
                  : "Tu Profe ya lo sabe. Gracias por avisar."}
              </p>
            </div>

            <p className="mb-2 mt-5 text-center text-sm text-content-muted">
              ¿Cambió algo? Podés actualizar tu respuesta:
            </p>
            <ResponseButtons token={token} compact currentStatus={status} />
          </div>
        ) : (
          <div className="mt-8">
            <ResponseButtons token={token} />
          </div>
        )}

        <div className="mt-6">
          <EnablePush role="player" token={token} />
        </div>
      </div>

      <footer className="space-y-1 pt-4 text-center text-xs text-content-faint">
        <p>Tus datos se usan solo para organizar las convocatorias de tu equipo.</p>
        <p>Enviado con FullTime ⚡</p>
      </footer>
    </main>
  );
}

function ResponseButtons({
  token,
  compact = false,
  currentStatus,
}: {
  token: string;
  compact?: boolean;
  currentStatus?: ResponseStatus;
}) {
  const sizeClass = compact ? "btn-sm" : "text-lg";
  return (
    <div className={compact ? "flex gap-2" : "space-y-3"}>
      <form action={respond} className={compact ? "flex-1" : ""}>
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="status" value="confirmed" />
        <SubmitButton
          variant={compact && currentStatus === "confirmed" ? "ghost" : "volt"}
          className={`w-full ${sizeClass}`}
          pendingText="Enviando…"
        >
          ✅ Sí, voy
        </SubmitButton>
      </form>
      <form action={respond} className={compact ? "flex-1" : ""}>
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="status" value="declined" />
        <SubmitButton
          variant={compact ? "ghost" : "danger"}
          className={`w-full ${sizeClass}`}
          pendingText="Enviando…"
        >
          😔 No puedo
        </SubmitButton>
      </form>
    </div>
  );
}

function Row({ icon, value }: { icon: string; value: string }) {
  return (
    <div className="flex gap-2.5">
      <span aria-hidden>{icon}</span>
      <span className="text-content">{value}</span>
    </div>
  );
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
