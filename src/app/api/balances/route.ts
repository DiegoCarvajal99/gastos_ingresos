import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { computeBalances } from "@/lib/store";

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { searchParams } = new URL(request.url);
  const mes = searchParams.get("mes") ?? undefined;
  const summary = await computeBalances(mes);
  return NextResponse.json(summary, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    },
  });
}
