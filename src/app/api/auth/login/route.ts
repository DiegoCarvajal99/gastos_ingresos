import { z } from "zod";
import {
  SESSION_COOKIE,
  SESSION_SECONDS,
  createToken,
  verifyCode,
} from "@/lib/auth";
import {
  blockedSeconds,
  clearFailures,
  loginRules,
  registerFailure,
} from "@/lib/rate-limit";

const bodySchema = z.object({ code: z.string().regex(/^\d{6}$/) });

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "desconocida";
}

export async function POST(request: Request) {
  const rules = loginRules(clientIp(request));

  const wait = await blockedSeconds(rules);
  if (wait > 0) {
    return Response.json(
      { error: "Demasiados intentos. Intenta de nuevo más tarde.", retryAfter: wait },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }

  let parsed;
  try {
    parsed = bodySchema.safeParse(await request.json());
  } catch {
    parsed = null;
  }

  // Un cuerpo inválido o un código errado cuentan como intento fallido.
  if (!parsed?.success || !verifyCode(parsed.data.code)) {
    await registerFailure(rules);
    return Response.json({ error: "Código incorrecto" }, { status: 401 });
  }

  await clearFailures(rules);
  const token = await createToken();

  const response = Response.json({ token, expiresIn: SESSION_SECONDS });
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secure}`,
  );
  return response;
}
