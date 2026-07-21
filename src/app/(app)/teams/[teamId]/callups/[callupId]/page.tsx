import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusView } from "./StatusView";
import type { Callup, ResponseWithPlayer } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CallupStatusPage({
  params,
}: {
  params: Promise<{ teamId: string; callupId: string }>;
}) {
  const { teamId, callupId } = await params;
  const supabase = await createClient();

  const { data: callupData } = await supabase
    .from("callups")
    .select("*, team:teams(name)")
    .eq("id", callupId)
    .single();
  const callup = callupData as unknown as (Callup & { team: { name: string } | null }) | null;
  if (!callup || callup.team_id !== teamId) notFound();

  const { data: responsesData } = await supabase
    .from("callup_responses")
    .select("*, player:players(*)")
    .eq("callup_id", callupId);

  const initial = (responsesData ?? []) as unknown as ResponseWithPlayer[];

  return <StatusView teamId={teamId} callup={callup} initial={initial} />;
}
