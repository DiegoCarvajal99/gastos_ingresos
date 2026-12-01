import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { accountSchema, deleteAccount, updateAccount } from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = accountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de cuenta inválidos" },
      { status: 400 },
    );
  }

  const account = await updateAccount(id, parsed.data);
  if (!account) {
    return NextResponse.json({ error: "Cuenta no encontrada" }, { status: 404 });
  }
  return NextResponse.json({ account });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const deleted = await deleteAccount(id);
  if (!deleted) {
    return NextResponse.json({ error: "Cuenta no encontrada" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
