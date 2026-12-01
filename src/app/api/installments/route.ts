import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  createInstallmentPurchase,
  enrichInstallmentPurchase,
  installmentPurchaseSchema,
  listCards,
  listInstallmentPurchases,
} from "@/lib/store";

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { searchParams } = new URL(request.url);
  const tarjetaId = searchParams.get("tarjetaId") ?? undefined;

  const [purchases, cards] = await Promise.all([
    listInstallmentPurchases(tarjetaId),
    listCards(),
  ]);

  const cardNameMap = new Map<string, string>();
  for (const c of cards) cardNameMap.set(c.id, c.nombre);

  const cardCorteMap = new Map(cards.map((c) => [c.id, c.diaCorte]));
  const cardCostoAvanceMap = new Map(
    cards.filter((c) => c.costoAvance).map((c) => [c.id, c.costoAvance!]),
  );

  const installments = purchases.map((p) =>
    enrichInstallmentPurchase(p, cardNameMap, cardCorteMap, cardCostoAvanceMap),
  );

  return NextResponse.json(
    { installments },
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
  const parsed = installmentPurchaseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Datos de compra a cuotas inválidos",
      },
      { status: 400 },
    );
  }

  const created = await createInstallmentPurchase(parsed.data);
  const cards = await listCards();
  const cardNameMap = new Map<string, string>();
  for (const c of cards) cardNameMap.set(c.id, c.nombre);

  const cardCorteMap = new Map(cards.map((c) => [c.id, c.diaCorte]));
  const cardCostoAvanceMap = new Map(
    cards.filter((c) => c.costoAvance).map((c) => [c.id, c.costoAvance!]),
  );

  return NextResponse.json(
    {
      installment: enrichInstallmentPurchase(
        created,
        cardNameMap,
        cardCorteMap,
        cardCostoAvanceMap,
      ),
    },
    { status: 201 },
  );
}
