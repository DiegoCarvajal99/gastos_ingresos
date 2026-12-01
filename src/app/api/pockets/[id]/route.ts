import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { deletePocket, pocketSchema, updatePocket } from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = pocketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de bolsillo inválidos" },
      { status: 400 },
    );
  }

  const pocket = await updatePocket(id, parsed.data);
  if (!pocket) {
    return NextResponse.json({ error: "Bolsillo no encontrado" }, { status: 404 });
  }
  return NextResponse.json({ pocket });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const deleted = await deletePocket(id);
  if (!deleted) {
    return NextResponse.json({ error: "Bolsillo no encontrado" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
