import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { createPocket, listPockets, pocketSchema } from "@/lib/store";

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const pockets = await listPockets();
  return NextResponse.json({ pockets });
}

export async function POST(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const body = await request.json().catch(() => null);
  const parsed = pocketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de bolsillo inválidos" },
      { status: 400 },
    );
  }

  const pocket = await createPocket(parsed.data);
  return NextResponse.json({ pocket }, { status: 201 });
}
