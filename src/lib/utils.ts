import { format, formatDistanceToNow, isPast, isToday, isTomorrow } from "date-fns";
import { es } from "date-fns/locale";
import type { CallupType, ResponseStatus } from "@/lib/types";

// Combinador simple de clases (sin dependencias extra).
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

// ---- Fechas (en español, zona horaria de Panamá por defecto del navegador) ---
export function formatEventDate(iso: string): string {
  const d = new Date(iso);
  const time = format(d, "h:mm a", { locale: es });
  if (isToday(d)) return `Hoy · ${time}`;
  if (isTomorrow(d)) return `Mañana · ${time}`;
  return format(d, "EEE d 'de' MMM · h:mm a", { locale: es });
}

export function formatFullEventDate(iso: string): string {
  return format(new Date(iso), "EEEE d 'de' MMMM, h:mm a", { locale: es });
}

export function relativeTime(iso: string | null): string {
  if (!iso) return "";
  return formatDistanceToNow(new Date(iso), { locale: es, addSuffix: true });
}

// Formatea SIEMPRE en hora de Panamá (útil en el servidor, donde la zona
// horaria por defecto es UTC). Ej: "lunes 21 de julio, 6:00 p. m.".
export function formatPanama(iso: string): string {
  return new Intl.DateTimeFormat("es-PA", {
    timeZone: "America/Panama",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

// Versión corta para notificaciones. Ej: "lun 21 jul, 6:00 p. m.".
export function formatPanamaShort(iso: string): string {
  return new Intl.DateTimeFormat("es-PA", {
    timeZone: "America/Panama",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export function isPastEvent(iso: string): boolean {
  return isPast(new Date(iso));
}

// Para el <input type="datetime-local"> necesitamos "YYYY-MM-DDTHH:mm".
export function toDatetimeLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

// ---- Estados de respuesta ---------------------------------------------------
export const STATUS_META: Record<
  ResponseStatus,
  { label: string; short: string; dot: string; text: string; bg: string }
> = {
  confirmed: {
    label: "Confirmada",
    short: "Confirmó",
    dot: "bg-status-confirmed",
    text: "text-status-confirmed",
    bg: "bg-status-confirmed/10 border-status-confirmed/30",
  },
  declined: {
    label: "No puede",
    short: "Declinó",
    dot: "bg-status-declined",
    text: "text-status-declined",
    bg: "bg-status-declined/10 border-status-declined/30",
  },
  read: {
    label: "Leída",
    short: "Leyó",
    dot: "bg-status-read",
    text: "text-status-read",
    bg: "bg-status-read/10 border-status-read/30",
  },
  sent: {
    label: "Sin respuesta",
    short: "Enviada",
    dot: "bg-status-sent",
    text: "text-status-sent",
    bg: "bg-status-sent/10 border-status-sent/30",
  },
};

export function typeLabel(type: CallupType): string {
  return type === "match" ? "Partido" : "Entrenamiento";
}

export function typeEmoji(type: CallupType): string {
  return type === "match" ? "⚽" : "🏃‍♀️";
}

// Cuenta las respuestas por categoría para la barra de progreso.
export function tally(statuses: ResponseStatus[]) {
  const base = { confirmed: 0, declined: 0, read: 0, sent: 0, total: statuses.length };
  for (const s of statuses) base[s] += 1;
  const pending = base.read + base.sent; // "sin respuesta" = enviada o leída
  return { ...base, pending };
}

// ---- WhatsApp ---------------------------------------------------------------
// Arma un link wa.me con mensaje. Asume Panamá (+507) si el número no trae país.
export function whatsappLink(phone: string | null, message: string): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 8) digits = `507${digits}`; // número local de Panamá
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
