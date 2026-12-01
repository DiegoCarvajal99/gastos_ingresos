import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { computeBalances, createTransaction } from "@/lib/store";

const adjustSchema = z.object({
  saldoReal: z.number().int().min(0, "El saldo real no puede ser negativo"),
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  nota: z.string().max(200).optional(),
});

/**
 * Ajusta el saldo de una cuenta bancaria sin modificar el saldo inicial fijo:
 * calcula la diferencia entre el saldo real que tienes en el banco y el saldo
 * calculado actual, y registra un movimiento de ajuste (ingreso o gasto).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = adjustSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Datos de ajuste de saldo inválidos",
      },
      { status: 400 },
    );
  }

  const summary = await computeBalances();
  const account = summary.accounts.find((a) => a.id === id);
  if (!account) {
    return NextResponse.json({ error: "Cuenta no encontrada" }, { status: 404 });
  }

  const diff = parsed.data.saldoReal - account.saldoActual;
  if (diff === 0) {
    return NextResponse.json({
      adjusted: false,
      message: "El saldo ya coincide exactamente",
    });
  }

  const today =
    parsed.data.fecha ?? new Date().toISOString().slice(0, 10);

  const transaction = await createTransaction({
    tipo: diff > 0 ? "ingreso" : "gasto",
    monto: Math.abs(diff),
    fecha: today,
    cuentaId: account.id,
    cuentaDestinoId: null,
    tarjetaId: null,
    bolsilloId: null,
    categoria: "ajuste_saldo",
    nota:
      parsed.data.nota?.trim() ||
      `Ajuste de saldo (${account.nombre}: de $${account.saldoActual} a $${parsed.data.saldoReal})`,
    textoOriginal: null,
  });

  return NextResponse.json(
    {
      adjusted: true,
      diferencia: diff,
      transaction,
    },
    { status: 201 },
  );
}
