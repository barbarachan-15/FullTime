import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { PhotoImport } from "./PhotoImport";

export const dynamic = "force-dynamic";

export default async function ImportRosterPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const supabase = await createClient();
  const { data: team } = await supabase.from("teams").select("name").eq("id", teamId).single();
  if (!team) notFound();

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Cargar desde foto"
        subtitle={team.name}
        backHref={`/teams/${teamId}`}
      />
      <PhotoImport teamId={teamId} />
    </div>
  );
}
