import type { ResponseStatus } from "@/lib/types";
import { STATUS_META, cn } from "@/lib/utils";

export function StatusPill({ status, className }: { status: ResponseStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span className={cn("pill", meta.bg, meta.text, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}
