import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  deleteTransaction,
  transactionSchema,
  updateTransaction,
} from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = transactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Datos del movimiento inválidos",
      },
      { status: 400 },
    );
  }

  const updated = await updateTransaction(id, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: "Movimiento no encontrado" },
      { status: 404 },
    );
  }

  return NextResponse.json({ transaction: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const deleted = await deleteTransaction(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Movimiento no encontrado" },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}
