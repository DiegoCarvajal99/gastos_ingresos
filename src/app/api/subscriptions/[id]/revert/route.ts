import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { revertSubscriptionBillPayment } from "@/lib/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const updated = await revertSubscriptionBillPayment(id);

  if (!updated) {
    return NextResponse.json(
      { error: "Factura o gasto fijo no encontrado" },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, subscription: updated });
}
