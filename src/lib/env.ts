// Punto único donde leemos variables de entorno del servidor.
// Si falta alguna, avisamos claro (mejor fallar temprano que a medias).

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Falta la variable de entorno "${name}". Revisá tu archivo .env.local o la configuración en Vercel.`,
    );
  }
  return value;
}

// La URL pública de la app (para armar los links que reciben las jugadoras).
export function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
  );
}
