import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/** True si hay credenciales de Firebase configuradas. */
export function firebaseConfigured(): boolean {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT);
}

/**
 * Firestore desde el servidor. Las credenciales viven en la variable de entorno
 * FIREBASE_SERVICE_ACCOUNT (el JSON de la cuenta de servicio, en una sola línea).
 */
export function getDb(): Firestore {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("Falta FIREBASE_SERVICE_ACCOUNT");

  if (getApps().length === 0) {
    const account = JSON.parse(raw);
    initializeApp({ credential: cert(account) });
  }
  return getFirestore();
}
