import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { cardSchema, createCard, listCards } from "@/lib/store";

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const cards = await listCards();
  return NextResponse.json({ cards });
}

export async function POST(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const body = await request.json().catch(() => null);
  const parsed = cardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de tarjeta inválidos" },
      { status: 400 },
    );
  }

  const card = await createCard(parsed.data);
  return NextResponse.json({ card }, { status: 201 });
}
