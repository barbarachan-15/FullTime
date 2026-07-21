import { initials, cn } from "@/lib/utils";

export function Avatar({
  name,
  jersey,
  className,
}: {
  name: string;
  jersey?: number | null;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
        "bg-ink-600 text-sm font-bold text-content-muted ring-1 ring-line",
        className,
      )}
    >
      {jersey != null ? (
        <span className="tabular text-content">{jersey}</span>
      ) : (
        initials(name)
      )}
    </span>
  );
}
