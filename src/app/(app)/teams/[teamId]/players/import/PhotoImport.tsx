"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Spinner } from "@/components/ui/SubmitButton";
import { importPlayers } from "../actions";

type Stage = "idle" | "reading" | "review" | "saving";
type Row = { name: string; jersey: string; position: string };

export function PhotoImport({ teamId }: { teamId: string }) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("idle");
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    setStage("reading");
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const base64 = dataUrl.split(",")[1] ?? "";

      const res = await fetch("/api/roster/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, mediaType: file.type }),
      });
      const json = await res.json();

      if (!res.ok || json.error) {
        setError(json.error ?? "No pudimos leer la imagen.");
        setStage("idle");
        return;
      }
      const players = (json.players ?? []) as {
        name: string;
        jersey: number | null;
        position: string | null;
      }[];
      if (players.length === 0) {
        setError("No encontramos jugadoras en la imagen. Probá con otra foto.");
        setStage("idle");
        return;
      }
      setRows(
        players.map((p) => ({
          name: p.name,
          jersey: p.jersey != null ? String(p.jersey) : "",
          position: p.position ?? "",
        })),
      );
      setStage("review");
    } catch {
      setError("Hubo un problema leyendo la imagen.");
      setStage("idle");
    }
  }

  function update(i: number, key: keyof Row, value: string) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));
  }
  function remove(i: number) {
    setRows((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function handleImport() {
    setStage("saving");
    const players = rows
      .filter((r) => r.name.trim())
      .map((r) => ({
        name: r.name.trim(),
        jersey: r.jersey.trim() ? Number(r.jersey) : null,
        position: r.position.trim() || null,
      }));
    try {
      await importPlayers(teamId, players);
      router.push(`/teams/${teamId}`);
    } catch {
      setError("No pudimos guardar. Probá de nuevo.");
      setStage("review");
    }
  }

  if (stage === "review" || stage === "saving") {
    return (
      <div className="space-y-4">
        <p className="text-sm text-content-muted">
          Revisá y corregí lo que haga falta. Podés borrar filas que no sean jugadoras.
        </p>
        <ul className="space-y-2">
          {rows.map((r, i) => (
            <li key={i} className="card space-y-2 p-3">
              <div className="flex gap-2">
                <input
                  value={r.jersey}
                  onChange={(e) => update(i, "jersey", e.target.value)}
                  inputMode="numeric"
                  className="field w-16 text-center"
                  placeholder="N°"
                />
                <input
                  value={r.name}
                  onChange={(e) => update(i, "name", e.target.value)}
                  className="field flex-1"
                  placeholder="Nombre"
                />
                <button
                  onClick={() => remove(i)}
                  className="grid w-10 shrink-0 place-items-center rounded-xl border border-line text-content-faint hover:text-status-declined"
                  aria-label="Quitar fila"
                >
                  ✕
                </button>
              </div>
              <input
                value={r.position}
                onChange={(e) => update(i, "position", e.target.value)}
                className="field"
                placeholder="Posición (opcional)"
              />
            </li>
          ))}
        </ul>

        <button
          onClick={() => setRows((p) => [...p, { name: "", jersey: "", position: "" }])}
          className="btn-ghost btn-sm w-full"
        >
          ＋ Agregar fila
        </button>

        {error && <p className="text-sm text-status-declined">{error}</p>}

        <button onClick={handleImport} disabled={stage === "saving"} className="btn-volt w-full">
          {stage === "saving" ? <Spinner /> : null}
          Importar {rows.filter((r) => r.name.trim()).length} jugadoras
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="card p-6 text-center">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-ink-700 text-2xl">
          📷
        </div>
        <h2 className="font-bold">Tomá o subí una foto de tu lista</h2>
        <p className="mt-1 text-sm text-content-muted">
          Puede ser una planilla, una lista a mano o una captura. La leemos y la convertimos en tu
          plantilla.
        </p>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />

        <button
          onClick={() => fileRef.current?.click()}
          disabled={stage === "reading"}
          className="btn-volt mt-5 w-full"
        >
          {stage === "reading" ? (
            <>
              <Spinner /> Leyendo la foto…
            </>
          ) : (
            "Elegir foto"
          )}
        </button>
      </div>

      {error && (
        <p className="rounded-xl border border-status-declined/30 bg-status-declined/10 px-3 py-2.5 text-sm text-status-declined">
          {error}
        </p>
      )}

      <Link href={`/teams/${teamId}`} className="btn-ghost btn-sm w-full">
        Mejor las agrego a mano
      </Link>
    </div>
  );
}
