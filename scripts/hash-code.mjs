// Uso: node scripts/hash-code.mjs 123456
// Imprime las dos variables que debes poner en .env.local y en Vercel.
import { randomBytes, scryptSync } from "node:crypto";

const code = process.argv[2];
if (!/^\d{6}$/.test(code ?? "")) {
  console.error("Uso: node scripts/hash-code.mjs <código de 6 dígitos>");
  process.exit(1);
}

const salt = randomBytes(16);
const hash = scryptSync(code, salt, 32);

console.log(`ACCESS_CODE_HASH=scrypt:${salt.toString("hex")}:${hash.toString("hex")}`);
console.log(`AUTH_SECRET=${randomBytes(32).toString("hex")}`);
