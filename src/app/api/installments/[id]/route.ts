import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  deleteInstallmentPurchase,
  enrichInstallmentPurchase,
  installmentPurchaseSchema,
  listCards,
  updateInstallmentPurchase,
} from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = installmentPurchaseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Datos de compra a cuotas inválidos",
      },
      { status: 400 },
    );
  }

  const updated = await updateInstallmentPurchase(id, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: "Compra a cuotas no encontrada" },
      { status: 404 },
    );
  }

  const cards = await listCards();
  const cardNameMap = new Map<string, string>();
  for (const c of cards) cardNameMap.set(c.id, c.nombre);

  const cardCorteMap = new Map(cards.map((c) => [c.id, c.diaCorte]));
  const cardCostoAvanceMap = new Map(
    cards.filter((c) => c.costoAvance).map((c) => [c.id, c.costoAvance!]),
  );

  return NextResponse.json({
    installment: enrichInstallmentPurchase(
      updated,
      cardNameMap,
      cardCorteMap,
      cardCostoAvanceMap,
    ),
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const deleted = await deleteInstallmentPurchase(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Compra a cuotas no encontrada" },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}
