import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { computeInstallmentsSummary } from "@/lib/store";

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const summary = await computeInstallmentsSummary();
  return NextResponse.json(summary, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    },
  });
}
