import { NextResponse, type NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
type AllowedMedia = (typeof ALLOWED)[number];

// Esquema de salida: obligamos a Claude a devolver exactamente esta forma.
const ROSTER_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    players: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          jersey: { type: ["integer", "null"] },
          position: { type: ["string", "null"] },
        },
        required: ["name", "jersey", "position"],
      },
    },
  },
  required: ["players"],
} as const;

export async function POST(req: NextRequest) {
  // Solo un Profe logueado puede usar esto.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      {
        error:
          "La lectura por foto todavía no está configurada. Pedile a tu equipo técnico que agregue la variable ANTHROPIC_API_KEY.",
        code: "not_configured",
      },
      { status: 200 },
    );
  }

  let body: { image?: string; mediaType?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const mediaType = body.mediaType as AllowedMedia;
  const data = body.image;
  if (!data || !ALLOWED.includes(mediaType)) {
    return NextResponse.json(
      { error: "Subí una imagen JPG, PNG o WEBP." },
      { status: 400 },
    );
  }
  if (data.length > 12_000_000) {
    return NextResponse.json({ error: "La imagen es muy grande." }, { status: 413 });
  }

  const client = new Anthropic();

  try {
    const message = await client.messages.create({
      model: process.env.ROSTER_MODEL || "claude-opus-4-8",
      max_tokens: 4096,
      system:
        "Sos un asistente que digitaliza la lista de jugadoras de un equipo de fútbol femenino a partir de una foto (una planilla, lista escrita a mano, o captura). Extraé SOLO nombres de jugadoras. Para cada una devolvé su nombre completo, el número de camiseta si aparece (si no, null) y la posición si aparece (si no, null). Ignorá encabezados, títulos, totales, fechas y cualquier texto que no sea una jugadora. No inventes datos.",
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data } },
            {
              type: "text",
              text: "Extraé la lista completa de jugadoras de esta imagen.",
            },
          ],
        },
      ],
      output_config: { format: { type: "json_schema", schema: ROSTER_SCHEMA } },
    });

    const textBlock = message.content.find((b) => b.type === "text");
    const raw = textBlock && "text" in textBlock ? textBlock.text : "{}";
    const parsed = JSON.parse(raw) as {
      players?: { name: string; jersey: number | null; position: string | null }[];
    };
    const players = (parsed.players ?? []).filter((p) => p.name?.trim());

    return NextResponse.json({ players });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          "No pudimos leer la lista de la foto. Probá con una imagen más clara o agregá las jugadoras a mano.",
        detail: err instanceof Error ? err.message : undefined,
      },
      { status: 502 },
    );
  }
}
