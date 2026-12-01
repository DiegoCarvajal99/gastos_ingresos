import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { adjustCardStatement } from "@/lib/store";

const adjustStatementSchema = z.object({
  deudaExtracto: z.number().int().min(0, "La deuda no puede ser negativa"),
  pagoMinimoMes: z.number().int().min(0).nullable().optional(),
  fechaCorte: z.string().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = adjustStatementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 },
    );
  }

  const card = await adjustCardStatement(
    id,
    parsed.data.deudaExtracto,
    parsed.data.pagoMinimoMes,
    parsed.data.fechaCorte,
  );

  if (!card) {
    return NextResponse.json(
      { error: "Tarjeta no encontrada" },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, card });
}
