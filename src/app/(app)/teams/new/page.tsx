import { PageHeader } from "@/components/PageHeader";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { createTeam } from "../actions";

export default function NewTeamPage() {
  return (
    <div className="animate-fade-up">
      <PageHeader title="Nuevo equipo" subtitle="Ponele nombre a tu equipo." backHref="/dashboard" />

      <form action={createTeam} className="card space-y-4 p-5">
        <div>
          <label className="label" htmlFor="name">
            Nombre del equipo
          </label>
          <input
            id="name"
            name="name"
            required
            autoFocus
            className="field"
            placeholder="Ej: Panteras FC"
          />
        </div>
        <div>
          <label className="label" htmlFor="category">
            Categoría <span className="text-content-faint">(opcional)</span>
          </label>
          <input id="category" name="category" className="field" placeholder="Ej: Mayor, Sub-17…" />
        </div>
        <SubmitButton className="w-full" pendingText="Creando…">
          Crear equipo
        </SubmitButton>
      </form>
    </div>
  );
}
