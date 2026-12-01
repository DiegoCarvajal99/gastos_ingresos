import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  createCustomCategory,
  customCategorySchema,
  listCustomCategories,
} from "@/lib/store";

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const categories = await listCustomCategories();
  return NextResponse.json(
    { categories },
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
  const parsed = customCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Datos de categoría inválidos",
      },
      { status: 400 },
    );
  }

  const category = await createCustomCategory(parsed.data);
  return NextResponse.json({ category }, { status: 201 });
}
