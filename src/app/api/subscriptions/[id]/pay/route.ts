import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { paySubscriptionBill } from "@/lib/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) || {};

  if (typeof body.monto === "number" && body.monto <= 0) {
    return NextResponse.json(
      { error: "El valor a pagar debe ser mayor a cero" },
      { status: 400 },
    );
  }

  const sourceTarget =
    typeof body.sourceTarget === "string" && body.sourceTarget
      ? body.sourceTarget
      : typeof body.tarjetaId === "string" && body.tarjetaId
        ? `card:${body.tarjetaId}`
        : typeof body.cuentaId === "string" && body.cuentaId
          ? `acc:${body.cuentaId}`
          : "";

  try {
    const result = await paySubscriptionBill(id, {
      monto: typeof body.monto === "number" ? body.monto : undefined,
      fecha: typeof body.fecha === "string" ? body.fecha : undefined,
      sourceTarget,
      mes: typeof body.mes === "string" ? body.mes : undefined,
      nota: typeof body.nota === "string" ? body.nota : undefined,
    });

    if (!result) {
      return NextResponse.json(
        { error: "Factura o gasto fijo no encontrado" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      subscription: result.subscription,
      transaction: result.transaction,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Error al procesar el pago de la factura";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
