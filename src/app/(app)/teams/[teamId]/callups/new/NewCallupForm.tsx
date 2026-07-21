"use client";

import { useMemo, useState } from "react";
import type { CallupType, Player } from "@/lib/types";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Avatar } from "@/components/ui/Avatar";
import { cn, toDatetimeLocal } from "@/lib/utils";
import { createCallup } from "../actions";

export function NewCallupForm({ teamId, players }: { teamId: string; players: Player[] }) {
  const [type, setType] = useState<CallupType>("match");
  const [selected, setSelected] = useState<Set<string>>(() => new Set(players.map((p) => p.id)));

  const defaultDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(18, 0, 0, 0);
    return toDatetimeLocal(d);
  }, []);

  const allSelected = selected.size === players.length;

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Interpretamos la hora ingresada SIEMPRE como hora de Panamá (UTC-5, sin
  // horario de verano), sin importar la zona del dispositivo del Profe.
  async function handleSubmit(fd: FormData) {
    const local = String(fd.get("event_at_local") ?? "");
    if (local) fd.set("event_at", new Date(`${local}:00-05:00`).toISOString());
    await createCallup(fd);
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <input type="hidden" name="team_id" value={teamId} />
      <input type="hidden" name="type" value={type} />

      {/* Tipo */}
      <div className="grid grid-cols-2 gap-2">
        <TypeButton active={type === "match"} onClick={() => setType("match")} emoji="⚽" label="Partido" />
        <TypeButton
          active={type === "training"}
          onClick={() => setType("training")}
          emoji="🏃‍♀️"
          label="Entreno"
        />
      </div>

      <div className="card space-y-4 p-5">
        {type === "match" && (
          <div>
            <label className="label" htmlFor="opponent">
              Rival
            </label>
            <input id="opponent" name="opponent" className="field" placeholder="Ej: Chorrillo FC" />
          </div>
        )}

        <div>
          <label className="label" htmlFor="title">
            Título <span className="text-content-faint">(opcional)</span>
          </label>
          <input
            id="title"
            name="title"
            className="field"
            placeholder={type === "match" ? "vs Rival (automático)" : "Ej: Entreno físico"}
          />
        </div>

        <div>
          <label className="label" htmlFor="location">
            Lugar / cancha
          </label>
          <input
            id="location"
            name="location"
            required
            className="field"
            placeholder="Ej: Estadio Maracaná, Cancha 2"
          />
        </div>

        <div>
          <label className="label" htmlFor="event_at_local">
            Fecha y hora
          </label>
          <input
            id="event_at_local"
            name="event_at_local"
            type="datetime-local"
            required
            defaultValue={defaultDate}
            className="field"
          />
        </div>

        <div>
          <label className="label" htmlFor="notes">
            Indicaciones <span className="text-content-faint">(opcional)</span>
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={2}
            className="field resize-none"
            placeholder="Ej: Llegar 30 min antes, traer uniforme oscuro."
          />
        </div>
      </div>

      {/* Selección de jugadoras */}
      <div className="card p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-bold uppercase tracking-wide text-content-muted">
            Convocadas · {selected.size}/{players.length}
          </p>
          <button
            type="button"
            onClick={() => setSelected(allSelected ? new Set() : new Set(players.map((p) => p.id)))}
            className="text-sm font-semibold text-volt"
          >
            {allSelected ? "Ninguna" : "Todas"}
          </button>
        </div>

        <ul className="space-y-1.5">
          {players.map((p) => {
            const on = selected.has(p.id);
            return (
              <li key={p.id}>
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition",
                    on
                      ? "border-volt/40 bg-volt/5"
                      : "border-line bg-ink-900/40 opacity-60",
                  )}
                >
                  <input
                    type="checkbox"
                    name="players"
                    value={p.id}
                    checked={on}
                    onChange={() => toggle(p.id)}
                    className="sr-only"
                  />
                  <Avatar name={p.name} jersey={p.jersey} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.name}</span>
                    {p.position && (
                      <span className="block truncate text-xs text-content-muted">{p.position}</span>
                    )}
                  </span>
                  <span
                    className={cn(
                      "grid h-6 w-6 place-items-center rounded-full border-2 transition",
                      on ? "border-volt bg-volt text-ink-900" : "border-line text-transparent",
                    )}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>

      <SubmitButton
        className="w-full text-lg"
        pendingText="Enviando…"
        variant={selected.size === 0 ? "ghost" : "volt"}
        disabled={selected.size === 0}
      >
        {selected.size === 0 ? "Elegí al menos una jugadora" : "⚡ Enviar convocatoria"}
      </SubmitButton>
    </form>
  );
}

function TypeButton({
  active,
  onClick,
  emoji,
  label,
}: {
  active: boolean;
  onClick: () => void;
  emoji: string;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-2 rounded-2xl border py-4 text-base font-bold transition",
        active
          ? "border-volt bg-volt/10 text-content shadow-volt"
          : "border-line bg-ink-800/60 text-content-muted",
      )}
    >
      <span className="text-xl">{emoji}</span>
      {label}
    </button>
  );
}
