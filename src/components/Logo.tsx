import { cn } from "@/lib/utils";

// Marca de FullTime: un silbato/mark volt + wordmark.
export function Logo({
  className,
  showWord = true,
  size = 32,
}: {
  className?: string;
  showWord?: boolean;
  size?: number;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden
        className="shrink-0"
      >
        <rect width="40" height="40" rx="11" fill="#0F1214" stroke="#252B31" />
        {/* círculo central de una cancha */}
        <circle cx="20" cy="20" r="9.5" stroke="#C6FF00" strokeWidth="2.2" />
        <circle cx="20" cy="20" r="2.2" fill="#C6FF00" />
        <path d="M20 4.5v6M20 29.5v6M4.5 20h6M29.5 20h6" stroke="#C6FF00" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      {showWord && (
        <span className="font-display text-xl font-bold tracking-tight text-content">
          Full<span className="text-volt">Time</span>
        </span>
      )}
    </span>
  );
}
