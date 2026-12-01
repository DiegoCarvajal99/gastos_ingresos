import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  deleteSubscription,
  subscriptionSchema,
  updateSubscription,
} from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = subscriptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Datos de suscripción inválidos",
      },
      { status: 400 },
    );
  }

  const updated = await updateSubscription(id, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: "Suscripción no encontrada" },
      { status: 404 },
    );
  }

  return NextResponse.json({ subscription: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { id } = await context.params;
  const deleted = await deleteSubscription(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Suscripción no encontrada" },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}
