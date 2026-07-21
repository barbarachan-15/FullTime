import { cn } from "@/lib/utils";

// Barra segmentada: confirmadas / no pueden / sin responder.
export function ProgressBar({
  confirmed,
  declined,
  pending,
  className,
}: {
  confirmed: number;
  declined: number;
  pending: number;
  className?: string;
}) {
  const total = Math.max(confirmed + declined + pending, 1);
  const pct = (n: number) => `${(n / total) * 100}%`;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-ink-600">
        <div className="bg-status-confirmed transition-all" style={{ width: pct(confirmed) }} />
        <div className="bg-status-declined transition-all" style={{ width: pct(declined) }} />
        <div className="bg-status-sent/50 transition-all" style={{ width: pct(pending) }} />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-content-muted">
        <Legend dot="bg-status-confirmed" label="Confirmadas" value={confirmed} />
        <Legend dot="bg-status-declined" label="No pueden" value={declined} />
        <Legend dot="bg-status-sent/60" label="Sin responder" value={pending} />
      </div>
    </div>
  );
}

function Legend({ dot, label, value }: { dot: string; label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("h-2 w-2 rounded-full", dot)} />
      <span className="tabular font-semibold text-content">{value}</span>
      <span>{label}</span>
    </span>
  );
}
