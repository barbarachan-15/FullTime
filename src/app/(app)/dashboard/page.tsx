import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EnablePush } from "@/components/EnablePush";
import { formatPanamaShort, typeEmoji, typeLabel } from "@/lib/utils";
import type { Callup } from "@/lib/types";

export const dynamic = "force-dynamic";

type TeamWithCounts = {
  id: string;
  name: string;
  category: string | null;
  players: { count: number }[];
  callups: { count: number }[];
};

type UpcomingCallup = Callup & { team: { name: string } | null };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: coach }, { data: teamsData }] = await Promise.all([
    supabase.from("coaches").select("full_name").eq("id", user!.id).single(),
    supabase
      .from("teams")
      .select("id, name, category, players(count), callups(count)")
      .order("created_at", { ascending: true }),
  ]);

  const teams = (teamsData ?? []) as unknown as TeamWithCounts[];

  const nowIso = new Date().toISOString();
  const { data: upcomingData } = await supabase
    .from("callups")
    .select("*, team:teams(name)")
    .gte("event_at", nowIso)
    .order("event_at", { ascending: true })
    .limit(4);
  const upcoming = (upcomingData ?? []) as unknown as UpcomingCallup[];

  const firstName = (coach?.full_name || user?.email || "Profe").split(" ")[0];

  return (
    <div className="animate-fade-up">
      <div className="pt-6 pb-2">
        <p className="text-sm text-content-muted">Hola,</p>
        <h1 className="text-2xl font-bold">{firstName} 👋</h1>
      </div>

      <EnablePush role="coach" />

      {teams.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {upcoming.length > 0 && (
            <section className="mt-6">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-content-muted">
                Próximas convocatorias
              </h2>
              <ul className="space-y-2.5">
                {upcoming.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/teams/${c.team_id}/callups/${c.id}`}
                      className="card flex items-center gap-3 p-3.5 transition hover:border-volt/40"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink-700 text-xl">
                        {typeEmoji(c.type)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">
                          {c.title || typeLabel(c.type)}
                          {c.team ? <span className="text-content-faint"> · {c.team.name}</span> : null}
                        </p>
                        <p className="truncate text-sm text-content-muted">
                          {formatPanamaShort(c.event_at)} · {c.location}
                        </p>
                      </div>
                      <Chevron />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-content-muted">
                Tus equipos
              </h2>
              <Link href="/teams/new" className="text-sm font-semibold text-volt">
                ＋ Nuevo
              </Link>
            </div>
            <ul className="space-y-2.5">
              {teams.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/teams/${t.id}`}
                    className="card flex items-center gap-3 p-4 transition hover:border-volt/40"
                  >
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-volt-grad text-lg font-bold text-ink-900">
                      {t.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-bold">{t.name}</p>
                      <p className="text-sm text-content-muted">
                        {t.players?.[0]?.count ?? 0} jugadoras · {t.callups?.[0]?.count ?? 0}{" "}
                        convocatorias
                      </p>
                    </div>
                    <Chevron />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="card mt-6 p-6 text-center">
      <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-ink-700 text-3xl">
        ⚽
      </div>
      <h2 className="text-xl font-bold">Creá tu primer equipo</h2>
      <p className="mt-2 text-content-muted">
        Agregá a tus jugadoras una vez y convocalas cuando quieras.
      </p>
      <Link href="/teams/new" className="btn-volt mt-5 w-full">
        Crear equipo
      </Link>
    </div>
  );
}

function Chevron() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="shrink-0 text-content-faint" aria-hidden>
      <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
