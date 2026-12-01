import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  createTransaction,
  listTransactions,
  transactionSchema,
} from "@/lib/store";

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { searchParams } = new URL(request.url);
  const mes = searchParams.get("mes") ?? undefined;
  const cuentaId = searchParams.get("cuentaId") ?? undefined;
  const tarjetaId = searchParams.get("tarjetaId") ?? undefined;
  const bolsilloId = searchParams.get("bolsilloId") ?? undefined;
  const tipo = searchParams.get("tipo") ?? undefined;

  const transactions = await listTransactions({
    mes,
    cuentaId,
    tarjetaId,
    bolsilloId,
    tipo,
  });

  return NextResponse.json(
    { transactions },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    },
  );
}

export async function POST(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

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

  const transaction = await createTransaction(parsed.data);
  return NextResponse.json({ transaction }, { status: 201 });
}
