import { requireAuth } from "@/lib/auth";

// Ruta de prueba protegida: sirve para comprobar el token desde Postman.
export async function GET(request: Request) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  return Response.json({ ok: true, now: new Date().toISOString() });
}
