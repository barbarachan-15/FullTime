import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { CallupListItem } from "@/components/CallupListItem";
import type { Callup, ResponseStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

type CallupWithStatuses = Callup & { callup_responses: { status: ResponseStatus }[] };

export default async function CallupsHistoryPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const supabase = await createClient();

  const { data: team } = await supabase.from("teams").select("name").eq("id", teamId).single();
  if (!team) notFound();

  const { data } = await supabase
    .from("callups")
    .select("*, callup_responses(status)")
    .eq("team_id", teamId)
    .order("event_at", { ascending: false });

  const callups = (data ?? []) as unknown as CallupWithStatuses[];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Convocatorias"
        subtitle={team.name}
        backHref={`/teams/${teamId}`}
        action={
          <Link
            href={`/teams/${teamId}/callups/new`}
            className="btn-volt btn-sm"
            aria-label="Nueva convocatoria"
          >
            ＋ Nueva
          </Link>
        }
      />

      {callups.length === 0 ? (
        <div className="card p-6 text-center text-content-muted">
          Todavía no hay convocatorias para este equipo.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {callups.map((c) => (
            <li key={c.id}>
              <CallupListItem callup={c} statuses={c.callup_responses.map((r) => r.status)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
