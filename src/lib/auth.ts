import { scryptSync, timingSafeEqual } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "gastos_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 30; // 30 días

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET debe tener al menos 32 caracteres");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Compara el código con el hash guardado en ACCESS_CODE_HASH.
 * Formato del hash: scrypt:<salt hex>:<hash hex> (ver scripts/hash-code.mjs).
 * Se usa ":" y no "$" porque los archivos .env expanden los "$" como variables.
 */
export function verifyCode(code: string): boolean {
  const stored = process.env.ACCESS_CODE_HASH;
  if (!stored) throw new Error("Falta ACCESS_CODE_HASH");

  const [scheme, saltHex, hashHex] = stored.split(":");
  if (scheme !== "scrypt" || !saltHex || !hashHex) {
    throw new Error("ACCESS_CODE_HASH tiene un formato inválido");
  }

  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(code, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

export async function createToken(): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("owner")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(getSecret());
}

export async function verifyToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}

/** Lee el token de la cookie de sesión o del encabezado Authorization: Bearer. */
export function extractToken(request: Request): string | undefined {
  const header = request.headers.get("authorization");
  if (header?.toLowerCase().startsWith("bearer ")) {
    return header.slice(7).trim();
  }
  const cookies = request.headers.get("cookie") ?? "";
  for (const part of cookies.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return rest.join("=");
  }
  return undefined;
}

/** Para las rutas de API: devuelve una respuesta 401 si no hay sesión válida. */
export async function requireAuth(request: Request): Promise<Response | null> {
  if (await verifyToken(extractToken(request))) return null;
  return Response.json({ error: "No autorizado" }, { status: 401 });
}
