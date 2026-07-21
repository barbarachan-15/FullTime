import Link from "next/link";
import type { Callup, ResponseStatus } from "@/lib/types";
import { formatPanamaShort, isPastEvent, tally, typeEmoji, typeLabel } from "@/lib/utils";

export function CallupListItem({
  callup,
  statuses,
}: {
  callup: Callup;
  statuses: ResponseStatus[];
}) {
  const t = tally(statuses);
  const past = isPastEvent(callup.event_at);

  return (
    <Link
      href={`/teams/${callup.team_id}/callups/${callup.id}`}
      className="card block p-4 transition hover:border-volt/40"
    >
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink-700 text-xl">
          {typeEmoji(callup.type)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{callup.title || typeLabel(callup.type)}</p>
          <p className="truncate text-sm text-content-muted">
            {formatPanamaShort(callup.event_at)} · {callup.location}
          </p>
        </div>
        <div className="text-right">
          <p className="tabular text-lg font-bold text-status-confirmed">{t.confirmed}</p>
          <p className="text-[11px] text-content-faint">de {t.total}</p>
        </div>
      </div>

      {/* Mini barra de progreso */}
      <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-ink-600">
        <div className="bg-status-confirmed" style={{ width: `${pct(t.confirmed, t.total)}%` }} />
        <div className="bg-status-declined" style={{ width: `${pct(t.declined, t.total)}%` }} />
        <div className="bg-status-sent/50" style={{ width: `${pct(t.pending, t.total)}%` }} />
      </div>
      {past && (
        <span className="mt-2 inline-block text-[11px] font-medium uppercase tracking-wide text-content-faint">
          Finalizada
        </span>
      )}
    </Link>
  );
}

function pct(n: number, total: number) {
  return total > 0 ? (n / total) * 100 : 0;
}
