import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  computeReceivablesSummary,
  createReceivable,
  receivableSchema,
} from "@/lib/store";

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const summary = await computeReceivablesSummary();
  return NextResponse.json(summary, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    },
  });
}

export async function POST(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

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

  const receivable = await createReceivable(parsed.data);
  return NextResponse.json({ receivable }, { status: 201 });
}
