import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { updateTeam, deleteTeam } from "../../actions";

export const dynamic = "force-dynamic";

export default async function TeamSettingsPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const supabase = await createClient();
  const { data: team } = await supabase.from("teams").select("*").eq("id", teamId).single();
  if (!team) notFound();

  return (
    <div className="animate-fade-up">
      <PageHeader title="Ajustes del equipo" backHref={`/teams/${teamId}`} />

      <form action={updateTeam} className="card space-y-4 p-5">
        <input type="hidden" name="team_id" value={teamId} />
        <div>
          <label className="label" htmlFor="name">
            Nombre
          </label>
          <input id="name" name="name" required defaultValue={team.name} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="category">
            Categoría
          </label>
          <input
            id="category"
            name="category"
            defaultValue={team.category ?? ""}
            className="field"
            placeholder="Opcional"
          />
        </div>
        <SubmitButton className="w-full" pendingText="Guardando…">
          Guardar cambios
        </SubmitButton>
      </form>

      <div className="card mt-6 space-y-3 border-status-declined/30 p-5">
        <div>
          <h2 className="font-bold text-status-declined">Zona de peligro</h2>
          <p className="mt-1 text-sm text-content-muted">
            Borrar el equipo elimina también sus jugadoras y convocatorias. No se puede deshacer.
          </p>
        </div>
        <form action={deleteTeam}>
          <input type="hidden" name="team_id" value={teamId} />
          <SubmitButton variant="danger" className="w-full" pendingText="Borrando…">
            Borrar equipo
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
