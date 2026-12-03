/**
 * Cálculo de compras a cuotas con tarjeta de crédito "como lo hace el banco":
 *
 * - Tasa mensual vencida a partir de la EA, redondeada a 2 decimales (como sale
 *   en el extracto): i = (1 + EA)^(1/12) - 1  → ej. 28,32% EA = 2,10% MV.
 * - Abono a capital fijo: capital = monto / cuotas.
 * - Interés sobre el saldo y por días: interés = saldo × i × días / 30.
 *   La primera cuota solo cobra los días que pasaron entre la fecha de compra y
 *   la primera fecha de corte. Las siguientes cuotas cobran el mes comercial
 *   completo (30 días).
 *
 * Ejemplo (verificado contra extracto): compra 08-nov-2026, $3.500.000, 18 cuotas,
 * 28,32% EA, corte día 19 → 11 días → interés $26.950, capital $194.444,
 * saldo restante $3.305.555.
 *
 * Este archivo no depende de Node, se puede usar en el cliente y en el servidor.
 */

export interface CapitalPrepaymentRef {
  monto: number;
  cuotaDespuesDe: number; // número de cuotas ya pagadas al aplicar el abono a capital
  fecha?: string; // YYYY-MM-DD para prorratear intereses diarios exactos en el ciclo
}

export interface BankScheduleRow {
  numero: number;
  fechaCorte: string; // YYYY-MM-DD
  dias: number;
  interes: number;
  capital: number;
  comisionAvance?: number;
  abonoCapitalPrevio?: number; // abono extraordinario aplicado justo antes de esta cuota
  cuota: number;
  saldo: number; // saldo de capital después de pagar esta cuota
}

export interface BankSchedule {
  tasaMensualPct: number;
  plan: BankScheduleRow[];
  totalIntereses: number;
  totalComisionAvance: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Tasa mensual vencida (%) desde la EA (%), redondeada a 2 decimales. */
export function monthlyRatePctFromEA(eaPct: number): number {
  if (!eaPct || eaPct <= 0) return 0;
  const i = Math.pow(1 + eaPct / 100, 1 / 12) - 1;
  return Math.round(i * 10000) / 100;
}

function parseISO(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

function toISO(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Fecha de corte de un mes dado (si el mes no tiene ese día, usa el último). */
function corteOfMonth(year: number, monthIndex: number, diaCorte: number): number {
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  return Date.UTC(year, monthIndex, Math.min(diaCorte, lastDay));
}

/** Primera fecha de corte estrictamente posterior a la fecha de compra. */
export function firstCorteAfter(fechaCompra: string, diaCorte: number): string {
  const compra = parseISO(fechaCompra);
  const dt = new Date(compra);
  let corte = corteOfMonth(dt.getUTCFullYear(), dt.getUTCMonth(), diaCorte);
  if (corte <= compra) {
    corte = corteOfMonth(dt.getUTCFullYear(), dt.getUTCMonth() + 1, diaCorte);
  }
  return toISO(corte);
}

/**
 * Genera el plan de pagos completo de la compra.
 * Si no se conoce el día de corte, la primera cuota cobra 30 días.
 */
export function buildBankSchedule(
  montoTotal: number,
  cuotas: number,
  tasaEfectivaAnualPct: number,
  fechaCompra: string,
  diaCorte?: number | null,
  costoAvance?: number | null,
  abonosCapital?: CapitalPrepaymentRef[] | null,
): BankSchedule {
  const tasaMensualPct = monthlyRatePctFromEA(tasaEfectivaAnualPct);
  const comision = Math.max(0, Number(costoAvance || 0));
  if (!montoTotal || montoTotal <= 0 || !cuotas || cuotas <= 0) {
    return { tasaMensualPct, plan: [], totalIntereses: 0, totalComisionAvance: 0 };
  }

  const i = tasaMensualPct / 100;
  let capitalExacto = montoTotal / cuotas;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(fechaCompra);

  // Agrupar abonos extraordinarios a capital por cuota después de la cual se aplicaron
  // (ordenados cronológicamente por fecha para prorrateo exacto de intereses diarios)
  const abonosPorCuota = new Map<number, { monto: number; fecha?: string }[]>();
  if (Array.isArray(abonosCapital)) {
    for (const ab of abonosCapital) {
      if (ab.monto > 0) {
        const key = Math.max(0, Math.min(cuotas - 1, Math.floor(ab.cuotaDespuesDe)));
        const list = abonosPorCuota.get(key) ?? [];
        list.push({ monto: ab.monto, fecha: ab.fecha });
        abonosPorCuota.set(key, list);
      }
    }
    for (const list of abonosPorCuota.values()) {
      list.sort((a, b) => (a.fecha ?? "").localeCompare(b.fecha ?? ""));
    }
  }

  const compraMs = validDate ? parseISO(fechaCompra) : Date.now();
  let primerCorteMs: number;
  let diasPrimera = 30;
  if (validDate && diaCorte && diaCorte >= 1) {
    primerCorteMs = parseISO(firstCorteAfter(fechaCompra, diaCorte));
    diasPrimera = Math.round((primerCorteMs - compraMs) / DAY_MS);
  } else {
    primerCorteMs = compraMs + 30 * DAY_MS;
  }
  const primerCorte = new Date(primerCorteMs);
  const diaCorteEfectivo = diaCorte && diaCorte >= 1 ? diaCorte : primerCorte.getUTCDate();

  const plan: BankScheduleRow[] = [];
  let totalIntereses = 0;
  let saldoPrevExacto = montoTotal;
  let saldoRedondeadoRestante = montoTotal;
  let prevCorteMs = compraMs;

  for (let k = 1; k <= cuotas; k++) {
    const corteMs =
      k === 1
        ? primerCorteMs
        : corteOfMonth(
            primerCorte.getUTCFullYear(),
            primerCorte.getUTCMonth() + (k - 1),
            diaCorteEfectivo,
          );

    const dias = k === 1 ? diasPrimera : 30;

    // Si hubo uno o más abonos extraordinarios a capital después de la cuota (k - 1),
    // los bancos liquidan intereses diarios por tramos:
    //   - Tramo 1: días transcurridos antes del abono sobre el saldo anterior.
    //   - Tramo 2: días restantes hasta el corte sobre el nuevo saldo reducido.
    // Y el capital mensual se recalcula sobre los MISMOS meses restantes (reducción de cuota).
    const abonosEnCiclo = abonosPorCuota.get(k - 1) ?? [];
    let abonoPrevio = 0;
    let interesExactoCiclo = 0;

    if (abonosEnCiclo.length > 0) {
      let cursorMs = prevCorteMs;
      let diasConsumidos = 0;

      for (const ab of abonosEnCiclo) {
        abonoPrevio += ab.monto;
        if (ab.fecha && /^\d{4}-\d{2}-\d{2}$/.test(ab.fecha)) {
          const abMs = parseISO(ab.fecha);
          if (abMs > cursorMs && abMs < corteMs) {
            const diasTramo = Math.max(
              0,
              Math.min(dias - diasConsumidos, Math.round((abMs - cursorMs) / DAY_MS)),
            );
            if (diasTramo > 0 && saldoPrevExacto > 0) {
              interesExactoCiclo += saldoPrevExacto * i * (diasTramo / 30);
            }
            diasConsumidos += diasTramo;
            cursorMs = abMs;
          }
        }
        saldoPrevExacto = Math.max(0, saldoPrevExacto - ab.monto);
        saldoRedondeadoRestante = Math.max(0, saldoRedondeadoRestante - ab.monto);
      }

      const diasRestantes = Math.max(0, dias - diasConsumidos);
      if (diasRestantes > 0 && saldoPrevExacto > 0) {
        interesExactoCiclo += saldoPrevExacto * i * (diasRestantes / 30);
      }

      const cuotasRestantesDesdeAqui = cuotas - (k - 1);
      capitalExacto =
        cuotasRestantesDesdeAqui > 0
          ? saldoPrevExacto / cuotasRestantesDesdeAqui
          : 0;
    } else if (saldoPrevExacto > 0) {
      interesExactoCiclo = saldoPrevExacto * i * (dias / 30);
    }

    const interes = Math.round(interesExactoCiclo);

    const saldoExacto =
      k === cuotas ? 0 : Math.max(0, saldoPrevExacto - capitalExacto);
    const saldo = k === cuotas ? 0 : Math.floor(saldoExacto + 1e-6);
    // La última cuota ajusta los pesos que quedaron por redondeo.
    const capital =
      saldoPrevExacto <= 0
        ? 0
        : k === cuotas
          ? Math.max(0, saldoRedondeadoRestante)
          : Math.min(saldoRedondeadoRestante, Math.floor(capitalExacto + 1e-6));
    saldoRedondeadoRestante = Math.max(0, saldoRedondeadoRestante - capital);

    // En la primera cuota (k === 1) se cobra la comisión del avance si aplica
    const comisionCuota = k === 1 ? comision : 0;
    const cuotaTotal = capital + interes + comisionCuota;

    plan.push({
      numero: k,
      fechaCorte: toISO(corteMs),
      dias,
      interes,
      capital,
      comisionAvance: comisionCuota > 0 ? comisionCuota : undefined,
      abonoCapitalPrevio: abonoPrevio > 0 ? abonoPrevio : undefined,
      cuota: cuotaTotal,
      saldo,
    });

    totalIntereses += interes;
    saldoPrevExacto = saldoExacto;
    prevCorteMs = corteMs;
  }

  return { tasaMensualPct, plan, totalIntereses, totalComisionAvance: comision };
}

/** Convierte "28,32" o "28.32" a número. */
export function parseDecimalInput(raw: string): number {
  return parseFloat(raw.replace(",", "."));
}

/** Formatea un porcentaje con coma decimal: 28.32 → "28,32". */
export function formatPct(value: number): string {
  return value.toLocaleString("es-CO", { maximumFractionDigits: 4 });
}
