import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { addReceivablePayment, receivablePaymentSchema } from "@/lib/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = receivablePaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Datos del abono inválidos",
      },
      { status: 400 },
    );
  }

  const payment = await addReceivablePayment(id, parsed.data);
  if (!payment) {
    return NextResponse.json(
      { error: "Cuenta por cobrar no encontrada" },
      { status: 404 },
    );
  }

  return NextResponse.json({ payment }, { status: 201 });
}
