import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { CallupListItem } from "@/components/CallupListItem";
import { RosterSection } from "./RosterSection";
import type { Callup, Player, ResponseStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

type CallupWithStatuses = Callup & { callup_responses: { status: ResponseStatus }[] };

export default async function TeamPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const supabase = await createClient();

  const { data: team } = await supabase.from("teams").select("*").eq("id", teamId).single();
  if (!team) notFound();

  const [{ data: playersData }, { data: callupsData }] = await Promise.all([
    supabase
      .from("players")
      .select("*")
      .eq("team_id", teamId)
      .eq("is_active", true)
      .order("jersey", { ascending: true, nullsFirst: false })
      .order("name", { ascending: true }),
    supabase
      .from("callups")
      .select("*, callup_responses(status)")
      .eq("team_id", teamId)
      .order("event_at", { ascending: false }),
  ]);

  const players = (playersData ?? []) as Player[];
  const callups = (callupsData ?? []) as unknown as CallupWithStatuses[];

  const now = Date.now();
  const upcoming = callups
    .filter((c) => new Date(c.event_at).getTime() >= now)
    .sort((a, b) => new Date(a.event_at).getTime() - new Date(b.event_at).getTime());
  const past = callups
    .filter((c) => new Date(c.event_at).getTime() < now)
    .slice(0, 3);

  const canConvoke = players.length > 0;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title={team.name}
        subtitle={team.category ?? undefined}
        backHref="/dashboard"
        action={
          <Link
            href={`/teams/${teamId}/settings`}
            className="grid h-10 w-10 place-items-center rounded-xl border border-line text-content-muted transition hover:text-volt"
            aria-label="Ajustes del equipo"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
              <path
                d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </svg>
          </Link>
        }
      />

      {/* CTA principal */}
      {canConvoke ? (
        <Link href={`/teams/${teamId}/callups/new`} className="btn-volt w-full text-lg">
          ⚡ Nueva convocatoria
        </Link>
      ) : (
        <div className="card p-4 text-center text-sm text-content-muted">
          Agregá al menos una jugadora para poder convocar.
        </div>
      )}

      {/* Próximas convocatorias */}
      {upcoming.length > 0 && (
        <section className="mt-7">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-content-muted">
            Próximas
          </h2>
          <ul className="space-y-2.5">
            {upcoming.map((c) => (
              <li key={c.id}>
                <CallupListItem callup={c} statuses={c.callup_responses.map((r) => r.status)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Historial reciente */}
      {past.length > 0 && (
        <section className="mt-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-content-muted">
              Historial
            </h2>
            <Link href={`/teams/${teamId}/callups`} className="text-sm font-semibold text-volt">
              Ver todo
            </Link>
          </div>
          <ul className="space-y-2.5">
            {past.map((c) => (
              <li key={c.id}>
                <CallupListItem callup={c} statuses={c.callup_responses.map((r) => r.status)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Plantilla */}
      <RosterSection teamId={teamId} players={players} />
    </div>
  );
}
