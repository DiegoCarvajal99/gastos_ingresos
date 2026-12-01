import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { cardSchema, deleteCard, updateCard } from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = cardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de tarjeta inválidos" },
      { status: 400 },
    );
  }

  const card = await updateCard(id, parsed.data);
  if (!card) {
    return NextResponse.json({ error: "Tarjeta no encontrada" }, { status: 404 });
  }
  return NextResponse.json({ card });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const deleted = await deleteCard(id);
  if (!deleted) {
    return NextResponse.json({ error: "Tarjeta no encontrada" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
