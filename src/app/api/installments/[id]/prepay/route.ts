import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { addInstallmentCapitalPayment } from "@/lib/store";

const prepaySchema = z.object({
  cuentaId: z
    .string()
    .min(1, "Selecciona la cuenta bancaria desde donde realizas el abono"),
  monto: z.number().int().positive("El abono a capital debe ser mayor a 0"),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)"),
  nota: z.string().max(200).nullable().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = prepaySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de abono inválidos" },
      { status: 400 },
    );
  }

  try {
    const result = await addInstallmentCapitalPayment(id, {
      cuentaId: parsed.data.cuentaId,
      monto: parsed.data.monto,
      fecha: parsed.data.fecha,
      nota: parsed.data.nota ?? null,
    });

    if (!result) {
      return NextResponse.json(
        { error: "Compra a cuotas no encontrada" },
        { status: 404 },
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch (err: unknown) {
    const msg =
      err instanceof Error
        ? err.message
        : "No se pudo registrar el abono a capital";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
