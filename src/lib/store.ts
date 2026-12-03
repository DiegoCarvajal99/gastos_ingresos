import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { firebaseConfigured, getDb } from "@/lib/firebase";
import {
  buildBankSchedule,
  firstCorteAfter,
  type BankScheduleRow,
} from "@/lib/interest";

// ==========================================
// ESQUEMAS Y TIPOS SEGÚN EL PLAN DEL PDF
// ==========================================

// Constantes tributarias Colombia 2026 (Resolución DIAN 000238)
export const UVT_2026 = 52374;
export const TOPE_BAJO_MONTO_UVT = 65;
export const TOPE_BAJO_MONTO_4X1000_2026 = TOPE_BAJO_MONTO_UVT * UVT_2026; // $3.404.310

export const accountSchema = z.object({
  nombre: z.string().min(1, "El nombre es obligatorio").max(80),
  tipo: z.enum(["banco", "billetera", "efectivo"]),
  saldoInicial: z.number().int().min(0, "El saldo inicial no puede ser negativo"),
  fechaInicial: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)"),
  esBajoMonto: z.boolean().optional().default(false),
  tope4x1000Mensual: z.number().int().positive().nullable().optional(),
  salidasPreviasMes4x1000: z.number().int().min(0).optional().default(0),
  mesSalidasPrevias4x1000: z.string().nullable().optional(),
});

export type AccountInput = z.infer<typeof accountSchema>;
export interface Account extends AccountInput {
  id: string;
  createdAt: string;
}

export const cardSchema = z.object({
  nombre: z.string().min(1, "El nombre de la tarjeta es obligatorio").max(80),
  cupo: z.number().int().positive("El cupo debe ser mayor a 0"),
  deudaInicial: z
    .number()
    .int()
    .min(0, "La deuda actual no puede ser negativa")
    .default(0),
  pagoMinimoMes: z
    .number()
    .int()
    .min(0, "El pago mínimo no puede ser negativo")
    .nullable()
    .optional(),
  diaCorte: z.number().int().min(1).max(31),
  diaPago: z.number().int().min(1).max(31),
  costoAvance: z
    .number()
    .int()
    .min(0, "El costo por avance no puede ser negativo")
    .nullable()
    .optional(),
  ultimos4Digitos: z.string().max(4).nullable().optional(),
  cupoRetenido: z.number().int().min(0).nullable().optional(),
  cuentaAsociadaId: z.string().nullable().optional(),
});

export type CardInput = z.infer<typeof cardSchema>;
export interface Card extends CardInput {
  id: string;
  createdAt: string;
}

export const pocketSchema = z.object({
  nombre: z.string().min(1, "El nombre del bolsillo es obligatorio").max(80),
  cuentaId: z.string().min(1, "El bolsillo debe estar asociado sí o sí a una cuenta bancaria"),
  tipo: z.enum(["ahorro", "negocio"]),
  meta: z.number().int().positive().nullable().optional(),
  saldoInicial: z.number().int().min(0, "El saldo inicial no puede ser negativo"),
});

export type PocketInput = z.infer<typeof pocketSchema>;
export interface Pocket extends PocketInput {
  id: string;
  createdAt: string;
}

export const customCategorySchema = z.object({
  nombre: z.string().min(1, "El nombre de la categoría es obligatorio").max(60),
  grupo: z
    .enum([
      "Mercado",
      "Restaurante",
      "Transporte",
      "Hogar y Compras",
      "Simona / Mascota",
      "Servicios",
      "Vivienda",
      "Ingreso",
      "Negocio",
      "Avance",
      "Otro",
    ])
    .default("Mercado"),
  descripcion: z.string().max(120).optional(),
});

export type CustomCategoryInput = z.infer<typeof customCategorySchema>;
export interface CustomCategory extends CustomCategoryInput {
  id: string;
  slug: string;
  createdAt: string;
}

export const transactionSchema = z
  .object({
    tipo: z.enum(["ingreso", "gasto", "transferencia", "retiro"]),
    monto: z.number().int().positive("El monto debe ser un entero positivo en pesos"),
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)"),
    cuentaId: z.string().nullable().optional(),
    cuentaDestinoId: z.string().nullable().optional(),
    tarjetaId: z.string().nullable().optional(),
    bolsilloId: z.string().nullable().optional(),
    categoria: z.string().min(1, "La categoría es obligatoria"),
    nota: z.string().max(300).nullable().optional(),
    textoOriginal: z.string().max(1000).nullable().optional(),
    yaIncluidoEnDeudaInicial: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.tipo === "ingreso" && !data.cuentaId && !data.bolsilloId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Un ingreso requiere una cuenta o bolsillo de destino",
        path: ["cuentaId"],
      });
    }
    if (data.tipo === "gasto" && !data.cuentaId && !data.tarjetaId && !data.bolsilloId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Un gasto requiere una cuenta, tarjeta o bolsillo de origen",
        path: ["cuentaId"],
      });
    }
    if (data.tipo === "transferencia") {
      const isAccountToAccount = Boolean(data.cuentaId && data.cuentaDestinoId);
      const isAccountToPocket = Boolean(data.cuentaId && data.bolsilloId && !data.cuentaDestinoId);
      const isPocketToAccount = Boolean(!data.cuentaId && data.bolsilloId && data.cuentaDestinoId);

      if (!isAccountToAccount && !isAccountToPocket && !isPocketToAccount) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Una transferencia requiere cuenta de origen y destino (otra cuenta o un bolsillo)",
          path: ["cuentaDestinoId"],
        });
      } else if (isAccountToAccount && data.cuentaId === data.cuentaDestinoId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La cuenta de origen y destino no pueden ser la misma",
          path: ["cuentaDestinoId"],
        });
      }
    }
    if (data.tipo === "retiro" && !data.cuentaId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Un retiro requiere la cuenta de donde sale el dinero",
        path: ["cuentaId"],
      });
    }
  });

export type TransactionInput = z.infer<typeof transactionSchema>;
export interface Transaction extends TransactionInput {
  id: string;
  createdAt: string;
}

// ==========================================
// FASE 3: COMPRAS A CUOTAS Y SUSCRIPCIONES
// ==========================================

export const installmentPurchaseSchema = z
  .object({
    descripcion: z.string().min(1, "La descripción es obligatoria").max(120),
    tarjetaId: z.string().min(1, "Selecciona la tarjeta de la compra"),
    montoTotal: z
      .number()
      .int()
      .positive("El monto total debe ser mayor a 0"),
    cuotas: z.number().int().min(1, "Mínimo 1 cuota").max(120),
    cuotasPagadas: z.number().int().min(0, "No puede ser negativo").default(0),
    tasaEfectivaAnual: z
      .number()
      .min(0, "La tasa EA no puede ser negativa")
      .max(200),
    fechaCompra: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)"),
    esAvance: z.boolean().optional().default(false),
    costoAvance: z.number().int().min(0).nullable().optional(),
    cuotaManual: z.number().int().positive().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.cuotasPagadas > data.cuotas) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Las cuotas pagadas no pueden superar el total de cuotas",
        path: ["cuotasPagadas"],
      });
    }
  });

export interface InstallmentCapitalPayment {
  id: string;
  fecha: string;
  monto: number;
  cuentaId: string;
  cuentaNombre?: string | null;
  cuotaDespuesDe: number;
  transactionId?: string | null;
  nota?: string | null;
  createdAt: string;
}

export type InstallmentPurchaseInput = z.infer<
  typeof installmentPurchaseSchema
>;
export interface InstallmentPurchase extends InstallmentPurchaseInput {
  id: string;
  abonosCapital?: InstallmentCapitalPayment[];
  createdAt: string;
}

export const subscriptionSchema = z.object({
  nombre: z.string().min(1, "El nombre es obligatorio").max(80),
  valor: z.number().int().min(0, "El valor no puede ser negativo").default(0),
  esVariable: z.boolean().optional().default(false),
  periodicidad: z.enum(["mensual", "anual"]).default("mensual"),
  diaCobro: z.number().int().min(1).max(31),
  tarjetaId: z.string().nullable().optional(),
  cuentaId: z.string().nullable().optional(),
  bolsilloId: z.string().nullable().optional(),
  categoria: z.string().optional().default("servicios"),
  tipoGasto: z
    .enum([
      "arriendo",
      "servicios",
      "telefonia",
      "internet",
      "suscripcion",
      "educacion",
      "salud",
      "transporte",
      "otro",
    ])
    .optional()
    .default("servicios"),
  descripcion: z.string().optional().default(""),
  activa: z.boolean().default(true),
  ultimoMesPagado: z.string().nullable().optional(),
  ultimoPagoFecha: z.string().nullable().optional(),
  ultimoPagoMonto: z.number().nullable().optional(),
  ultimoPagoTxId: z.string().nullable().optional(),
});

export type SubscriptionInput = z.infer<typeof subscriptionSchema>;
export interface Subscription extends SubscriptionInput {
  id: string;
  createdAt: string;
}

/**
 * Cálculo de cuotas e intereses según el PDF (pág. 3 y 4):
 * - Tasa mensual a partir de la efectiva anual (EA en porcentaje, ej. 28 para 28%):
 *   i = (1 + EA)^{1/12} - 1
 * - Cuota fija con interés (amortización francesa):
 *   C = (P * i) / (1 - (1 + i)^{-n})
 * - Si EA = 0 o n = 1 (sin interés):
 *   C = P / n
 */
export function calculateFrenchInstallment(
  montoTotal: number,
  cuotas: number,
  tasaEfectivaAnualPct: number,
): { tasaMensualPct: number; cuotaCalculada: number } {
  if (cuotas <= 0 || montoTotal <= 0) {
    return { tasaMensualPct: 0, cuotaCalculada: 0 };
  }
  if (tasaEfectivaAnualPct <= 0) {
    return {
      tasaMensualPct: 0,
      cuotaCalculada: Math.round(montoTotal / cuotas),
    };
  }
  const eaDecimal = tasaEfectivaAnualPct / 100;
  const i = Math.pow(1 + eaDecimal, 1 / 12) - 1;
  const cuota = (montoTotal * i) / (1 - Math.pow(1 + i, -cuotas));
  return {
    tasaMensualPct: Number((i * 100).toFixed(2)),
    cuotaCalculada: Math.round(cuota),
  };
}

export interface ComputedInstallmentPurchase extends InstallmentPurchase {
  tarjetaNombre: string;
  tasaMensualPct: number;
  cuotaCalculada: number;
  cuotaMensualEfectiva: number;
  cuotasRestantes: number;
  saldoCapitalEstimado: number;
  activa: boolean;
  cuotaActualNumero: number;
  capitalCuotaActual: number;
  interesCuotaActual: number;
  diasCuotaActual: number;
  fechaCorteCuotaActual: string | null;
  comisionAvanceCuotaActual: number;
  totalInteresesEstimado: number;
  totalAbonadoCapital: number;
  plan: BankScheduleRow[];
}

export interface ComputedSubscription extends Subscription {
  medioPagoNombre: string;
  costoMensualEquivalente: number;
  estaPagadaEsteMes?: boolean;
  estadoFactura?: "pagada" | "pendiente" | "vencida";
  diasParaVencer?: number;
  mostrarEnInicio?: boolean;
  mesObjetivoInicio?: string | null;
  diasParaVencerInicio?: number | null;
  estadoInicio?: "vencida" | "vence_hoy" | "proxima" | "confirmar_cobro" | null;
}

export interface CardMonthlyPaymentSummary {
  tarjetaId: string;
  tarjetaNombre: string;
  diaCorte: number;
  diaPago: number;
  cupo: number;
  deudaInicial: number;
  pagoMinimoMes: number | null;
  totalCuotasMes: number;
  totalSuscripcionesMes: number;
  totalCalculadoMes: number;
  totalPagarMes: number;
  comprasActivasCount: number;
  suscripcionesActivasCount: number;
  compras: ComputedInstallmentPurchase[];
  suscripciones: ComputedSubscription[];
}

export interface InstallmentsMonthlySummary {
  totalGeneralTarjetasMes: number;
  totalSuscripcionesCuentasMes: number;
  tarjetas: CardMonthlyPaymentSummary[];
}

// ==========================================
// FASE 4: CUENTAS POR COBRAR (receivables y payments)
// ==========================================

export const receivableSchema = z.object({
  amigo: z.string().min(1, "El nombre de tu amigo es obligatorio").max(80),
  concepto: z.string().min(1, "El concepto o producto es obligatorio").max(120),
  compraAsociadaId: z.string().nullable().optional(),
  montoCobrar: z
    .number()
    .int()
    .positive("El monto a cobrar debe ser mayor a 0"),
  cuotasAcordadas: z.number().int().min(1, "Mínimo 1 cuota").max(120),
  tasaEfectivaAnual: z
    .number()
    .min(0, "La tasa no puede ser negativa")
    .max(200)
    .default(0),
  fechaPrestamo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)"),
  nota: z.string().max(300).nullable().optional(),
});

export type ReceivableInput = z.infer<typeof receivableSchema>;

export const receivablePaymentSchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)"),
  monto: z.number().int().positive("El abono debe ser mayor a 0"),
  cuentaId: z
    .string()
    .min(1, "Selecciona la cuenta bancaria donde entró el abono"),
  tipoAbono: z.enum(["cuota", "abono_capital"]).optional().default("cuota"),
  nota: z.string().max(200).nullable().optional(),
});

export type ReceivablePaymentInput = z.infer<typeof receivablePaymentSchema>;

export interface ReceivablePayment extends Omit<ReceivablePaymentInput, "tipoAbono"> {
  id: string;
  receivableId: string;
  tipoAbono?: "cuota" | "abono_capital";
  cuentaNombre?: string;
  transactionId?: string | null;
  cardPaymentTxId?: string | null;
  createdAt: string;
}

export interface Receivable extends ReceivableInput {
  id: string;
  payments: ReceivablePayment[];
  createdAt: string;
}

export interface ComputedReceivable extends Receivable {
  compraAsociadaDescripcion: string | null;
  tarjetaId?: string | null;
  tarjetaNombre?: string | null;
  diaCorte?: number;
  primeraFechaCorte?: string | null;
  fechaCorteCicloActivo?: string | null;
  listoParaCobrarEnInicio?: boolean;
  tasaMensualPct: number;
  cuotaSugeridaAmigo: number;
  capitalPrestado: number;
  saldoCapitalPendiente: number;
  cuotasPagadas: number;
  cuotasPendientes: number;
  cuotaActualNumero: number;
  capitalCuotaActual: number;
  interesCuotaActual: number;
  diasCuotaActual: number;
  totalACobrarConInteres: number;
  totalAbonado: number;
  saldoPendiente: number;
  porcentajePagado: number;
  saldada: boolean;
}

export interface FriendReceivableSummary {
  amigo: string;
  totalPrestadoCapital: number;
  totalPrestadoConInteres: number;
  totalAbonado: number;
  saldoPendiente: number;
  saldoCapitalPendiente: number;
  cuotaMensualEstimada: number;
  comprasActivasCount: number;
}

export interface ReceivablesSummary {
  totalGeneralPorCobrar: number;
  totalGeneralAbonado: number;
  amigos: FriendReceivableSummary[];
  items: ComputedReceivable[];
}

// ==========================================
// ALMACENAMIENTO LOCAL (.data/local-db.json)
// ==========================================

interface LocalDatabase {
  accounts: Account[];
  cards: Card[];
  pockets: Pocket[];
  transactions: Transaction[];
  installmentPurchases: InstallmentPurchase[];
  subscriptions: Subscription[];
  receivables: Receivable[];
  customCategories?: CustomCategory[];
}

const LOCAL_DB_DIR = path.join(process.cwd(), ".data");
const LOCAL_DB_FILE = path.join(LOCAL_DB_DIR, "local-db.json");

const DEFAULT_SEED_DATA: LocalDatabase = {
  accounts: [],
  cards: [],
  pockets: [],
  transactions: [],
  installmentPurchases: [],
  subscriptions: [],
  receivables: [],
  customCategories: [],
};

async function readLocalDb(): Promise<LocalDatabase> {
  try {
    const raw = await fs.readFile(LOCAL_DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      accounts: parsed.accounts ?? DEFAULT_SEED_DATA.accounts,
      cards: parsed.cards ?? DEFAULT_SEED_DATA.cards,
      pockets: parsed.pockets ?? DEFAULT_SEED_DATA.pockets,
      transactions: parsed.transactions ?? DEFAULT_SEED_DATA.transactions,
      installmentPurchases:
        parsed.installmentPurchases ?? DEFAULT_SEED_DATA.installmentPurchases,
      subscriptions: parsed.subscriptions ?? DEFAULT_SEED_DATA.subscriptions,
      receivables: parsed.receivables ?? DEFAULT_SEED_DATA.receivables,
      customCategories:
        parsed.customCategories ?? DEFAULT_SEED_DATA.customCategories,
    };
  } catch {
    await fs.mkdir(LOCAL_DB_DIR, { recursive: true });
    await fs.writeFile(
      LOCAL_DB_FILE,
      JSON.stringify(DEFAULT_SEED_DATA, null, 2),
      "utf8",
    );
    return structuredClone(DEFAULT_SEED_DATA);
  }
}

// Cola en memoria para serializar escrituras concurrentes sobre local-db.json
let dbWriteChain: Promise<void> = Promise.resolve();

async function writeLocalDb(data: LocalDatabase): Promise<void> {
  const nextWrite = dbWriteChain.then(async () => {
    await fs.mkdir(LOCAL_DB_DIR, { recursive: true });
    await fs.writeFile(LOCAL_DB_FILE, JSON.stringify(data, null, 2), "utf8");
  });
  dbWriteChain = nextWrite.catch(() => {});
  return nextWrite;
}

// ==========================================
// OPERACIONES DE COLECCIÓN (FIRESTORE / LOCAL)
// ==========================================

export async function listAccounts(): Promise<Account[]> {
  if (firebaseConfigured()) {
    const snap = await getDb().collection("accounts").orderBy("createdAt", "asc").get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Account, "id">) }));
  }
  const db = await readLocalDb();
  return db.accounts;
}

export async function createAccount(input: AccountInput): Promise<Account> {
  const item: Account = {
    id: `acc-${randomUUID().slice(0, 8)}`,
    ...input,
    createdAt: new Date().toISOString(),
  };
  if (firebaseConfigured()) {
    const { id, ...rest } = item;
    await getDb().collection("accounts").doc(id).set(rest);
    return item;
  }
  const db = await readLocalDb();
  db.accounts.push(item);
  await writeLocalDb(db);
  return item;
}

export async function updateAccount(
  id: string,
  input: AccountInput,
): Promise<Account | null> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("accounts").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;
    const existing = snap.data() as Omit<Account, "id">;
    const updated: Omit<Account, "id"> = { ...existing, ...input };
    await docRef.set(updated);
    return { id, ...updated };
  }
  const db = await readLocalDb();
  const idx = db.accounts.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  db.accounts[idx] = { ...db.accounts[idx], ...input };
  await writeLocalDb(db);
  return db.accounts[idx];
}

export async function deleteAccount(id: string): Promise<boolean> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("accounts").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return false;
    await docRef.delete();
    return true;
  }
  const db = await readLocalDb();
  const len = db.accounts.length;
  db.accounts = db.accounts.filter((a) => a.id !== id);
  if (db.accounts.length === len) return false;
  await writeLocalDb(db);
  return true;
}

export async function listCards(): Promise<Card[]> {
  if (firebaseConfigured()) {
    const snap = await getDb().collection("cards").orderBy("createdAt", "asc").get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Card, "id">) }));
  }
  const db = await readLocalDb();
  return db.cards;
}

export async function createCard(input: CardInput): Promise<Card> {
  const item: Card = {
    id: `card-${randomUUID().slice(0, 8)}`,
    ...input,
    createdAt: new Date().toISOString(),
  };
  if (firebaseConfigured()) {
    const { id, ...rest } = item;
    await getDb().collection("cards").doc(id).set(rest);
    return item;
  }
  const db = await readLocalDb();
  db.cards.push(item);
  await writeLocalDb(db);
  return item;
}

export async function updateCard(
  id: string,
  input: CardInput,
): Promise<Card | null> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("cards").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;
    const existing = snap.data() as Omit<Card, "id">;
    const updated: Omit<Card, "id"> = { ...existing, ...input };
    await docRef.set(updated);
    return { id, ...updated };
  }
  const db = await readLocalDb();
  const idx = db.cards.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  db.cards[idx] = { ...db.cards[idx], ...input };
  await writeLocalDb(db);
  return db.cards[idx];
}

export async function deleteCard(id: string): Promise<boolean> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("cards").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return false;
    await docRef.delete();
    return true;
  }
  const db = await readLocalDb();
  const len = db.cards.length;
  db.cards = db.cards.filter((c) => c.id !== id);
  if (db.cards.length === len) return false;
  await writeLocalDb(db);
  return true;
}

export async function adjustCardStatement(
  cardId: string,
  deudaExtracto: number,
  pagoMinimoMes?: number | null,
  fechaCorte?: string,
): Promise<Card | null> {
  const allCards = await listCards();
  const card = allCards.find((c) => c.id === cardId);
  if (!card) return null;

  // 1. Actualizar deuda inicial y pago mínimo de la tarjeta
  const updatedCard = await updateCard(cardId, {
    nombre: card.nombre,
    cupo: card.cupo,
    deudaInicial: deudaExtracto,
    pagoMinimoMes:
      pagoMinimoMes !== undefined ? pagoMinimoMes : card.pagoMinimoMes,
    diaCorte: card.diaCorte,
    diaPago: card.diaPago,
    costoAvance: card.costoAvance,
    ultimos4Digitos: card.ultimos4Digitos,
    cupoRetenido: 0,
  });

  // 2. Marcar todas las compras previas con esta tarjeta como ya incluidas en este extracto
  const cutoff = fechaCorte || new Date().toISOString().slice(0, 10);
  const allTx = await listTransactions();
  const cardTxs = allTx.filter(
    (tx) =>
      tx.tarjetaId === cardId &&
      tx.tipo === "gasto" &&
      tx.categoria !== "pago_tarjeta" &&
      tx.fecha <= cutoff &&
      !tx.yaIncluidoEnDeudaInicial,
  );

  for (const tx of cardTxs) {
    await updateTransaction(tx.id, {
      tipo: tx.tipo,
      monto: tx.monto,
      fecha: tx.fecha,
      cuentaId: tx.cuentaId,
      cuentaDestinoId: tx.cuentaDestinoId,
      tarjetaId: tx.tarjetaId,
      bolsilloId: tx.bolsilloId,
      categoria: tx.categoria,
      nota: tx.nota,
      textoOriginal: tx.textoOriginal,
      yaIncluidoEnDeudaInicial: true,
    });
  }

  return updatedCard;
}

export async function listPockets(): Promise<Pocket[]> {
  if (firebaseConfigured()) {
    const snap = await getDb().collection("pockets").orderBy("createdAt", "asc").get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Pocket, "id">) }));
  }
  const db = await readLocalDb();
  return db.pockets;
}

export async function createPocket(input: PocketInput): Promise<Pocket> {
  const item: Pocket = {
    id: `pock-${randomUUID().slice(0, 8)}`,
    ...input,
    meta: input.meta ?? null,
    createdAt: new Date().toISOString(),
  };
  if (firebaseConfigured()) {
    const { id, ...rest } = item;
    await getDb().collection("pockets").doc(id).set(rest);
    return item;
  }
  const db = await readLocalDb();
  db.pockets.push(item);
  await writeLocalDb(db);
  return item;
}

export async function updatePocket(
  id: string,
  input: PocketInput,
): Promise<Pocket | null> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("pockets").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;
    const existing = snap.data() as Omit<Pocket, "id">;
    const updated: Omit<Pocket, "id"> = {
      ...existing,
      ...input,
      meta: input.meta ?? null,
    };
    await docRef.set(updated);
    return { id, ...updated };
  }
  const db = await readLocalDb();
  const idx = db.pockets.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  db.pockets[idx] = {
    ...db.pockets[idx],
    ...input,
    meta: input.meta ?? null,
  };
  await writeLocalDb(db);
  return db.pockets[idx];
}

export async function deletePocket(id: string): Promise<boolean> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("pockets").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return false;
    await docRef.delete();
    return true;
  }
  const db = await readLocalDb();
  const len = db.pockets.length;
  db.pockets = db.pockets.filter((p) => p.id !== id);
  if (db.pockets.length === len) return false;
  await writeLocalDb(db);
  return true;
}

// ==========================================
// CATEGORÍAS PERSONALIZADAS (categories)
// ==========================================

export async function listCustomCategories(): Promise<CustomCategory[]> {
  if (firebaseConfigured()) {
    const snap = await getDb()
      .collection("categories")
      .orderBy("createdAt", "asc")
      .get();
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CustomCategory, "id">),
    }));
  }
  const db = await readLocalDb();
  return db.customCategories ?? [];
}

export async function createCustomCategory(
  input: CustomCategoryInput,
): Promise<CustomCategory> {
  const slug =
    input.nombre
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || `cat_${randomUUID().slice(0, 6)}`;

  const item: CustomCategory = {
    id: `cat-${randomUUID().slice(0, 8)}`,
    slug,
    nombre: input.nombre.trim(),
    grupo: input.grupo,
    descripcion: input.descripcion?.trim() || `${input.grupo} · Categoría personalizada`,
    createdAt: new Date().toISOString(),
  };

  if (firebaseConfigured()) {
    const { id, ...rest } = item;
    await getDb().collection("categories").doc(id).set(rest);
    return item;
  }

  const db = await readLocalDb();
  db.customCategories = [...(db.customCategories ?? []), item];
  await writeLocalDb(db);
  return item;
}

export async function deleteCustomCategory(id: string): Promise<boolean> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("categories").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return false;
    await docRef.delete();
    return true;
  }

  const db = await readLocalDb();
  const list = db.customCategories ?? [];
  const next = list.filter((c) => c.id !== id);
  if (next.length === list.length) return false;
  db.customCategories = next;
  await writeLocalDb(db);
  return true;
}

export interface TransactionFilter {
  mes?: string; // YYYY-MM
  cuentaId?: string;
  tarjetaId?: string;
  bolsilloId?: string;
  tipo?: string;
}

export async function listTransactions(
  filter?: TransactionFilter,
): Promise<Transaction[]> {
  let items: Transaction[];
  if (firebaseConfigured()) {
    const snap = await getDb()
      .collection("transactions")
      .orderBy("fecha", "desc")
      .get();
    items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Transaction, "id">),
    }));
  } else {
    const db = await readLocalDb();
    items = [...db.transactions].sort((a, b) =>
      b.fecha.localeCompare(a.fecha) || b.createdAt.localeCompare(a.createdAt),
    );
  }

  if (!filter) return items;

  return items.filter((tx) => {
    if (filter.mes && !tx.fecha.startsWith(filter.mes)) return false;
    if (
      filter.cuentaId &&
      tx.cuentaId !== filter.cuentaId &&
      tx.cuentaDestinoId !== filter.cuentaId
    ) {
      return false;
    }
    if (filter.tarjetaId && tx.tarjetaId !== filter.tarjetaId) return false;
    if (filter.bolsilloId && tx.bolsilloId !== filter.bolsilloId) return false;
    if (filter.tipo && tx.tipo !== filter.tipo) return false;
    return true;
  });
}

export async function createTransaction(
  input: TransactionInput,
): Promise<Transaction> {
  const item: Transaction = {
    id: `tx-${randomUUID().slice(0, 8)}`,
    tipo: input.tipo,
    monto: input.monto,
    fecha: input.fecha,
    cuentaId: input.cuentaId ?? null,
    cuentaDestinoId: input.cuentaDestinoId ?? null,
    tarjetaId: input.tarjetaId ?? null,
    bolsilloId: input.bolsilloId ?? null,
    categoria: input.categoria,
    nota: input.nota ?? null,
    textoOriginal: input.textoOriginal ?? null,
    yaIncluidoEnDeudaInicial: input.yaIncluidoEnDeudaInicial ?? false,
    createdAt: new Date().toISOString(),
  };

  if (firebaseConfigured()) {
    const { id, ...rest } = item;
    await getDb().collection("transactions").doc(id).set(rest);
    return item;
  }

  const db = await readLocalDb();
  db.transactions.unshift(item);
  await writeLocalDb(db);
  return item;
}

export async function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<Transaction | null> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("transactions").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;
    const existing = snap.data() as Omit<Transaction, "id">;
    const updated: Omit<Transaction, "id"> = {
      ...existing,
      tipo: input.tipo,
      monto: input.monto,
      fecha: input.fecha,
      cuentaId: input.cuentaId ?? null,
      cuentaDestinoId: input.cuentaDestinoId ?? null,
      tarjetaId: input.tarjetaId ?? null,
      bolsilloId: input.bolsilloId ?? null,
      categoria: input.categoria,
      nota: input.nota ?? null,
      textoOriginal: input.textoOriginal ?? null,
      yaIncluidoEnDeudaInicial:
        input.yaIncluidoEnDeudaInicial ??
        (existing as { yaIncluidoEnDeudaInicial?: boolean }).yaIncluidoEnDeudaInicial ??
        false,
    };
    await docRef.set(updated);
    return { id, ...updated };
  }

  const db = await readLocalDb();
  const idx = db.transactions.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  const updated: Transaction = {
    ...db.transactions[idx],
    tipo: input.tipo,
    monto: input.monto,
    fecha: input.fecha,
    cuentaId: input.cuentaId ?? null,
    cuentaDestinoId: input.cuentaDestinoId ?? null,
    tarjetaId: input.tarjetaId ?? null,
    bolsilloId: input.bolsilloId ?? null,
    categoria: input.categoria,
    nota: input.nota ?? null,
    textoOriginal: input.textoOriginal ?? null,
    yaIncluidoEnDeudaInicial:
      input.yaIncluidoEnDeudaInicial ??
      db.transactions[idx].yaIncluidoEnDeudaInicial ??
      false,
  };
  db.transactions[idx] = updated;
  await writeLocalDb(db);
  return updated;
}

export async function deleteTransaction(
  id: string,
  options?: { skipSubscriptionRevert?: boolean },
): Promise<boolean> {
  let deletedTx: Transaction | null = null;

  if (firebaseConfigured()) {
    const docRef = getDb().collection("transactions").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return false;
    deletedTx = { id: snap.id, ...(snap.data() as Omit<Transaction, "id">) };
    await docRef.delete();
  } else {
    const db = await readLocalDb();
    const existing = db.transactions.find((t) => t.id === id);
    if (!existing) return false;
    deletedTx = existing;
    db.transactions = db.transactions.filter((t) => t.id !== id);
    await writeLocalDb(db);
  }

  if (!deletedTx) return true;

  // 1. Si era un abono/pago a tarjeta de crédito:
  //    - Si correspondía a un abono extraordinario a capital de una compra a cuotas, revertirlo en esa compra (sin tocar pagoMinimoMes).
  //    - Si era un abono normal al extracto, restaurar el pago mínimo pendiente.
  if (deletedTx.categoria === "pago_tarjeta" && deletedTx.tarjetaId) {
    let wasCapitalPrepayment = false;
    try {
      const purchases = await listInstallmentPurchases(deletedTx.tarjetaId);
      for (const p of purchases) {
        const abonos = p.abonosCapital ?? [];
        const match = abonos.find((a) => a.transactionId === id);
        if (match) {
          wasCapitalPrepayment = true;
          const remainingAbonos = abonos.filter((a) => a.transactionId !== id);
          const restoredCuotasPagadas =
            p.cuotasPagadas >= p.cuotas && match.cuotaDespuesDe < p.cuotas
              ? match.cuotaDespuesDe
              : p.cuotasPagadas;
          if (firebaseConfigured()) {
            await getDb()
              .collection("installmentPurchases")
              .doc(p.id)
              .update({
                abonosCapital: remainingAbonos,
                cuotasPagadas: restoredCuotasPagadas,
              });
          } else {
            const db = await readLocalDb();
            const pIdx = db.installmentPurchases.findIndex((i) => i.id === p.id);
            if (pIdx !== -1) {
              db.installmentPurchases[pIdx] = {
                ...db.installmentPurchases[pIdx],
                abonosCapital: remainingAbonos,
                cuotasPagadas: restoredCuotasPagadas,
              };
              await writeLocalDb(db);
            }
          }
          break;
        }
      }
    } catch {
      // No bloquear la eliminación del movimiento
    }

    if (!wasCapitalPrepayment) {
      try {
        const cards = await listCards();
        const card = cards.find((c) => c.id === deletedTx!.tarjetaId);
        if (card && card.pagoMinimoMes !== null && card.pagoMinimoMes !== undefined) {
          await updateCard(card.id, {
            nombre: card.nombre,
            cupo: card.cupo,
            deudaInicial: card.deudaInicial ?? 0,
            pagoMinimoMes: card.pagoMinimoMes + deletedTx.monto,
            diaCorte: card.diaCorte,
            diaPago: card.diaPago,
            costoAvance: card.costoAvance ?? null,
            ultimos4Digitos: card.ultimos4Digitos ?? null,
          });
        }
      } catch {
        // No bloquear la eliminación del movimiento
      }
    }

    // Si este pago_tarjeta estaba vinculado a un abono de un amigo (cuota o capital), eliminarlo también en Cuentas por Cobrar
    try {
      if (firebaseConfigured()) {
        const recSnap = await getDb().collection("receivables").get();
        for (const recDoc of recSnap.docs) {
          const recData = recDoc.data() as Omit<Receivable, "id" | "payments">;
          const paySnap = await recDoc.ref
            .collection("payments")
            .where("transactionId", "==", id)
            .get();
          for (const payDoc of paySnap.docs) {
            const payData = payDoc.data() as Omit<ReceivablePayment, "id">;
            await payDoc.ref.delete();
            if (
              !wasCapitalPrepayment &&
              payData.tipoAbono !== "abono_capital" &&
              recData.compraAsociadaId
            ) {
              const instSnap = await getDb()
                .collection("installmentPurchases")
                .doc(recData.compraAsociadaId)
                .get();
              if (instSnap.exists) {
                const instData = instSnap.data() as Omit<InstallmentPurchase, "id">;
                if (instData.cuotasPagadas > 0) {
                  await instSnap.ref.update({
                    cuotasPagadas: Math.max(0, instData.cuotasPagadas - 1),
                  });
                }
              }
            }
          }
        }
      } else {
        const db = await readLocalDb();
        let changed = false;
        for (const rec of db.receivables) {
          const before = (rec.payments ?? []).length;
          rec.payments = (rec.payments ?? []).filter(
            (p) => p.transactionId !== id && p.cardPaymentTxId !== id,
          );
          if (rec.payments.length !== before) changed = true;
        }
        if (changed) await writeLocalDb(db);
      }
    } catch {
      // No bloquear la eliminación del movimiento
    }
  }

  // 2. Si estaba vinculada como pago de una factura/suscripción, devolverla a pendiente
  if (!options?.skipSubscriptionRevert) {
    try {
      const subs = await listSubscriptions();
      const linkedSub = subs.find((s) => s.ultimoPagoTxId === id);
      if (linkedSub) {
        await updateSubscription(linkedSub.id, {
          ...linkedSub,
          ultimoMesPagado: null,
          ultimoPagoFecha: null,
          ultimoPagoMonto: null,
          ultimoPagoTxId: null,
        });
      }
    } catch {
      // No bloquear la eliminación del movimiento
    }
  }

  // 3. Si era un abono de un amigo (cobro_amigo), eliminar también ese abono en Cuentas por Cobrar
  //    y revertir el pago automático a tarjeta / cuota asociada si existía.
  if (deletedTx.categoria === "cobro_amigo") {
    try {
      if (firebaseConfigured()) {
        const recSnap = await getDb().collection("receivables").get();
        for (const recDoc of recSnap.docs) {
          const recData = recDoc.data() as Omit<Receivable, "id" | "payments">;
          const paySnap = await recDoc.ref
            .collection("payments")
            .where("transactionId", "==", id)
            .get();
          for (const payDoc of paySnap.docs) {
            const payData = payDoc.data() as Omit<ReceivablePayment, "id">;
            await payDoc.ref.delete();
            if (payData.cardPaymentTxId) {
              await deleteTransaction(payData.cardPaymentTxId);
            }
            if (
              payData.tipoAbono !== "abono_capital" &&
              recData.compraAsociadaId
            ) {
              const instSnap = await getDb()
                .collection("installmentPurchases")
                .doc(recData.compraAsociadaId)
                .get();
              if (instSnap.exists) {
                const instData = instSnap.data() as Omit<InstallmentPurchase, "id">;
                if (instData.cuotasPagadas > 0) {
                  await instSnap.ref.update({
                    cuotasPagadas: Math.max(0, instData.cuotasPagadas - 1),
                  });
                }
              }
            }
          }
        }
      } else {
        const db = await readLocalDb();
        let changed = false;
        const cardTxIdsToDelete: string[] = [];
        for (const rec of db.receivables) {
          const matched = (rec.payments ?? []).filter(
            (p) => p.transactionId === id,
          );
          if (matched.length > 0) {
            changed = true;
            for (const m of matched) {
              if (m.cardPaymentTxId) cardTxIdsToDelete.push(m.cardPaymentTxId);
            }
            rec.payments = (rec.payments ?? []).filter(
              (p) => p.transactionId !== id,
            );
          }
        }
        if (changed) await writeLocalDb(db);
        for (const cTxId of cardTxIdsToDelete) {
          await deleteTransaction(cTxId);
        }
      }
    } catch {
      // No bloquear la eliminación del movimiento
    }
  }

  // 4. Si era una compra a cuotas nueva en tarjeta (no incluida en deuda inicial),
  // limpiar la compra a cuotas huérfana si coincide exactamente
  if (
    deletedTx.tipo === "gasto" &&
    deletedTx.tarjetaId &&
    deletedTx.categoria !== "pago_tarjeta" &&
    !deletedTx.yaIncluidoEnDeudaInicial
  ) {
    try {
      const insts = await listInstallmentPurchases(deletedTx.tarjetaId);
      const exactMatch = insts.find(
        (i) =>
          i.montoTotal === deletedTx!.monto &&
          i.fechaCompra === deletedTx!.fecha &&
          i.descripcion.trim() === (deletedTx!.nota ?? "").trim(),
      );
      if (exactMatch) {
        await deleteInstallmentPurchase(exactMatch.id);
      }
    } catch {
      // No bloquear la eliminación del movimiento
    }
  }

  return true;
}

// ==========================================
// CRUD DE COMPRAS A CUOTAS (installmentPurchases)
// ==========================================

export async function listInstallmentPurchases(
  tarjetaId?: string,
): Promise<InstallmentPurchase[]> {
  let items: InstallmentPurchase[];
  if (firebaseConfigured()) {
    const snap = await getDb()
      .collection("installmentPurchases")
      .orderBy("fechaCompra", "desc")
      .get();
    items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<InstallmentPurchase, "id">),
    }));
  } else {
    const db = await readLocalDb();
    items = [...db.installmentPurchases].sort(
      (a, b) =>
        b.fechaCompra.localeCompare(a.fechaCompra) ||
        b.createdAt.localeCompare(a.createdAt),
    );
  }
  if (tarjetaId) {
    return items.filter((item) => item.tarjetaId === tarjetaId);
  }
  return items;
}

export async function createInstallmentPurchase(
  input: InstallmentPurchaseInput,
): Promise<InstallmentPurchase> {
  const item: InstallmentPurchase = {
    id: `inst-${randomUUID().slice(0, 8)}`,
    ...input,
    cuotaManual: input.cuotaManual ?? null,
    createdAt: new Date().toISOString(),
  };
  if (firebaseConfigured()) {
    const { id, ...rest } = item;
    await getDb().collection("installmentPurchases").doc(id).set(rest);
    return item;
  }
  const db = await readLocalDb();
  db.installmentPurchases.unshift(item);
  await writeLocalDb(db);
  return item;
}

export async function updateInstallmentPurchase(
  id: string,
  input: InstallmentPurchaseInput,
): Promise<InstallmentPurchase | null> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("installmentPurchases").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;
    const existing = snap.data() as Omit<InstallmentPurchase, "id">;
    const updated: Omit<InstallmentPurchase, "id"> = {
      ...existing,
      ...input,
      cuotaManual: input.cuotaManual ?? null,
    };
    await docRef.set(updated);
    return { id, ...updated };
  }
  const db = await readLocalDb();
  const idx = db.installmentPurchases.findIndex((i) => i.id === id);
  if (idx === -1) return null;
  db.installmentPurchases[idx] = {
    ...db.installmentPurchases[idx],
    ...input,
    cuotaManual: input.cuotaManual ?? null,
  };
  await writeLocalDb(db);
  return db.installmentPurchases[idx];
}

export async function deleteInstallmentPurchase(id: string): Promise<boolean> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("installmentPurchases").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return false;
    await docRef.delete();
    return true;
  }
  const db = await readLocalDb();
  const len = db.installmentPurchases.length;
  db.installmentPurchases = db.installmentPurchases.filter((i) => i.id !== id);
  if (db.installmentPurchases.length === len) return false;
  await writeLocalDb(db);
  return true;
}

/**
 * Registra un abono extraordinario a capital sobre una compra a cuotas específica:
 * - Reduce el saldo de capital manteniendo los mismos meses restantes (reducción de cuota).
 * - Descuenta el monto del saldo de la cuenta bancaria elegida (y cuenta para 4x1000 si es bajo monto).
 * - Reduce la deuda total de la tarjeta de crédito y suma ese monto al cupo disponible.
 * - NO altera pagoMinimoMes porque es un abono adicional a capital después de pagar la cuota.
 */
export async function addInstallmentCapitalPayment(
  purchaseId: string,
  input: {
    cuentaId: string;
    monto: number;
    fecha: string;
    nota?: string | null;
  },
): Promise<{
  purchase: InstallmentPurchase;
  payment: InstallmentCapitalPayment;
  transaction: Transaction;
} | null> {
  const [purchases, cards, balances] = await Promise.all([
    listInstallmentPurchases(),
    listCards(),
    computeBalances(),
  ]);

  const purchase = purchases.find((p) => p.id === purchaseId);
  if (!purchase) return null;

  const cardNameMap = new Map(cards.map((c) => [c.id, c.nombre]));
  const cardCorteMap = new Map(cards.map((c) => [c.id, c.diaCorte]));
  const cardCostoAvanceMap = new Map<string, number>();
  for (const c of cards) {
    if (c.costoAvance) cardCostoAvanceMap.set(c.id, c.costoAvance);
  }

  const enriched = enrichInstallmentPurchase(
    purchase,
    cardNameMap,
    cardCorteMap,
    cardCostoAvanceMap,
  );

  if (!enriched.activa || enriched.saldoCapitalEstimado <= 0) {
    throw new Error("Esta compra ya no tiene saldo de capital pendiente.");
  }

  if (input.monto <= 0) {
    throw new Error("El valor del abono a capital debe ser mayor a 0.");
  }

  if (input.monto > enriched.saldoCapitalEstimado) {
    throw new Error(
      `El abono ($ ${input.monto.toLocaleString("es-CO")}) supera el saldo de capital pendiente ($ ${enriched.saldoCapitalEstimado.toLocaleString("es-CO")}).`,
    );
  }

  const originAcc = balances.accounts.find((a) => a.id === input.cuentaId);
  if (!originAcc) {
    throw new Error("La cuenta bancaria seleccionada no existe.");
  }
  if (originAcc.saldoActual < input.monto) {
    throw new Error(
      `Saldo insuficiente en ${originAcc.nombre} (disponible: $ ${originAcc.saldoActual.toLocaleString("es-CO")}).`,
    );
  }

  const txNota = `Abono a capital: ${purchase.descripcion}${
    input.nota?.trim() ? ` — ${input.nota.trim()}` : ""
  }`;

  // 1. Crear movimiento pago_tarjeta: descuenta de la cuenta bancaria y libera cupo en la tarjeta
  const transaction = await createTransaction({
    tipo: "gasto",
    monto: input.monto,
    fecha: input.fecha,
    cuentaId: input.cuentaId,
    cuentaDestinoId: null,
    tarjetaId: purchase.tarjetaId,
    bolsilloId: null,
    categoria: "pago_tarjeta",
    nota: txNota,
    textoOriginal: null,
  });

  // 2. Registrar el abono extraordinario en la compra (reducción de cuota manteniendo los mismos meses)
  const payment: InstallmentCapitalPayment = {
    id: `cap-${randomUUID().slice(0, 8)}`,
    fecha: input.fecha,
    monto: input.monto,
    cuentaId: input.cuentaId,
    cuentaNombre: originAcc.nombre,
    cuotaDespuesDe: purchase.cuotasPagadas,
    transactionId: transaction.id,
    nota: input.nota?.trim() || null,
    createdAt: new Date().toISOString(),
  };

  const nextAbonos = [...(purchase.abonosCapital ?? []), payment];
  const liquidaTotal = input.monto >= enriched.saldoCapitalEstimado;
  const nextCuotasPagadas = liquidaTotal ? purchase.cuotas : purchase.cuotasPagadas;

  const updatedPurchase: InstallmentPurchase = {
    ...purchase,
    abonosCapital: nextAbonos,
    cuotasPagadas: nextCuotasPagadas,
    cuotaManual: null,
  };

  if (firebaseConfigured()) {
    const { id: _id, ...rest } = updatedPurchase;
    void _id;
    await getDb().collection("installmentPurchases").doc(purchaseId).set(rest);
  } else {
    const db = await readLocalDb();
    const idx = db.installmentPurchases.findIndex((i) => i.id === purchaseId);
    if (idx !== -1) {
      db.installmentPurchases[idx] = updatedPurchase;
      await writeLocalDb(db);
    }
  }

  return { purchase: updatedPurchase, payment, transaction };
}

// ==========================================
// CRUD DE SUSCRIPCIONES (subscriptions)
// ==========================================

export async function listSubscriptions(): Promise<Subscription[]> {
  if (firebaseConfigured()) {
    const snap = await getDb()
      .collection("subscriptions")
      .orderBy("diaCobro", "asc")
      .get();
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Subscription, "id">),
    }));
  }
  const db = await readLocalDb();
  return [...db.subscriptions].sort((a, b) => a.diaCobro - b.diaCobro);
}

export async function createSubscription(
  input: SubscriptionInput,
): Promise<Subscription> {
  const item: Subscription = {
    id: `sub-${randomUUID().slice(0, 8)}`,
    ...input,
    tarjetaId: input.tarjetaId ?? null,
    cuentaId: input.cuentaId ?? null,
    bolsilloId: input.bolsilloId ?? null,
    categoria: input.categoria ?? "servicios",
    tipoGasto: input.tipoGasto ?? "servicios",
    descripcion: input.descripcion ?? "",
    ultimoMesPagado: input.ultimoMesPagado ?? null,
    ultimoPagoFecha: input.ultimoPagoFecha ?? null,
    ultimoPagoMonto: input.ultimoPagoMonto ?? null,
    ultimoPagoTxId: input.ultimoPagoTxId ?? null,
    createdAt: new Date().toISOString(),
  };
  if (firebaseConfigured()) {
    const { id, ...rest } = item;
    await getDb().collection("subscriptions").doc(id).set(rest);
    return item;
  }
  const db = await readLocalDb();
  db.subscriptions.push(item);
  await writeLocalDb(db);
  return item;
}

export async function updateSubscription(
  id: string,
  input: SubscriptionInput,
): Promise<Subscription | null> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("subscriptions").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;
    const existing = snap.data() as Omit<Subscription, "id">;
    const updated: Omit<Subscription, "id"> = {
      ...existing,
      ...input,
      tarjetaId: input.tarjetaId ?? null,
      cuentaId: input.cuentaId ?? null,
      bolsilloId: input.bolsilloId ?? null,
      categoria: input.categoria ?? existing.categoria ?? "servicios",
      tipoGasto: input.tipoGasto ?? existing.tipoGasto ?? "servicios",
      descripcion: input.descripcion ?? existing.descripcion ?? "",
      ultimoMesPagado:
        input.ultimoMesPagado !== undefined
          ? input.ultimoMesPagado
          : existing.ultimoMesPagado ?? null,
      ultimoPagoFecha:
        input.ultimoPagoFecha !== undefined
          ? input.ultimoPagoFecha
          : existing.ultimoPagoFecha ?? null,
      ultimoPagoMonto:
        input.ultimoPagoMonto !== undefined
          ? input.ultimoPagoMonto
          : existing.ultimoPagoMonto ?? null,
      ultimoPagoTxId:
        input.ultimoPagoTxId !== undefined
          ? input.ultimoPagoTxId
          : existing.ultimoPagoTxId ?? null,
    };
    await docRef.set(updated);
    return { id, ...updated };
  }
  const db = await readLocalDb();
  const idx = db.subscriptions.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  db.subscriptions[idx] = {
    ...db.subscriptions[idx],
    ...input,
    tarjetaId: input.tarjetaId ?? null,
    cuentaId: input.cuentaId ?? null,
    bolsilloId: input.bolsilloId ?? null,
    categoria: input.categoria ?? db.subscriptions[idx].categoria ?? "servicios",
    tipoGasto: input.tipoGasto ?? db.subscriptions[idx].tipoGasto ?? "servicios",
    descripcion: input.descripcion ?? db.subscriptions[idx].descripcion ?? "",
    ultimoMesPagado:
      input.ultimoMesPagado !== undefined
        ? input.ultimoMesPagado
        : db.subscriptions[idx].ultimoMesPagado ?? null,
    ultimoPagoFecha:
      input.ultimoPagoFecha !== undefined
        ? input.ultimoPagoFecha
        : db.subscriptions[idx].ultimoPagoFecha ?? null,
    ultimoPagoMonto:
      input.ultimoPagoMonto !== undefined
        ? input.ultimoPagoMonto
        : db.subscriptions[idx].ultimoPagoMonto ?? null,
    ultimoPagoTxId:
      input.ultimoPagoTxId !== undefined
        ? input.ultimoPagoTxId
        : db.subscriptions[idx].ultimoPagoTxId ?? null,
  };
  await writeLocalDb(db);
  return db.subscriptions[idx];
}

export async function paySubscriptionBill(
  id: string,
  options: {
    monto?: number;
    fecha?: string;
    sourceTarget: string;
    mes?: string;
    nota?: string;
  },
): Promise<{ subscription: Subscription; transaction: Transaction } | null> {
  const subs = await listSubscriptions();
  const sub = subs.find((s) => s.id === id);
  if (!sub) return null;

  const fecha = options.fecha || new Date().toISOString().slice(0, 10);
  const mes = options.mes || fecha.slice(0, 7);
  const monto = options.monto && options.monto > 0 ? options.monto : sub.valor;
  if (!monto || monto <= 0) {
    throw new Error("Debes especificar un valor a pagar mayor a 0.");
  }

  let cuentaId: string | null = null;
  let tarjetaId: string | null = null;
  let bolsilloId: string | null = null;

  if (options.sourceTarget.startsWith("card:")) {
    tarjetaId = options.sourceTarget.replace("card:", "");
  } else if (options.sourceTarget.startsWith("acc:")) {
    cuentaId = options.sourceTarget.replace("acc:", "");
  } else if (options.sourceTarget.startsWith("pocket:")) {
    bolsilloId = options.sourceTarget.replace("pocket:", "");
    const pockets = await listPockets();
    const pocket = pockets.find((p) => p.id === bolsilloId);
    if (pocket) cuentaId = pocket.cuentaId;
  } else {
    if (sub.tarjetaId) tarjetaId = sub.tarjetaId;
    else if (sub.cuentaId) cuentaId = sub.cuentaId;
    else if (sub.bolsilloId) bolsilloId = sub.bolsilloId;
  }

  const txNota = options.nota || `Pago factura: ${sub.nombre} (${mes})`;
  const tx = await createTransaction({
    tipo: "gasto",
    monto,
    fecha,
    cuentaId,
    tarjetaId,
    bolsilloId,
    categoria: sub.categoria || "servicios",
    nota: txNota,
  });

  const updatedSub = await updateSubscription(id, {
    ...sub,
    ultimoMesPagado: mes,
    ultimoPagoFecha: fecha,
    ultimoPagoMonto: monto,
    ultimoPagoTxId: tx.id,
  });

  return { subscription: updatedSub ?? sub, transaction: tx };
}

export async function revertSubscriptionBillPayment(
  id: string,
): Promise<Subscription | null> {
  const subs = await listSubscriptions();
  const sub = subs.find((s) => s.id === id);
  if (!sub) return null;

  if (sub.ultimoPagoTxId) {
    try {
      await deleteTransaction(sub.ultimoPagoTxId, {
        skipSubscriptionRevert: true,
      });
    } catch {
      // Ignorar si ya fue eliminada manualmente
    }
  }

  const updatedSub = await updateSubscription(id, {
    ...sub,
    ultimoMesPagado: null,
    ultimoPagoFecha: null,
    ultimoPagoMonto: null,
    ultimoPagoTxId: null,
  });

  return updatedSub;
}

/**
 * Procesa automáticamente los cobros de suscripciones asociadas a una tarjeta de crédito.
 * Si hoy es >= al día de cobro (diaCobro) del mes actual y la suscripción aún no ha sido cobrada este mes,
 * se genera automáticamente el movimiento de gasto en la tarjeta de crédito y se marca como pagada para este mes.
 */
export async function processAutoCardSubscriptions(): Promise<number> {
  const subs = await listSubscriptions();
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentDay = now.getDate();

  let processedCount = 0;

  for (const s of subs) {
    if (
      s.activa &&
      s.tarjetaId &&
      s.valor > 0 &&
      !s.esVariable &&
      s.ultimoMesPagado !== currentMonth &&
      currentDay >= s.diaCobro
    ) {
      const dayStr = String(s.diaCobro).padStart(2, "0");
      const txFecha = `${currentMonth}-${dayStr}`;

      try {
        const tx = await createTransaction({
          tipo: "gasto",
          monto: s.valor,
          fecha: txFecha,
          tarjetaId: s.tarjetaId,
          cuentaId: null,
          bolsilloId: null,
          categoria: s.categoria || "suscripciones",
          nota: `Cobro automático suscripción: ${s.nombre} (${currentMonth})`,
        });

        await updateSubscription(s.id, {
          ...s,
          ultimoMesPagado: currentMonth,
          ultimoPagoFecha: txFecha,
          ultimoPagoMonto: s.valor,
          ultimoPagoTxId: tx.id,
        });

        processedCount++;
      } catch (err) {
        console.error(
          `Error al procesar cobro automático para suscripción ${s.id}:`,
          err,
        );
      }
    }
  }

  return processedCount;
}

export async function deleteSubscription(id: string): Promise<boolean> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("subscriptions").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return false;
    await docRef.delete();
    return true;
  }
  const db = await readLocalDb();
  const len = db.subscriptions.length;
  db.subscriptions = db.subscriptions.filter((s) => s.id !== id);
  if (db.subscriptions.length === len) return false;
  await writeLocalDb(db);
  return true;
}

export function enrichInstallmentPurchase(
  purchase: InstallmentPurchase,
  cardNameMap: Map<string, string>,
  cardCorteMap?: Map<string, number>,
  cardCostoAvanceMap?: Map<string, number>,
): ComputedInstallmentPurchase {
  // Si la compra es avance o tiene costoAvance, se aplica al primer corte
  const comisionAvance =
    purchase.esAvance || (purchase.costoAvance !== undefined && purchase.costoAvance !== null)
      ? (purchase.costoAvance ?? cardCostoAvanceMap?.get(purchase.tarjetaId) ?? 0)
      : 0;

  // Cálculo bancario: capital fijo + interés por días sobre el saldo + comisión avance + abonos a capital (reducción de cuota).
  const abonosCapital = purchase.abonosCapital ?? [];
  const { tasaMensualPct, plan, totalIntereses } = buildBankSchedule(
    purchase.montoTotal,
    purchase.cuotas,
    purchase.tasaEfectivaAnual,
    purchase.fechaCompra,
    cardCorteMap?.get(purchase.tarjetaId) ?? null,
    comisionAvance,
    abonosCapital,
  );
  const cuotasRestantes = Math.max(0, purchase.cuotas - purchase.cuotasPagadas);
  const baseSaldoDespuesDePagadas =
    purchase.cuotasPagadas <= 0
      ? purchase.montoTotal
      : (plan[purchase.cuotasPagadas - 1]?.saldo ?? 0);
  // Abonos extraordinarios aplicados justo después de la última cuota pagada (reducen el saldo de inmediato)
  const abonosAplicadosAhora = abonosCapital
    .filter((a) => a.cuotaDespuesDe === purchase.cuotasPagadas)
    .reduce((sum, a) => sum + a.monto, 0);
  const saldoCapitalEstimado = Math.max(
    0,
    baseSaldoDespuesDePagadas - abonosAplicadosAhora,
  );
  const totalAbonadoCapital = abonosCapital.reduce((sum, a) => sum + a.monto, 0);

  const activa = cuotasRestantes > 0 && saldoCapitalEstimado > 0;
  const actual =
    plan[Math.min(purchase.cuotasPagadas, Math.max(0, plan.length - 1))] ?? null;
  const cuotaCalculada = activa && actual ? actual.cuota : 0;
  const cuotaMensualEfectiva = activa ? (purchase.cuotaManual ?? cuotaCalculada) : 0;

  return {
    ...purchase,
    tarjetaNombre: cardNameMap.get(purchase.tarjetaId) ?? "Tarjeta",
    tasaMensualPct,
    cuotaCalculada,
    cuotaMensualEfectiva,
    cuotasRestantes: activa ? cuotasRestantes : 0,
    saldoCapitalEstimado,
    activa,
    cuotaActualNumero: activa ? (actual?.numero ?? 0) : purchase.cuotas,
    capitalCuotaActual: activa ? (actual?.capital ?? 0) : 0,
    interesCuotaActual: activa ? (actual?.interes ?? 0) : 0,
    comisionAvanceCuotaActual: activa ? (actual?.comisionAvance ?? 0) : 0,
    diasCuotaActual: actual?.dias ?? 0,
    fechaCorteCuotaActual: actual?.fechaCorte ?? null,
    totalInteresesEstimado: totalIntereses,
    totalAbonadoCapital,
    plan,
  };
}

export function buildCardCorteMap(cards: Card[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const c of cards) map.set(c.id, c.diaCorte);
  return map;
}

export async function computeInstallmentsSummary(): Promise<InstallmentsMonthlySummary> {
  const [cards, accounts, rawPurchases, rawSubscriptions] = await Promise.all([
    listCards(),
    listAccounts(),
    listInstallmentPurchases(),
    listSubscriptions(),
  ]);

  const cardNameMap = new Map<string, string>();
  for (const c of cards) cardNameMap.set(c.id, c.nombre);

  const accountNameMap = new Map<string, string>();
  for (const a of accounts) accountNameMap.set(a.id, a.nombre);

  const cardCorteMap = new Map<string, number>();
  const cardCostoAvanceMap = new Map<string, number>();
  for (const c of cards) {
    cardCorteMap.set(c.id, c.diaCorte);
    if (c.costoAvance) cardCostoAvanceMap.set(c.id, c.costoAvance);
  }

  const enrichedPurchases = rawPurchases.map((p) =>
    enrichInstallmentPurchase(p, cardNameMap, cardCorteMap, cardCostoAvanceMap),
  );

  const enrichedSubscriptions: ComputedSubscription[] = rawSubscriptions.map(
    (s) => ({
      ...s,
      medioPagoNombre: s.tarjetaId
        ? (cardNameMap.get(s.tarjetaId) ?? "Tarjeta")
        : s.cuentaId
          ? (accountNameMap.get(s.cuentaId) ?? "Cuenta")
          : "Sin asignar",
      costoMensualEquivalente:
        s.periodicidad === "mensual" ? s.valor : Math.round(s.valor / 12),
    }),
  );

  const tarjetas: CardMonthlyPaymentSummary[] = cards.map((card) => {
    const comprasTarjeta = enrichedPurchases.filter(
      (p) => p.tarjetaId === card.id,
    );
    const comprasActivas = comprasTarjeta.filter((p) => p.activa);
    const suscripcionesTarjeta = enrichedSubscriptions.filter(
      (s) => s.tarjetaId === card.id,
    );
    const suscripcionesActivas = suscripcionesTarjeta.filter((s) => s.activa);

    const totalCuotasMes = comprasActivas.reduce(
      (sum, p) => sum + p.cuotaMensualEfectiva,
      0,
    );
    const totalSuscripcionesMes = suscripcionesActivas.reduce(
      (sum, s) => sum + s.costoMensualEquivalente,
      0,
    );
    const totalCalculadoMes = totalCuotasMes + totalSuscripcionesMes;
    const pagoMinimoMes = card.pagoMinimoMes ?? null;
    // Si tienes pago mínimo definido en el extracto (incluyendo 0 si ya quedó al día), lo respeta;
    // si es null (no definido), usa el total calculado por cuotas + suscripciones.
    const totalPagarMes =
      pagoMinimoMes !== null && pagoMinimoMes !== undefined
        ? Math.max(0, pagoMinimoMes)
        : totalCalculadoMes;

    return {
      tarjetaId: card.id,
      tarjetaNombre: card.nombre,
      diaCorte: card.diaCorte,
      diaPago: card.diaPago,
      cupo: card.cupo,
      deudaInicial: card.deudaInicial ?? 0,
      pagoMinimoMes,
      totalCuotasMes,
      totalSuscripcionesMes,
      totalCalculadoMes,
      totalPagarMes,
      comprasActivasCount: comprasActivas.length,
      suscripcionesActivasCount: suscripcionesActivas.length,
      compras: comprasTarjeta,
      suscripciones: suscripcionesTarjeta,
    };
  });

  const totalGeneralTarjetasMes = tarjetas.reduce(
    (sum, t) => sum + t.totalPagarMes,
    0,
  );

  const totalSuscripcionesCuentasMes = enrichedSubscriptions
    .filter((s) => s.activa && Boolean(s.cuentaId) && !s.tarjetaId)
    .reduce((sum, s) => sum + s.costoMensualEquivalente, 0);

  return {
    totalGeneralTarjetasMes,
    totalSuscripcionesCuentasMes,
    tarjetas,
  };
}

// ==========================================
// CRUD DE CUENTAS POR COBRAR (receivables y payments)
// ==========================================

export async function listRawReceivables(): Promise<Receivable[]> {
  if (firebaseConfigured()) {
    const snap = await getDb()
      .collection("receivables")
      .orderBy("createdAt", "desc")
      .get();
    const results: Receivable[] = [];
    for (const doc of snap.docs) {
      const data = doc.data() as Omit<Receivable, "id" | "payments">;
      const paymentsSnap = await doc.ref
        .collection("payments")
        .orderBy("fecha", "desc")
        .get();
      const payments: ReceivablePayment[] = paymentsSnap.docs.map((p) => ({
        id: p.id,
        ...(p.data() as Omit<ReceivablePayment, "id">),
      }));
      results.push({ id: doc.id, ...data, payments });
    }
    return results;
  }

  const db = await readLocalDb();
  return [...db.receivables].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export async function createReceivable(
  input: ReceivableInput,
): Promise<Receivable> {
  const item: Receivable = {
    id: `rec-${randomUUID().slice(0, 8)}`,
    amigo: input.amigo.trim(),
    concepto: input.concepto.trim(),
    compraAsociadaId: input.compraAsociadaId ?? null,
    montoCobrar: input.montoCobrar,
    cuotasAcordadas: input.cuotasAcordadas,
    tasaEfectivaAnual: input.tasaEfectivaAnual ?? 0,
    fechaPrestamo: input.fechaPrestamo,
    nota: input.nota ?? null,
    payments: [],
    createdAt: new Date().toISOString(),
  };

  if (firebaseConfigured()) {
    const { id, payments, ...rest } = item;
    void payments;
    await getDb().collection("receivables").doc(id).set(rest);
    return item;
  }

  const db = await readLocalDb();
  db.receivables.unshift(item);
  await writeLocalDb(db);
  return item;
}

export async function updateReceivable(
  id: string,
  input: ReceivableInput,
): Promise<Receivable | null> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("receivables").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;
    const existing = snap.data() as Omit<Receivable, "id" | "payments">;
    const updated = {
      ...existing,
      amigo: input.amigo.trim(),
      concepto: input.concepto.trim(),
      compraAsociadaId: input.compraAsociadaId ?? null,
      montoCobrar: input.montoCobrar,
      cuotasAcordadas: input.cuotasAcordadas,
      tasaEfectivaAnual: input.tasaEfectivaAnual ?? 0,
      fechaPrestamo: input.fechaPrestamo,
      nota: input.nota ?? null,
    };
    await docRef.set(updated);
    const paymentsSnap = await docRef
      .collection("payments")
      .orderBy("fecha", "desc")
      .get();
    const payments: ReceivablePayment[] = paymentsSnap.docs.map((p) => ({
      id: p.id,
      ...(p.data() as Omit<ReceivablePayment, "id">),
    }));
    return { id, ...updated, payments };
  }

  const db = await readLocalDb();
  const idx = db.receivables.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  db.receivables[idx] = {
    ...db.receivables[idx],
    amigo: input.amigo.trim(),
    concepto: input.concepto.trim(),
    compraAsociadaId: input.compraAsociadaId ?? null,
    montoCobrar: input.montoCobrar,
    cuotasAcordadas: input.cuotasAcordadas,
    tasaEfectivaAnual: input.tasaEfectivaAnual ?? 0,
    fechaPrestamo: input.fechaPrestamo,
    nota: input.nota ?? null,
  };
  await writeLocalDb(db);
  return db.receivables[idx];
}

export async function deleteReceivable(id: string): Promise<boolean> {
  if (firebaseConfigured()) {
    const docRef = getDb().collection("receivables").doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return false;
    await docRef.delete();
    return true;
  }

  const db = await readLocalDb();
  const len = db.receivables.length;
  db.receivables = db.receivables.filter((r) => r.id !== id);
  if (db.receivables.length === len) return false;
  await writeLocalDb(db);
  return true;
}

/**
 * Registra un abono de un amigo en receivables/{id}/payments y crea automáticamente
 * el movimiento de tipo "ingreso" en la cuenta bancaria donde entró el dinero,
 * para que el saldo real de esa cuenta suba inmediatamente.
 */
export async function addReceivablePayment(
  receivableId: string,
  input: ReceivablePaymentInput,
): Promise<ReceivablePayment | null> {
  const tipoAbono = input.tipoAbono ?? "cuota";
  const labelTipo =
    tipoAbono === "abono_capital" ? "Abono a capital" : "Pago de cuota";

  if (firebaseConfigured()) {
    const docRef = getDb().collection("receivables").doc(receivableId);
    const snap = await docRef.get();
    if (!snap.exists) return null;
    const rec = snap.data() as Omit<Receivable, "id" | "payments">;

    // Si la compra está enlazada a una tarjeta de crédito:
    // El dinero SALE de la cuenta bancaria elegida (gasto pago_tarjeta) y va directo a reducir
    // la deuda / subir el cupo disponible de la tarjeta (NO crea ingreso duplicado en la cuenta).
    if (rec.compraAsociadaId) {
      const [instList, cards, accounts] = await Promise.all([
        listInstallmentPurchases(),
        listCards(),
        listAccounts(),
      ]);
      const linked = instList.find((i) => i.id === rec.compraAsociadaId);
      if (linked) {
        const accObj = accounts.find((a) => a.id === input.cuentaId);
        const cardTx = await createTransaction({
          tipo: "gasto",
          monto: input.monto,
          fecha: input.fecha,
          cuentaId: input.cuentaId,
          cuentaDestinoId: null,
          tarjetaId: linked.tarjetaId,
          bolsilloId: null,
          categoria: "pago_tarjeta",
          nota:
            tipoAbono === "abono_capital"
              ? `Abono a capital amigo (${rec.amigo}): ${linked.descripcion}${input.nota ? ` — ${input.nota}` : ""}`
              : `Pago cuota amigo (${rec.amigo}): ${linked.descripcion}${input.nota ? ` — ${input.nota}` : ""}`,
          textoOriginal: null,
        });

        if (tipoAbono === "abono_capital") {
          const cardNameMap = new Map(cards.map((c) => [c.id, c.nombre]));
          const cardCorteMap = new Map(cards.map((c) => [c.id, c.diaCorte]));
          const cardCostoAvanceMap = new Map<string, number>();
          for (const c of cards) {
            if (c.costoAvance) cardCostoAvanceMap.set(c.id, c.costoAvance);
          }
          const enriched = enrichInstallmentPurchase(
            linked,
            cardNameMap,
            cardCorteMap,
            cardCostoAvanceMap,
          );
          const capEntry: InstallmentCapitalPayment = {
            id: `cap-${randomUUID().slice(0, 8)}`,
            fecha: input.fecha,
            monto: input.monto,
            cuentaId: input.cuentaId,
            cuentaNombre: accObj?.nombre ?? "Cuenta",
            cuotaDespuesDe: linked.cuotasPagadas,
            transactionId: cardTx.id,
            nota: input.nota?.trim() || `Abono a capital de ${rec.amigo}`,
            createdAt: new Date().toISOString(),
          };
          const nextAbonos = [...(linked.abonosCapital ?? []), capEntry];
          const liquidaTotal =
            enriched.saldoCapitalEstimado > 0 &&
            input.monto >= enriched.saldoCapitalEstimado;
          const nextCuotasPagadas = liquidaTotal
            ? linked.cuotas
            : linked.cuotasPagadas;
          const { id: _id, ...restInst } = {
            ...linked,
            abonosCapital: nextAbonos,
            cuotasPagadas: nextCuotasPagadas,
            cuotaManual: null,
          };
          void _id;
          await getDb()
            .collection("installmentPurchases")
            .doc(linked.id)
            .set(restInst);
        } else {
          if (linked.cuotasPagadas < linked.cuotas) {
            await updateInstallmentPurchase(linked.id, {
              descripcion: linked.descripcion,
              tarjetaId: linked.tarjetaId,
              montoTotal: linked.montoTotal,
              cuotas: linked.cuotas,
              cuotasPagadas: Math.min(linked.cuotas, linked.cuotasPagadas + 1),
              tasaEfectivaAnual: linked.tasaEfectivaAnual,
              fechaCompra: linked.fechaCompra,
              esAvance: linked.esAvance,
              costoAvance: linked.costoAvance,
              cuotaManual: linked.cuotaManual,
            });
          }
          const cardObj = cards.find((c) => c.id === linked.tarjetaId);
          if (cardObj && cardObj.pagoMinimoMes && cardObj.pagoMinimoMes > 0) {
            await updateCard(cardObj.id, {
              nombre: cardObj.nombre,
              cupo: cardObj.cupo,
              deudaInicial: cardObj.deudaInicial ?? 0,
              pagoMinimoMes: Math.max(0, cardObj.pagoMinimoMes - input.monto),
              diaCorte: cardObj.diaCorte,
              diaPago: cardObj.diaPago,
              costoAvance: cardObj.costoAvance ?? null,
              ultimos4Digitos: cardObj.ultimos4Digitos ?? null,
            });
          }
        }

        const payment: ReceivablePayment = {
          id: `pay-${randomUUID().slice(0, 8)}`,
          receivableId,
          fecha: input.fecha,
          monto: input.monto,
          cuentaId: input.cuentaId,
          tipoAbono,
          nota: input.nota ?? null,
          transactionId: cardTx.id,
          cardPaymentTxId: cardTx.id,
          createdAt: new Date().toISOString(),
        };
        const { id, ...rest } = payment;
        await docRef.collection("payments").doc(id).set(rest);
        return payment;
      }
    }

    // Préstamo personal NO enlazado a tarjeta: entra como ingreso a la cuenta elegida
    const tx = await createTransaction({
      tipo: "ingreso",
      monto: input.monto,
      fecha: input.fecha,
      cuentaId: input.cuentaId,
      cuentaDestinoId: null,
      tarjetaId: null,
      bolsilloId: null,
      categoria: "cobro_amigo",
      nota: `${labelTipo} de ${rec.amigo} — ${rec.concepto}${input.nota ? ` (${input.nota})` : ""}`,
      textoOriginal: null,
    });

    const payment: ReceivablePayment = {
      id: `pay-${randomUUID().slice(0, 8)}`,
      receivableId,
      fecha: input.fecha,
      monto: input.monto,
      cuentaId: input.cuentaId,
      tipoAbono,
      nota: input.nota ?? null,
      transactionId: tx.id,
      cardPaymentTxId: null,
      createdAt: new Date().toISOString(),
    };

    const { id, ...rest } = payment;
    await docRef.collection("payments").doc(id).set(rest);
    return payment;
  }

  const db = await readLocalDb();
  const idx = db.receivables.findIndex((r) => r.id === receivableId);
  if (idx === -1) return null;
  const rec = db.receivables[idx];

  if (rec.compraAsociadaId) {
    const instIdx = db.installmentPurchases.findIndex(
      (i) => i.id === rec.compraAsociadaId,
    );
    if (instIdx !== -1) {
      const linked = db.installmentPurchases[instIdx];
      const accObj = db.accounts.find((a) => a.id === input.cuentaId);
      const cardTxId = `tx-${randomUUID().slice(0, 8)}`;
      db.transactions.unshift({
        id: cardTxId,
        tipo: "gasto",
        monto: input.monto,
        fecha: input.fecha,
        cuentaId: input.cuentaId,
        cuentaDestinoId: null,
        tarjetaId: linked.tarjetaId,
        bolsilloId: null,
        categoria: "pago_tarjeta",
        nota:
          tipoAbono === "abono_capital"
            ? `Abono a capital amigo (${rec.amigo}): ${linked.descripcion}`
            : `Pago cuota amigo (${rec.amigo}): ${linked.descripcion}`,
        textoOriginal: null,
        createdAt: new Date().toISOString(),
      });

      if (tipoAbono === "abono_capital") {
        const capEntry: InstallmentCapitalPayment = {
          id: `cap-${randomUUID().slice(0, 8)}`,
          fecha: input.fecha,
          monto: input.monto,
          cuentaId: input.cuentaId,
          cuentaNombre: accObj?.nombre ?? "Cuenta",
          cuotaDespuesDe: linked.cuotasPagadas,
          transactionId: cardTxId,
          nota: input.nota?.trim() || `Abono a capital de ${rec.amigo}`,
          createdAt: new Date().toISOString(),
        };
        db.installmentPurchases[instIdx] = {
          ...linked,
          abonosCapital: [...(linked.abonosCapital ?? []), capEntry],
          cuotaManual: null,
        };
      } else if (linked.cuotasPagadas < linked.cuotas) {
        db.installmentPurchases[instIdx] = {
          ...linked,
          cuotasPagadas: Math.min(linked.cuotas, linked.cuotasPagadas + 1),
        };
      }

      const payment: ReceivablePayment = {
        id: `pay-${randomUUID().slice(0, 8)}`,
        receivableId,
        fecha: input.fecha,
        monto: input.monto,
        cuentaId: input.cuentaId,
        tipoAbono,
        nota: input.nota ?? null,
        transactionId: cardTxId,
        cardPaymentTxId: cardTxId,
        createdAt: new Date().toISOString(),
      };
      db.receivables[idx].payments = [
        payment,
        ...(db.receivables[idx].payments ?? []),
      ];
      await writeLocalDb(db);
      return payment;
    }
  }

  const txId = `tx-${randomUUID().slice(0, 8)}`;
  const tx: Transaction = {
    id: txId,
    tipo: "ingreso",
    monto: input.monto,
    fecha: input.fecha,
    cuentaId: input.cuentaId,
    cuentaDestinoId: null,
    tarjetaId: null,
    bolsilloId: null,
    categoria: "cobro_amigo",
    nota: `${labelTipo} de ${rec.amigo} — ${rec.concepto}${input.nota ? ` (${input.nota})` : ""}`,
    textoOriginal: null,
    createdAt: new Date().toISOString(),
  };

  const payment: ReceivablePayment = {
    id: `pay-${randomUUID().slice(0, 8)}`,
    receivableId,
    fecha: input.fecha,
    monto: input.monto,
    cuentaId: input.cuentaId,
    tipoAbono,
    nota: input.nota ?? null,
    transactionId: tx.id,
    cardPaymentTxId: null,
    createdAt: new Date().toISOString(),
  };

  db.transactions.unshift(tx);
  db.receivables[idx].payments = [
    payment,
    ...(db.receivables[idx].payments ?? []),
  ];
  await writeLocalDb(db);
  return payment;
}

/**
 * Liquida / marca como pagadas las cuotas del mes actual de las compras para amigos
 * asociadas a una tarjeta de crédito cuando el usuario paga el extracto / cuota mínima.
 */
export async function settleCardFriendInstallments(
  tarjetaId: string,
  fecha: string,
  cuentaId: string,
  tarjetaNombre: string,
): Promise<{ friendCount: number; totalSettled: number; amigosSaldados: string[] }> {
  const purchases = await listInstallmentPurchases(tarjetaId);
  const activePurchases = purchases.filter((p) => p.cuotasPagadas < p.cuotas);
  if (activePurchases.length === 0) {
    return { friendCount: 0, totalSettled: 0, amigosSaldados: [] };
  }

  const cards = await listCards();
  const card = cards.find((c) => c.id === tarjetaId);
  const cardDiaCorte = card?.diaCorte ?? 15;

  const purchaseMap = new Map(activePurchases.map((p) => [p.id, p]));
  const receivables = await listRawReceivables();

  let friendCount = 0;
  let totalSettled = 0;
  const amigosSaldados: string[] = [];

  // Calcular inicio del ciclo de corte activo para `fecha` (ciclo va de diaCorte al diaCorte - 1 del mes siguiente)
  const fY = Number(fecha.slice(0, 4));
  const fM = Number(fecha.slice(5, 7));
  const fD = Number(fecha.slice(8, 10));
  const buildCorteStr = (y: number, m: number, dCorte: number): string => {
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return `${y}-${String(m).padStart(2, "0")}-${String(Math.min(Math.max(1, dCorte), lastDay)).padStart(2, "0")}`;
  };
  const cicloY = fD >= cardDiaCorte ? fY : fM === 1 ? fY - 1 : fY;
  const cicloM = fD >= cardDiaCorte ? fM : fM === 1 ? 12 : fM - 1;
  const corteCicloActivo = buildCorteStr(cicloY, cicloM, cardDiaCorte);

  for (const rec of receivables) {
    if (!rec.compraAsociadaId || !purchaseMap.has(rec.compraAsociadaId)) continue;
    const purchase = purchaseMap.get(rec.compraAsociadaId)!;

    // Si la primera fecha de corte de esta compra aún no ha pasado, NO liquidar todavía
    const primeraCorte = firstCorteAfter(purchase.fechaCompra, cardDiaCorte);
    if (fecha < primeraCorte) continue;

    // Verificar si ya tiene un pago de cuota registrado dentro de ESTE MISMO ciclo de corte
    // (ignora abonos extraordinarios a capital y evita duplicar si el extracto se paga en varios abonos)
    const alreadyPaidThisCycle = (rec.payments ?? []).some(
      (p) => p.tipoAbono !== "abono_capital" && p.fecha >= corteCicloActivo,
    );
    if (alreadyPaidThisCycle) continue;

    // Calcular la cuota correspondiente a este mes
    const cuotaAmigo = Math.round(
      rec.montoCobrar / Math.max(1, rec.cuotasAcordadas),
    );

    // 1. Avanzar la compra a cuotas en la tarjeta (ej. 1/12 -> 2/12)
    await updateInstallmentPurchase(purchase.id, {
      descripcion: purchase.descripcion,
      tarjetaId: purchase.tarjetaId,
      montoTotal: purchase.montoTotal,
      cuotas: purchase.cuotas,
      cuotasPagadas: Math.min(purchase.cuotas, purchase.cuotasPagadas + 1),
      tasaEfectivaAnual: purchase.tasaEfectivaAnual,
      fechaCompra: purchase.fechaCompra,
      esAvance: purchase.esAvance,
      costoAvance: purchase.costoAvance,
      cuotaManual: purchase.cuotaManual,
    });

    // 2. Registrar el pago en el receivable del amigo
    const paymentId = `pay-${randomUUID().slice(0, 8)}`;
    const paymentData = {
      fecha,
      monto: cuotaAmigo,
      cuentaId,
      tipoAbono: "cuota" as const,
      nota: `Cuota mensual cubierta con pago de extracto ${tarjetaNombre}`,
      transactionId: null,
      createdAt: new Date().toISOString(),
    };

    if (firebaseConfigured()) {
      await getDb()
        .collection("receivables")
        .doc(rec.id)
        .collection("payments")
        .doc(paymentId)
        .set(paymentData);
    } else {
      const db = await readLocalDb();
      const rIdx = db.receivables.findIndex((r) => r.id === rec.id);
      if (rIdx !== -1) {
        db.receivables[rIdx].payments = [
          { id: paymentId, receivableId: rec.id, ...paymentData },
          ...(db.receivables[rIdx].payments ?? []),
        ];
        await writeLocalDb(db);
      }
    }

    friendCount++;
    totalSettled += cuotaAmigo;
    amigosSaldados.push(`${rec.amigo} ($${cuotaAmigo.toLocaleString("es-CO")})`);
  }

  return { friendCount, totalSettled, amigosSaldados };
}

export async function computeReceivablesSummary(): Promise<ReceivablesSummary> {
  const [rawReceivables, installments, accounts, cards] = await Promise.all([
    listRawReceivables(),
    listInstallmentPurchases(),
    listAccounts(),
    listCards(),
  ]);

  const instMap = new Map(installments.map((i) => [i.id, i.descripcion]));
  const instFullMap = new Map(installments.map((i) => [i.id, i]));
  const accMap = new Map(accounts.map((a) => [a.id, a.nombre]));
  const cardCorteMap = new Map(cards.map((c) => [c.id, c.diaCorte]));
  const cardNameMap = new Map(cards.map((c) => [c.id, c.nombre]));
  const defaultCorte = cards[0]?.diaCorte ?? 15;

  const items: ComputedReceivable[] = rawReceivables.map((rec) => {
    // Si está vinculada a una compra a cuotas, tomamos el día de corte y abonos a capital de su tarjeta
    let diaCorte = defaultCorte;
    let tarjetaId: string | null = null;
    let tarjetaNombre: string | null = null;
    const linkedInst = rec.compraAsociadaId
      ? instFullMap.get(rec.compraAsociadaId)
      : undefined;
    if (linkedInst) {
      tarjetaId = linkedInst.tarjetaId ?? null;
      if (tarjetaId) {
        tarjetaNombre = cardNameMap.get(tarjetaId) ?? null;
        if (cardCorteMap.has(tarjetaId)) {
          diaCorte = cardCorteMap.get(tarjetaId)!;
        }
      }
    }

    // Usar cálculo bancario idéntico a las compras a cuotas (incluyendo abonos a capital y prorrateo diario)
    const abonosCapitalLinked = linkedInst?.abonosCapital ?? [];
    const sched = buildBankSchedule(
      rec.montoCobrar,
      rec.cuotasAcordadas,
      rec.tasaEfectivaAnual,
      rec.fechaPrestamo,
      diaCorte,
      linkedInst?.esAvance ? (linkedInst.costoAvance ?? null) : null,
      abonosCapitalLinked,
    );

    const paymentsWithAccount = (rec.payments ?? []).map((p) => ({
      ...p,
      cuentaNombre: accMap.get(p.cuentaId) ?? "Cuenta",
    }));

    const totalAbonado = paymentsWithAccount.reduce(
      (sum, p) => sum + p.monto,
      0,
    );

    // Saldo real de capital y conteo exacto de cuotas pagadas / faltantes
    const capitalPorCuota = rec.montoCobrar / Math.max(1, rec.cuotasAcordadas);
    const cuotasAbonadasAprox = Math.min(
      rec.cuotasAcordadas,
      Math.floor(totalAbonado / Math.max(1, capitalPorCuota)),
    );
    const cuotasPagadas = linkedInst
      ? Math.min(rec.cuotasAcordadas, Math.max(0, linkedInst.cuotasPagadas))
      : cuotasAbonadasAprox;
    const cuotasPendientes = Math.max(0, rec.cuotasAcordadas - cuotasPagadas);

    let saldoCapitalPendiente: number;
    if (linkedInst) {
      const baseSaldoDespuesDePagadas =
        cuotasPagadas <= 0
          ? rec.montoCobrar
          : (sched.plan[cuotasPagadas - 1]?.saldo ?? 0);
      const abonosAplicadosAhora = abonosCapitalLinked
        .filter((a) => a.cuotaDespuesDe === cuotasPagadas)
        .reduce((sum, a) => sum + a.monto, 0);
      saldoCapitalPendiente = Math.max(
        0,
        baseSaldoDespuesDePagadas - abonosAplicadosAhora,
      );
    } else {
      saldoCapitalPendiente = Math.max(0, rec.montoCobrar - totalAbonado);
    }

    const activa = cuotasPendientes > 0 && saldoCapitalPendiente > 0;
    const idxCuotaActual = Math.min(
      sched.plan.length - 1,
      Math.max(0, cuotasPagadas),
    );
    const planActual = sched.plan[idxCuotaActual] ?? null;

    // Cuota sugerida del mes actual (capital reducido + interés prorrateado por días)
    const cuotaCalculada = activa && planActual ? planActual.cuota : 0;
    const capitalCuotaActual = activa && planActual ? planActual.capital : 0;
    const interesCuotaActual = activa && planActual ? planActual.interes : 0;
    const diasCuotaActual = planActual ? planActual.dias : 30;

    // El saldo pendiente a liquidar hoy es el saldo de capital restante
    // (si paga anticipado, no se le cobran intereses no causados de meses futuros)
    const saldoPendiente = saldoCapitalPendiente;

    const totalACobrarConInteres = rec.montoCobrar + sched.totalIntereses;

    const porcentajePagado = linkedInst
      ? Math.min(100, Math.round((cuotasPagadas / Math.max(1, rec.cuotasAcordadas)) * 100))
      : rec.montoCobrar > 0
        ? Math.min(100, Math.round((totalAbonado / rec.montoCobrar) * 100))
        : 100;

    // Determinar si ya pasó la fecha de corte para mostrar en Inicio
    const now = new Date();
    const tzParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const todayY = Number(
      tzParts.find((p) => p.type === "year")?.value ?? now.getFullYear(),
    );
    const todayM = Number(
      tzParts.find((p) => p.type === "month")?.value ?? now.getMonth() + 1,
    );
    const todayD = Number(
      tzParts.find((p) => p.type === "day")?.value ?? now.getDate(),
    );
    const todayISO = `${todayY}-${String(todayM).padStart(2, "0")}-${String(todayD).padStart(2, "0")}`;

    const buildCorteISO = (y: number, m: number, dCorte: number): string => {
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const clamped = Math.min(Math.max(1, dCorte), lastDay);
      return `${y}-${String(m).padStart(2, "0")}-${String(clamped).padStart(2, "0")}`;
    };

    const corteMesActual = buildCorteISO(todayY, todayM, diaCorte);
    const prevY = todayM === 1 ? todayY - 1 : todayY;
    const prevM = todayM === 1 ? 12 : todayM - 1;
    const corteMesAnterior = buildCorteISO(prevY, prevM, diaCorte);

    const primeraFechaCorte = sched.plan[0]?.fechaCorte ?? null;
    let fechaCorteCicloActivo: string | null = primeraFechaCorte;
    let listoParaCobrarEnInicio = false;

    if (saldoPendiente > 0) {
      if (primeraFechaCorte && todayISO < primeraFechaCorte) {
        // Aún no ha pasado la primera fecha de corte de la tarjeta para esta compra
        fechaCorteCicloActivo = primeraFechaCorte;
        listoParaCobrarEnInicio = false;
      } else if (todayISO >= corteMesActual) {
        // Ya pasó la fecha de corte de este mes
        fechaCorteCicloActivo = corteMesActual;
        const pagadoEsteCiclo = paymentsWithAccount.some(
          (p) => p.tipoAbono !== "abono_capital" && p.fecha >= corteMesActual,
        );
        listoParaCobrarEnInicio = !pagadoEsteCiclo;
      } else {
        // Aún no pasa el corte de este mes; solo se muestra si quedó pendiente del corte anterior
        fechaCorteCicloActivo = corteMesAnterior;
        const aplicabaCorteAnterior =
          !primeraFechaCorte || primeraFechaCorte <= corteMesAnterior;
        const pagadoCicloAnterior = paymentsWithAccount.some(
          (p) => p.tipoAbono !== "abono_capital" && p.fecha >= corteMesAnterior,
        );
        listoParaCobrarEnInicio = aplicabaCorteAnterior && !pagadoCicloAnterior;
      }
    }

    return {
      ...rec,
      payments: paymentsWithAccount,
      compraAsociadaDescripcion: rec.compraAsociadaId
        ? (instMap.get(rec.compraAsociadaId) ?? "Compra a cuotas")
        : null,
      tarjetaId,
      tarjetaNombre,
      diaCorte,
      primeraFechaCorte,
      fechaCorteCicloActivo,
      listoParaCobrarEnInicio,
      tasaMensualPct: sched.tasaMensualPct,
      cuotaSugeridaAmigo: cuotaCalculada,
      capitalPrestado: rec.montoCobrar,
      saldoCapitalPendiente,
      cuotasPagadas,
      cuotasPendientes,
      cuotaActualNumero: Math.min(rec.cuotasAcordadas, cuotasPagadas + 1),
      capitalCuotaActual,
      interesCuotaActual,
      diasCuotaActual,
      totalACobrarConInteres,
      totalAbonado,
      saldoPendiente,
      porcentajePagado,
      saldada: cuotasPendientes <= 0 || saldoPendiente <= 0,
    };
  });

  // Agrupar saldo por cada amigo
  const friendMap = new Map<string, FriendReceivableSummary>();
  for (const item of items) {
    const key = item.amigo.trim();
    const existing = friendMap.get(key) ?? {
      amigo: key,
      totalPrestadoCapital: 0,
      totalPrestadoConInteres: 0,
      totalAbonado: 0,
      saldoPendiente: 0,
      saldoCapitalPendiente: 0,
      cuotaMensualEstimada: 0,
      comprasActivasCount: 0,
    };
    existing.totalPrestadoCapital += item.capitalPrestado;
    existing.totalPrestadoConInteres += item.totalACobrarConInteres;
    existing.totalAbonado += item.totalAbonado;
    existing.saldoPendiente += item.saldoPendiente;
    existing.saldoCapitalPendiente += item.saldoCapitalPendiente;
    if (!item.saldada) {
      existing.cuotaMensualEstimada += item.cuotaSugeridaAmigo;
      existing.comprasActivasCount += 1;
    }
    friendMap.set(key, existing);
  }

  const amigos = Array.from(friendMap.values()).sort(
    (a, b) => b.saldoPendiente - a.saldoPendiente,
  );

  const totalGeneralPorCobrar = items.reduce(
    (sum, i) => sum + i.saldoPendiente,
    0,
  );
  const totalGeneralAbonado = items.reduce((sum, i) => sum + i.totalAbonado, 0);

  return {
    totalGeneralPorCobrar,
    totalGeneralAbonado,
    amigos,
    items,
  };
}

// ==========================================
// CÁLCULO DINÁMICO DE SALDOS (NUNCA SE GUARDAN FIJOS)
// ==========================================

export interface ComputedAccountBalance extends Account {
  saldoActual: number;
  saldoEnBolsillos: number;
  saldoTotalConBolsillos: number;
  totalIngresos: number;
  totalSalidas: number;
  salidasMesActual: number;
  tope4x1000Efectivo: number;
  disponibleSin4x1000: number;
  excedente4x1000Mes: number;
  impuesto4x1000EstimadoMes: number;
}

export interface ComputedPocketBalance extends Pocket {
  saldoActual: number;
  cuentaNombre?: string;
}

export interface ComputedCardUsage extends Card {
  gastoAcumulado: number;
  cupoDisponible: number;
  proximoExtractoMes: string;
  consumosCicloActual: number;
  cuentaAsociadaNombre?: string | null;
}

export interface BalancesSummary {
  storageMode: "firestore" | "local";
  accounts: ComputedAccountBalance[];
  pockets: ComputedPocketBalance[];
  cards: ComputedCardUsage[];
  totals: {
    saldoTotalCuentas: number;
    saldoTotalBolsillos: number;
    ingresosMes: number;
    gastosMes: number;
    deudaTarjetas: number;
  };
}

function getColombiaTodayParts(): {
  year: number;
  month: number;
  day: number;
  monthStr: string;
} {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = Number(
    parts.find((p) => p.type === "year")?.value ?? now.getFullYear(),
  );
  const month = Number(
    parts.find((p) => p.type === "month")?.value ?? now.getMonth() + 1,
  );
  const day = Number(
    parts.find((p) => p.type === "day")?.value ?? now.getDate(),
  );
  return {
    year,
    month,
    day,
    monthStr: `${year}-${String(month).padStart(2, "0")}`,
  };
}

function getColombiaCurrentMonth(): string {
  return getColombiaTodayParts().monthStr;
}

/**
 * Determina a qué mes de extracto ("YYYY-MM") pertenece una fecha dada
 * según el día de corte de la tarjeta.
 * Los movimientos del extracto van desde el día de corte hasta el día anterior del mes siguiente
 * (ej. corte día 19: del 19 de Oct al 18 de Nov = Extracto de Noviembre).
 * - Si el día del gasto < diaCorte (ej. 1..18): entra al extracto de ese mismo mes.
 * - Si el día del gasto >= diaCorte (ej. 19..31): abre el extracto del mes siguiente.
 */
function getCardStatementMonth(fechaISO: string, diaCorte: number): string {
  const y = Number(fechaISO.slice(0, 4));
  const m = Number(fechaISO.slice(5, 7));
  const d = Number(fechaISO.slice(8, 10));
  if (!y || !m || !d) return fechaISO.slice(0, 7);
  if (d < diaCorte) {
    return `${y}-${String(m).padStart(2, "0")}`;
  }
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return `${ny}-${String(nm).padStart(2, "0")}`;
}

export async function computeBalances(mes?: string): Promise<BalancesSummary> {
  const [accounts, pockets, cards, transactions, installmentPurchases] =
    await Promise.all([
      listAccounts(),
      listPockets(),
      listCards(),
      listTransactions(),
      listInstallmentPurchases(),
    ]);

  const currentMonth = mes ?? getColombiaCurrentMonth();

  const accMap = new Map<
    string,
    {
      saldoActual: number;
      totalIngresos: number;
      totalSalidas: number;
      salidasMesActual: number;
    }
  >();
  for (const acc of accounts) {
    const salidasPrevias =
      acc.esBajoMonto &&
      acc.mesSalidasPrevias4x1000 === currentMonth &&
      acc.salidasPreviasMes4x1000
        ? acc.salidasPreviasMes4x1000
        : 0;
    accMap.set(acc.id, {
      saldoActual: acc.saldoInicial,
      totalIngresos: 0,
      totalSalidas: 0,
      salidasMesActual: salidasPrevias,
    });
  }

  const pocketMap = new Map<string, number>();
  const pocketAccountMap = new Map<string, string>();
  for (const p of pockets) {
    pocketMap.set(p.id, p.saldoInicial);
    pocketAccountMap.set(p.id, p.cuentaId);
  }

  const cardBaseDebtMap = new Map<string, number>();
  const cardInstallmentsCapitalMap = new Map<string, number>();
  const cardDirectNetTxMap = new Map<string, number>();

  for (const c of cards) {
    cardBaseDebtMap.set(c.id, c.deudaInicial ?? 0);
    cardInstallmentsCapitalMap.set(c.id, 0);
    cardDirectNetTxMap.set(c.id, 0);
  }

  // Capital pendiente de las compras a cuotas activas registradas en el sistema
  for (const inst of installmentPurchases) {
    if (cardInstallmentsCapitalMap.has(inst.tarjetaId)) {
      const restantes = Math.max(0, inst.cuotas - inst.cuotasPagadas);
      if (restantes > 0) {
        const capitalPendiente = Math.round(
          (inst.montoTotal / inst.cuotas) * restantes,
        );
        cardInstallmentsCapitalMap.set(
          inst.tarjetaId,
          cardInstallmentsCapitalMap.get(inst.tarjetaId)! + capitalPendiente,
        );
      }
    }
  }

  // Buscar si hay cuenta de efectivo para sumar retiros cuando no se especificó cuentaDestinoId
  const defaultCashAccount = accounts.find((a) => a.tipo === "efectivo");

  let ingresosMes = 0;
  let gastosMes = 0;

  for (const tx of transactions) {
    const isCurrentMonth = tx.fecha.startsWith(currentMonth);

    if (tx.tipo === "ingreso") {
      if (isCurrentMonth) ingresosMes += tx.monto;
      if (tx.cuentaId && accMap.has(tx.cuentaId)) {
        const entry = accMap.get(tx.cuentaId)!;
        entry.saldoActual += tx.monto;
        entry.totalIngresos += tx.monto;
      }
      if (tx.bolsilloId && pocketMap.has(tx.bolsilloId)) {
        pocketMap.set(tx.bolsilloId, pocketMap.get(tx.bolsilloId)! + tx.monto);
      }
    } else if (tx.tipo === "gasto") {
      if (isCurrentMonth) gastosMes += tx.monto;
      if (tx.cuentaId && accMap.has(tx.cuentaId)) {
        const entry = accMap.get(tx.cuentaId)!;
        entry.saldoActual -= tx.monto;
        entry.totalSalidas += tx.monto;
        if (isCurrentMonth && tx.categoria !== "impuesto_4x1000") {
          entry.salidasMesActual += tx.monto;
        }
        // Si es un retiro en efectivo registrado como gasto desde una cuenta bancaria,
        // suma automáticamente ese dinero al saldo de Efectivo en mano para llevar control exacto.
        if (
          (tx.categoria === "retiro_efectivo" || tx.categoria === "retiro") &&
          defaultCashAccount &&
          tx.cuentaId !== defaultCashAccount.id &&
          accMap.has(defaultCashAccount.id)
        ) {
          const cashEntry = accMap.get(defaultCashAccount.id)!;
          cashEntry.saldoActual += tx.monto;
          cashEntry.totalIngresos += tx.monto;
        }
      }
      // Movimientos posteriores sobre la tarjeta: compras nuevas suman y pagos a la tarjeta restan.
      // Si la compra ya estaba incluida en la deuda inicial de $23.180.016 (yaIncluidoEnDeudaInicial: true),
      // no vuelve a restar cupo disponible.
      if (tx.tarjetaId && cardDirectNetTxMap.has(tx.tarjetaId)) {
        if (tx.categoria === "pago_tarjeta") {
          cardDirectNetTxMap.set(
            tx.tarjetaId,
            cardDirectNetTxMap.get(tx.tarjetaId)! - tx.monto,
          );
        } else if (!tx.yaIncluidoEnDeudaInicial) {
          cardDirectNetTxMap.set(
            tx.tarjetaId,
            cardDirectNetTxMap.get(tx.tarjetaId)! + tx.monto,
          );
        }
      }
      if (tx.bolsilloId && pocketMap.has(tx.bolsilloId)) {
        pocketMap.set(tx.bolsilloId, pocketMap.get(tx.bolsilloId)! - tx.monto);
        // Si el gasto salió directo del bolsillo (sin cuentaId), también suma a las salidas del mes
        // de la cuenta dueña del bolsillo (para el control del 4x1000 en cuentas de bajo monto)
        // y si fue retiro_efectivo, suma al efectivo en mano.
        if (!tx.cuentaId) {
          const parentAccId = pocketAccountMap.get(tx.bolsilloId);
          if (parentAccId && accMap.has(parentAccId) && isCurrentMonth && tx.categoria !== "impuesto_4x1000") {
            accMap.get(parentAccId)!.salidasMesActual += tx.monto;
          }
          if (
            (tx.categoria === "retiro_efectivo" || tx.categoria === "retiro") &&
            defaultCashAccount &&
            accMap.has(defaultCashAccount.id)
          ) {
            const cashEntry = accMap.get(defaultCashAccount.id)!;
            cashEntry.saldoActual += tx.monto;
            cashEntry.totalIngresos += tx.monto;
          }
        }
      }
    } else if (tx.tipo === "transferencia") {
      const isAccountToPocket = Boolean(tx.cuentaId && tx.bolsilloId && !tx.cuentaDestinoId);
      const isPocketToAccount = Boolean(!tx.cuentaId && tx.bolsilloId && tx.cuentaDestinoId);

      if (isAccountToPocket) {
        if (tx.cuentaId && accMap.has(tx.cuentaId)) {
          const origin = accMap.get(tx.cuentaId)!;
          origin.saldoActual -= tx.monto;
          origin.totalSalidas += tx.monto;
          // Solo cuenta para 4x1000 si el bolsillo pertenece a OTRA cuenta bancaria distinta
          const pocketOwnerAcc = tx.bolsilloId ? pocketAccountMap.get(tx.bolsilloId) : undefined;
          if (isCurrentMonth && pocketOwnerAcc && pocketOwnerAcc !== tx.cuentaId) {
            origin.salidasMesActual += tx.monto;
          }
        }
        if (tx.bolsilloId && pocketMap.has(tx.bolsilloId)) {
          pocketMap.set(tx.bolsilloId, pocketMap.get(tx.bolsilloId)! + tx.monto);
        }
      } else if (isPocketToAccount) {
        if (tx.bolsilloId && pocketMap.has(tx.bolsilloId)) {
          pocketMap.set(tx.bolsilloId, pocketMap.get(tx.bolsilloId)! - tx.monto);
          const pocketOwnerAcc = pocketAccountMap.get(tx.bolsilloId);
          if (
            isCurrentMonth &&
            pocketOwnerAcc &&
            pocketOwnerAcc !== tx.cuentaDestinoId &&
            accMap.has(pocketOwnerAcc)
          ) {
            accMap.get(pocketOwnerAcc)!.salidasMesActual += tx.monto;
          }
        }
        if (tx.cuentaDestinoId && accMap.has(tx.cuentaDestinoId)) {
          const dest = accMap.get(tx.cuentaDestinoId)!;
          dest.saldoActual += tx.monto;
          dest.totalIngresos += tx.monto;
        }
      } else {
        if (tx.cuentaId && accMap.has(tx.cuentaId)) {
          const origin = accMap.get(tx.cuentaId)!;
          origin.saldoActual -= tx.monto;
          origin.totalSalidas += tx.monto;
          if (isCurrentMonth) origin.salidasMesActual += tx.monto;
        }
        if (tx.cuentaDestinoId && accMap.has(tx.cuentaDestinoId)) {
          const dest = accMap.get(tx.cuentaDestinoId)!;
          dest.saldoActual += tx.monto;
          dest.totalIngresos += tx.monto;
        }
        if (tx.bolsilloId && pocketMap.has(tx.bolsilloId)) {
          pocketMap.set(tx.bolsilloId, pocketMap.get(tx.bolsilloId)! + tx.monto);
        }
      }
    } else if (tx.tipo === "retiro") {
      if (tx.cuentaId && accMap.has(tx.cuentaId)) {
        const origin = accMap.get(tx.cuentaId)!;
        origin.saldoActual -= tx.monto;
        origin.totalSalidas += tx.monto;
        if (isCurrentMonth) origin.salidasMesActual += tx.monto;
      }
      const targetCashId = tx.cuentaDestinoId ?? defaultCashAccount?.id;
      if (targetCashId && accMap.has(targetCashId)) {
        const cashAcc = accMap.get(targetCashId)!;
        cashAcc.saldoActual += tx.monto;
        cashAcc.totalIngresos += tx.monto;
      }
    }
  }

  const accountNameMap = new Map<string, string>();
  for (const acc of accounts) {
    accountNameMap.set(acc.id, acc.nombre);
  }

  const computedPockets: ComputedPocketBalance[] = pockets.map((p) => ({
    ...p,
    saldoActual: pocketMap.get(p.id) ?? p.saldoInicial,
    cuentaNombre: accountNameMap.get(p.cuentaId) ?? "Cuenta asociada",
  }));

  const computedAccounts: ComputedAccountBalance[] = accounts.map((acc) => {
    const stats = accMap.get(acc.id)!;
    const saldoEnBolsillos = computedPockets
      .filter((p) => p.cuentaId === acc.id)
      .reduce((sum, p) => sum + p.saldoActual, 0);
    const esBajoMonto = Boolean(acc.esBajoMonto);
    const tope4x1000Efectivo = esBajoMonto
      ? (acc.tope4x1000Mensual ?? TOPE_BAJO_MONTO_4X1000_2026)
      : 0;
    const disponibleSin4x1000 = esBajoMonto
      ? Math.max(0, tope4x1000Efectivo - stats.salidasMesActual)
      : 0;
    const excedente4x1000Mes = esBajoMonto
      ? Math.max(0, stats.salidasMesActual - tope4x1000Efectivo)
      : 0;
    const impuesto4x1000EstimadoMes = Math.round(excedente4x1000Mes * 0.004);
    return {
      ...acc,
      esBajoMonto,
      saldoActual: stats.saldoActual,
      saldoEnBolsillos,
      saldoTotalConBolsillos: stats.saldoActual + saldoEnBolsillos,
      totalIngresos: stats.totalIngresos,
      totalSalidas: stats.totalSalidas,
      salidasMesActual: stats.salidasMesActual,
      tope4x1000Efectivo,
      disponibleSin4x1000,
      excedente4x1000Mes,
      impuesto4x1000EstimadoMes,
    };
  });

  const todayCol = getColombiaTodayParts();
  const todayColISO = `${todayCol.year}-${String(todayCol.month).padStart(2, "0")}-${String(todayCol.day).padStart(2, "0")}`;

  const computedCards: ComputedCardUsage[] = cards.map((c) => {
    const baseDebt = cardBaseDebtMap.get(c.id) ?? 0;
    const installmentsCapital = cardInstallmentsCapitalMap.get(c.id) ?? 0;
    const netTx = cardDirectNetTxMap.get(c.id) ?? 0;
    // Si ya tienes un saldo base del extracto (baseDebt > 0), ese valor YA incluye tus compras
    // anteriores; los gastos/cuotas nuevos y los abonos ya vienen reflejados en netTx.
    // Usar Math.max(baseDebt, installmentsCapital) duplicaba las compras a cuotas nuevas que
    // también se guardan como transacción.
    const gastoAcumulado =
      baseDebt > 0
        ? Math.max(0, baseDebt + netTx)
        : Math.max(0, Math.max(installmentsCapital, netTx));

    const proximoExtractoMes = getCardStatementMonth(todayColISO, c.diaCorte);
    const consumosCicloActual = transactions
      .filter(
        (tx) =>
          tx.tipo === "gasto" &&
          tx.tarjetaId === c.id &&
          tx.categoria !== "pago_tarjeta" &&
          !tx.yaIncluidoEnDeudaInicial &&
          getCardStatementMonth(tx.fecha, c.diaCorte) === proximoExtractoMes,
      )
      .reduce((sum, tx) => sum + tx.monto, 0);

    return {
      ...c,
      gastoAcumulado,
      cupoDisponible: Math.max(0, c.cupo - gastoAcumulado - (c.cupoRetenido ?? 0)),
      proximoExtractoMes,
      consumosCicloActual,
      cuentaAsociadaNombre: c.cuentaAsociadaId
        ? (accountNameMap.get(c.cuentaAsociadaId) ?? null)
        : null,
    };
  });

  const saldoTotalCuentas = computedAccounts.reduce(
    (sum, a) => sum + a.saldoActual,
    0,
  );
  const saldoTotalBolsillos = computedPockets.reduce(
    (sum, p) => sum + p.saldoActual,
    0,
  );
  const deudaTarjetas = computedCards.reduce(
    (sum, c) => sum + c.gastoAcumulado,
    0,
  );

  return {
    storageMode: firebaseConfigured() ? "firestore" : "local",
    accounts: computedAccounts,
    pockets: computedPockets,
    cards: computedCards,
    totals: {
      saldoTotalCuentas,
      saldoTotalBolsillos,
      ingresosMes,
      gastosMes,
      deudaTarjetas,
    },
  };
}
