"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Callup, ResponseWithPlayer } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { ProgressBar } from "@/components/ProgressBar";
import { StatusPill } from "@/components/ui/StatusPill";
import { Avatar } from "@/components/ui/Avatar";
import {
  cn,
  formatPanama,
  relativeTime,
  tally,
  typeEmoji,
  typeLabel,
  whatsappLink,
} from "@/lib/utils";
import { remindPending } from "../actions";

type CallupWithTeam = Callup & { team: { name: string } | null };

export function StatusView({
  teamId,
  callup,
  initial,
}: {
  teamId: string;
  callup: CallupWithTeam;
  initial: ResponseWithPlayer[];
}) {
  const [responses, setResponses] = useState<ResponseWithPlayer[]>(initial);
  const [live, setLive] = useState(false);

  // Suscripción en vivo: cuando una jugadora responde, aplicamos el cambio
  // directamente (merge por id) para evitar carreras de refetch.
  useEffect(() => {
    const supabase = createClient();

    const refetch = async () => {
      const { data } = await supabase
        .from("callup_responses")
        .select("*, player:players(*)")
        .eq("callup_id", callup.id);
      if (data) setResponses(data as unknown as ResponseWithPlayer[]);
    };

    const channel = supabase
      .channel(`callup-${callup.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "callup_responses",
          filter: `callup_id=eq.${callup.id}`,
        },
        (payload) => {
          setResponses((prev) => {
            if (payload.eventType === "DELETE") {
              const oldId = (payload.old as { id?: string })?.id;
              return prev.filter((r) => r.id !== oldId);
            }
            const row = payload.new as Partial<ResponseWithPlayer> & { id: string };
            const idx = prev.findIndex((r) => r.id === row.id);
            if (idx === -1) {
              // Fila nueva sin datos de jugadora: refrescamos una vez.
              void refetch();
              return prev;
            }
            const next = [...prev];
            next[idx] = { ...next[idx], ...row };
            return next;
          });
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      supabase.removeChannel(channel);
    };
  }, [callup.id]);

  const sorted = useMemo(
    () =>
      [...responses].sort((a, b) =>
        (a.player?.name ?? "").localeCompare(b.player?.name ?? "", "es"),
      ),
    [responses],
  );

  const t = tally(responses.map((r) => r.status));
  const pending = sorted.filter((r) => r.status === "sent" || r.status === "read");
  const confirmed = sorted.filter((r) => r.status === "confirmed");
  const declined = sorted.filter((r) => r.status === "declined");

  const what = callup.title || typeLabel(callup.type);

  // Construye el mensaje de WhatsApp con el link de respuesta de la jugadora.
  function messageFor(name: string, token: string, origin: string) {
    const link = `${origin}/r/${token}`;
    return (
      `Hola ${name}! 👋 Te convoqué para:\n` +
      `${typeEmoji(callup.type)} ${what}\n` +
      `📅 ${formatPanama(callup.event_at)}\n` +
      `📍 ${callup.location}\n\n` +
      `Confirmá tu asistencia con un toque 👇\n${link}`
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title={what}
        subtitle={callup.team?.name ?? undefined}
        backHref={`/teams/${teamId}`}
        action={
          <span
            className={cn(
              "pill",
              live
                ? "border-status-confirmed/30 bg-status-confirmed/10 text-status-confirmed"
                : "border-line bg-ink-700 text-content-faint",
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                live ? "animate-pulse bg-status-confirmed" : "bg-content-faint",
              )}
            />
            {live ? "En vivo" : "…"}
          </span>
        }
      />

      {/* Datos del evento */}
      <div className="card p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink-700 text-2xl">
            {typeEmoji(callup.type)}
          </span>
          <div>
            <p className="font-semibold capitalize">{formatPanama(callup.event_at)}</p>
            <p className="text-sm text-content-muted">📍 {callup.location}</p>
          </div>
        </div>
        {callup.notes && (
          <p className="mt-3 rounded-xl bg-ink-900/60 p-3 text-sm text-content-muted">
            {callup.notes}
          </p>
        )}
      </div>

      {/* Resumen */}
      <div className="card mt-4 p-4">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <p className="tabular text-4xl font-bold text-status-confirmed">{t.confirmed}</p>
            <p className="text-sm text-content-muted">confirmadas de {t.total}</p>
          </div>
          <div className="text-right text-sm">
            <p className="tabular font-semibold text-status-declined">{t.declined} no pueden</p>
            <p className="tabular font-semibold text-content-muted">{t.pending} sin responder</p>
          </div>
        </div>
        <ProgressBar confirmed={t.confirmed} declined={t.declined} pending={t.pending} />
      </div>

      {/* Grupos */}
      <div className="mt-6 space-y-6">
        <Group
          title="Sin responder"
          count={pending.length}
          accent="text-status-sent"
          topSlot={<PendingActions callupId={callup.id} pending={pending} />}
        >
          {pending.map((r) => (
            <PendingRow key={r.id} r={r} message={messageFor} />
          ))}
        </Group>

        <Group title="Confirmadas" count={confirmed.length} accent="text-status-confirmed">
          {confirmed.map((r) => (
            <RespondedRow key={r.id} r={r} />
          ))}
        </Group>

        <Group title="No pueden" count={declined.length} accent="text-status-declined">
          {declined.map((r) => (
            <RespondedRow key={r.id} r={r} />
          ))}
        </Group>
      </div>
    </div>
  );
}

function Group({
  title,
  count,
  accent,
  children,
  topSlot,
}: {
  title: string;
  count: number;
  accent: string;
  children: React.ReactNode;
  topSlot?: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <section>
      <h2 className={cn("mb-2.5 text-sm font-bold uppercase tracking-wide", accent)}>
        {title} · {count}
      </h2>
      {topSlot}
      <ul className="space-y-2">{children}</ul>
    </section>
  );
}

function PendingActions({
  callupId,
  pending,
}: {
  callupId: string;
  pending: ResponseWithPlayer[];
}) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function remind() {
    setBusy(true);
    setMsg(null);
    try {
      const n = await remindPending(callupId);
      setMsg(
        n > 0
          ? `Aviso enviado a ${n} ${n === 1 ? "jugadora" : "jugadoras"}.`
          : "Todavía nadie activó los avisos. Compartí su link por WhatsApp 👇",
      );
    } catch {
      setMsg("No se pudo enviar el aviso.");
    }
    setBusy(false);
  }

  async function copyAll() {
    const origin = window.location.origin;
    const text = pending
      .map((r) => `${r.player?.name ?? ""}: ${origin}/r/${r.response_token}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* portapapeles bloqueado */
    }
  }

  return (
    <div className="mb-3 space-y-2">
      <div className="flex gap-2">
        <button onClick={remind} disabled={busy} className="btn-ghost btn-sm flex-1">
          {busy ? "Enviando…" : "🔔 Recordar"}
        </button>
        <button onClick={copyAll} className="btn-ghost btn-sm flex-1">
          {copied ? "¡Copiado!" : "📋 Copiar links"}
        </button>
      </div>
      {msg && <p className="text-xs text-content-muted">{msg}</p>}
    </div>
  );
}

function PendingRow({
  r,
  message,
}: {
  r: ResponseWithPlayer;
  message: (name: string, token: string, origin: string) => string;
}) {
  const [copied, setCopied] = useState(false);
  const hasPhone = Boolean(r.player?.phone);

  function shareWhatsApp() {
    const wa = whatsappLink(
      r.player?.phone ?? null,
      message(r.player?.name ?? "", r.response_token, window.location.origin),
    );
    if (wa) window.open(wa, "_blank", "noopener");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/r/${r.response_token}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* algunos navegadores bloquean el portapapeles */
    }
  }

  return (
    <li className="card p-3">
      <div className="flex items-center gap-3">
        <Avatar name={r.player?.name ?? "?"} jersey={r.player?.jersey} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{r.player?.name}</p>
          <p className="text-xs text-content-faint">
            {r.status === "read" ? `Leyó ${relativeTime(r.read_at)}` : "Aún no abre el link"}
          </p>
        </div>
        <StatusPill status={r.status} />
      </div>
      <div className="mt-2.5 flex gap-2">
        {hasPhone && (
          <button onClick={shareWhatsApp} className="btn-volt btn-sm flex-1">
            WhatsApp
          </button>
        )}
        <button onClick={copy} className={cn("btn-ghost btn-sm", hasPhone ? "" : "flex-1")}>
          {copied ? "¡Copiado!" : "Copiar link"}
        </button>
      </div>
    </li>
  );
}

function RespondedRow({ r }: { r: ResponseWithPlayer }) {
  return (
    <li className="card flex items-center gap-3 p-3">
      <Avatar name={r.player?.name ?? "?"} jersey={r.player?.jersey} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{r.player?.name}</p>
        <p className="text-xs text-content-faint">
          {relativeTime(r.responded_at)}
          {r.note ? ` · "${r.note}"` : ""}
        </p>
      </div>
      <StatusPill status={r.status} />
    </li>
  );
}
