import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  deleteReceivable,
  receivableSchema,
  updateReceivable,
} from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = receivableSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Datos de cuenta por cobrar inválidos",
      },
      { status: 400 },
    );
  }

  const updated = await updateReceivable(id, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: "Cuenta por cobrar no encontrada" },
      { status: 404 },
    );
  }

  return NextResponse.json({ receivable: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const deleted = await deleteReceivable(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Cuenta por cobrar no encontrada" },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}
