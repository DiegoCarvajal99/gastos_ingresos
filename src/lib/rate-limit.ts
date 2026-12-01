import { firebaseConfigured, getDb } from "@/lib/firebase";

type Rule = { key: string; max: number; windowMs: number };

/** Máximo 5 fallos por IP cada 15 minutos, y 30 fallos en total por hora. */
export function loginRules(ip: string): Rule[] {
  return [
    { key: `ip_${ip.replace(/[^a-zA-Z0-9:.-]/g, "_")}`, max: 5, windowMs: 15 * 60_000 },
    { key: "global", max: 30, windowMs: 60 * 60_000 },
  ];
}

type Entry = { count: number; resetAt: number };

// Respaldo en memoria: solo para desarrollo local sin Firebase.
const memory = new Map<string, Entry>();

function assertStoreAvailable() {
  if (!firebaseConfigured() && process.env.NODE_ENV === "production") {
    throw new Error("Falta FIREBASE_SERVICE_ACCOUNT para limitar intentos");
  }
}

async function readEntry(key: string): Promise<Entry | null> {
  if (!firebaseConfigured()) return memory.get(key) ?? null;
  const snap = await getDb().collection("_rateLimits").doc(key).get();
  return snap.exists ? (snap.data() as Entry) : null;
}

async function writeEntry(key: string, entry: Entry): Promise<void> {
  if (!firebaseConfigured()) {
    memory.set(key, entry);
    return;
  }
  await getDb().collection("_rateLimits").doc(key).set(entry);
}

async function deleteEntry(key: string): Promise<void> {
  if (!firebaseConfigured()) {
    memory.delete(key);
    return;
  }
  await getDb().collection("_rateLimits").doc(key).delete();
}

/** Devuelve los segundos de bloqueo restantes, o 0 si puede intentar. */
export async function blockedSeconds(rules: Rule[]): Promise<number> {
  assertStoreAvailable();
  const now = Date.now();
  let wait = 0;
  for (const rule of rules) {
    const entry = await readEntry(rule.key);
    if (entry && entry.resetAt > now && entry.count >= rule.max) {
      wait = Math.max(wait, Math.ceil((entry.resetAt - now) / 1000));
    }
  }
  return wait;
}

export async function registerFailure(rules: Rule[]): Promise<void> {
  const now = Date.now();
  for (const rule of rules) {
    const entry = await readEntry(rule.key);
    if (!entry || entry.resetAt <= now) {
      await writeEntry(rule.key, { count: 1, resetAt: now + rule.windowMs });
    } else {
      await writeEntry(rule.key, { count: entry.count + 1, resetAt: entry.resetAt });
    }
  }
}

/** Un acierto borra solo el contador de la IP, no el global. */
export async function clearFailures(rules: Rule[]): Promise<void> {
  const [ipRule] = rules;
  if (ipRule) await deleteEntry(ipRule.key);
}
