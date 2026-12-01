import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { accountSchema, createAccount, listAccounts } from "@/lib/store";

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const accounts = await listAccounts();
  return NextResponse.json({ accounts });
}

export async function POST(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const body = await request.json().catch(() => null);
  const parsed = accountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de cuenta inválidos" },
      { status: 400 },
    );
  }

  const account = await createAccount(parsed.data);
  return NextResponse.json({ account }, { status: 201 });
}
