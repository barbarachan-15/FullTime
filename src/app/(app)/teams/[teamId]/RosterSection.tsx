"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { Player } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { addPlayer, removePlayer, updatePlayer } from "./players/actions";

export function RosterSection({ teamId, players }: { teamId: string; players: Player[] }) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const addFormRef = useRef<HTMLFormElement>(null);

  async function handleAdd(fd: FormData) {
    await addPlayer(fd);
    addFormRef.current?.reset();
    setAdding(false);
  }

  return (
    <section className="mt-7">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wide text-content-muted">
          Plantilla · {players.length}
        </h2>
        {!adding && (
          <div className="flex items-center gap-3">
            <Link
              href={`/teams/${teamId}/players/import`}
              className="text-sm font-semibold text-volt"
            >
              📷 Foto
            </Link>
            <button onClick={() => setAdding(true)} className="text-sm font-semibold text-volt">
              ＋ Agregar
            </button>
          </div>
        )}
      </div>

      {adding && (
        <form ref={addFormRef} action={handleAdd} className="card mb-3 space-y-3 p-4">
          <input type="hidden" name="team_id" value={teamId} />
          <input name="name" required autoFocus className="field" placeholder="Nombre de la jugadora" />
          <div className="grid grid-cols-2 gap-3">
            <input name="jersey" type="number" inputMode="numeric" className="field" placeholder="N°" />
            <input name="position" className="field" placeholder="Posición" />
          </div>
          <input name="phone" type="tel" inputMode="tel" className="field" placeholder="Teléfono (WhatsApp)" />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="btn-ghost btn-sm flex-1"
            >
              Cancelar
            </button>
            <SubmitButton className="btn-sm flex-1" pendingText="Guardando…">
              Guardar
            </SubmitButton>
          </div>
        </form>
      )}

      {players.length === 0 && !adding ? (
        <div className="card p-6 text-center text-sm text-content-muted">
          Todavía no hay jugadoras. Tocá <span className="font-semibold text-volt">＋ Agregar</span>{" "}
          para armar tu plantilla.
        </div>
      ) : (
        <ul className="space-y-2">
          {players.map((p) =>
            editingId === p.id ? (
              <EditRow
                key={p.id}
                player={p}
                teamId={teamId}
                onClose={() => setEditingId(null)}
              />
            ) : (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setEditingId(p.id)}
                  className="card flex w-full items-center gap-3 p-3 text-left transition hover:border-volt/40"
                  aria-label={`Editar a ${p.name}`}
                >
                  <Avatar name={p.name} jersey={p.jersey} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.name}</p>
                    <p className="truncate text-sm text-content-muted">
                      {[p.position, p.phone].filter(Boolean).join(" · ") || "Sin datos extra"}
                    </p>
                  </div>
                  <span className="text-xs text-content-faint">Editar</span>
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </section>
  );
}

function EditRow({
  player,
  teamId,
  onClose,
}: {
  player: Player;
  teamId: string;
  onClose: () => void;
}) {
  async function handleUpdate(fd: FormData) {
    await updatePlayer(fd);
    onClose();
  }
  async function handleRemove(fd: FormData) {
    await removePlayer(fd);
    onClose();
  }

  return (
    <li className="card space-y-3 p-4">
      <form action={handleUpdate} className="space-y-3">
        <input type="hidden" name="team_id" value={teamId} />
        <input type="hidden" name="player_id" value={player.id} />
        <input name="name" required defaultValue={player.name} className="field" placeholder="Nombre" />
        <div className="grid grid-cols-2 gap-3">
          <input
            name="jersey"
            type="number"
            defaultValue={player.jersey ?? ""}
            className="field"
            placeholder="N°"
          />
          <input
            name="position"
            defaultValue={player.position ?? ""}
            className="field"
            placeholder="Posición"
          />
        </div>
        <input
          name="phone"
          type="tel"
          defaultValue={player.phone ?? ""}
          className="field"
          placeholder="Teléfono"
        />
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="btn-ghost btn-sm flex-1">
            Cancelar
          </button>
          <SubmitButton className="btn-sm flex-1" pendingText="Guardando…">
            Guardar
          </SubmitButton>
        </div>
      </form>
      <form action={handleRemove}>
        <input type="hidden" name="team_id" value={teamId} />
        <input type="hidden" name="player_id" value={player.id} />
        <SubmitButton variant="danger" className="btn-sm w-full" pendingText="Quitando…">
          Quitar del equipo
        </SubmitButton>
      </form>
    </li>
  );
}
