import { NextResponse, type NextRequest } from "next/server";
import { runReminderSweep } from "@/lib/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Vercel Cron llama esta ruta según la programación de vercel.json.
// Si configurás CRON_SECRET, Vercel manda "Authorization: Bearer <secret>".
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
  }

  try {
    const result = await runReminderSweep();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "error" },
      { status: 500 },
    );
  }
}
