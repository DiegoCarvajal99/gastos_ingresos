import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import {
  createTransaction,
  listCards,
  settleCardFriendInstallments,
  updateCard,
} from "@/lib/store";

const payCardSchema = z.object({
  cuentaId: z
    .string()
    .min(1, "Selecciona la cuenta de ahorros desde donde pagas la tarjeta"),
  monto: z.number().int().positive("El monto a pagar debe ser mayor a 0"),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)"),
  nota: z.string().max(200).optional(),
  marcarCuotasAmigosPagadas: z.boolean().optional().default(true),
});

/**
 * Registra un pago o abono a una Tarjeta de Crédito desde una Cuenta de Ahorros:
 * - Resta el monto del saldo disponible de la Cuenta de Ahorros seleccionada.
 * - Reduce la deuda acumulada de la Tarjeta de Crédito (liberando cupo disponible).
 * - Opcionalmente marca como pagadas las cuotas del mes actual de las compras asociadas a amigos en esta tarjeta.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = payCardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Datos del pago de tarjeta inválidos",
      },
      { status: 400 },
    );
  }

  const cards = await listCards();
  const card = cards.find((c) => c.id === id);
  if (!card) {
    return NextResponse.json(
      { error: "Tarjeta de crédito no encontrada" },
      { status: 404 },
    );
  }

  const transaction = await createTransaction({
    tipo: "gasto",
    monto: parsed.data.monto,
    fecha: parsed.data.fecha,
    cuentaId: parsed.data.cuentaId,
    cuentaDestinoId: null,
    tarjetaId: card.id,
    bolsilloId: null,
    categoria: "pago_tarjeta",
    nota:
      parsed.data.nota?.trim() ||
      `Pago a tarjeta ${card.nombre}`,
    textoOriginal: null,
  });

  // Descontar el abono del pago mínimo pendiente del mes actual
  if (card.pagoMinimoMes && card.pagoMinimoMes > 0) {
    const nuevoPagoMinimo = Math.max(0, card.pagoMinimoMes - parsed.data.monto);
    await updateCard(card.id, {
      nombre: card.nombre,
      cupo: card.cupo,
      deudaInicial: card.deudaInicial ?? 0,
      pagoMinimoMes: nuevoPagoMinimo,
      diaCorte: card.diaCorte,
      diaPago: card.diaPago,
      costoAvance: card.costoAvance ?? null,
      ultimos4Digitos: card.ultimos4Digitos ?? null,
    });
  }

  let friendSettlements = { friendCount: 0, totalSettled: 0, amigosSaldados: [] as string[] };
  if (parsed.data.marcarCuotasAmigosPagadas !== false) {
    friendSettlements = await settleCardFriendInstallments(
      card.id,
      parsed.data.fecha,
      parsed.data.cuentaId,
      card.nombre,
    );
  }

  return NextResponse.json(
    {
      transaction,
      friendSettlements,
    },
    { status: 201 },
  );
}
