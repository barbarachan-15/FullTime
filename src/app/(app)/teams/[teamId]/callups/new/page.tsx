import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { NewCallupForm } from "./NewCallupForm";
import type { Player } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function NewCallupPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const supabase = await createClient();

  const { data: team } = await supabase.from("teams").select("name").eq("id", teamId).single();
  if (!team) notFound();

  const { data: playersData } = await supabase
    .from("players")
    .select("*")
    .eq("team_id", teamId)
    .eq("is_active", true)
    .order("jersey", { ascending: true, nullsFirst: false })
    .order("name", { ascending: true });

  const players = (playersData ?? []) as Player[];
  if (players.length === 0) redirect(`/teams/${teamId}`);

  return (
    <div className="animate-fade-up">
      <PageHeader title="Nueva convocatoria" subtitle={team.name} backHref={`/teams/${teamId}`} />
      <NewCallupForm teamId={teamId} players={players} />
    </div>
  );
}
