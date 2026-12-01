import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, extractToken, verifyToken } from "@/lib/auth";

// Revisión rápida de la sesión antes de cada petición. Las rutas de API
// vuelven a validar el token con requireAuth, esta es solo la primera puerta.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/api/auth/login") return NextResponse.next();

  const valid = await verifyToken(extractToken(request));

  if (pathname.startsWith("/api/")) {
    if (valid) return NextResponse.next();
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  if (pathname === "/acceso") {
    return valid
      ? NextResponse.redirect(new URL("/", request.url))
      : NextResponse.next();
  }

  if (valid) return NextResponse.next();

  const response = NextResponse.redirect(new URL("/acceso", request.url));
  // Si había una cookie vencida o inválida, se limpia.
  if (request.cookies.has(SESSION_COOKIE)) response.cookies.delete(SESSION_COOKIE);
  return response;
}

export const config = {
  // Todo menos los archivos internos de Next y los estáticos de public/.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico|json|webmanifest)$).*)"],
};
