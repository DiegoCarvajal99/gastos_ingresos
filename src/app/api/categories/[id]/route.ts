import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { deleteCustomCategory } from "@/lib/store";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const deleted = await deleteCustomCategory(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Categoría no encontrada" },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}
