"use client";

import { useState } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { deleteTeam } from "../../actions";

// Borrado en dos pasos: evita eliminar el equipo (y todo su historial) de un toque.
export function ConfirmDeleteTeam({ teamId }: { teamId: string }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button onClick={() => setConfirming(true)} className="btn-danger w-full">
        Borrar equipo
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-center text-sm font-semibold text-status-declined">
        ¿Seguro? Se borra el equipo con sus jugadoras y convocatorias.
      </p>
      <div className="flex gap-2">
        <button onClick={() => setConfirming(false)} className="btn-ghost flex-1">
          Cancelar
        </button>
        <form action={deleteTeam} className="flex-1">
          <input type="hidden" name="team_id" value={teamId} />
          <SubmitButton variant="danger" className="w-full" pendingText="Borrando…">
            Sí, borrar
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
