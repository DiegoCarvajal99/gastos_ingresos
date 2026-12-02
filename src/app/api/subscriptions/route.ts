import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  createSubscription,
  listAccounts,
  listCards,
  listPockets,
  listSubscriptions,
  subscriptionSchema,
} from "@/lib/store";

function getColombiaToday(): {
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
  const monthStr = `${year}-${String(month).padStart(2, "0")}`;
  return { year, month, day, monthStr };
}

function getDueDateUTC(year: number, month: number, diaCobro: number): Date {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const clampedDay = Math.min(Math.max(1, diaCobro), lastDay);
  return new Date(Date.UTC(year, month - 1, clampedDay));
}

function getNextMonthYM(
  year: number,
  month: number,
): { year: number; month: number; monthStr: string } {
  const ny = month === 12 ? year + 1 : year;
  const nm = month === 12 ? 1 : month + 1;
  return {
    year: ny,
    month: nm,
    monthStr: `${ny}-${String(nm).padStart(2, "0")}`,
  };
}

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const url = new URL(request.url);
  const today = getColombiaToday();
  const currentMonth = today.monthStr;
  const mes = url.searchParams.get("mes") || currentMonth;
  const currentDay = today.day;
  const todayUTC = new Date(Date.UTC(today.year, today.month - 1, today.day));

  const [subs, cards, accounts, pockets] = await Promise.all([
    listSubscriptions(),
    listCards(),
    listAccounts(),
    listPockets(),
  ]);

  const cardMap = new Map(cards.map((c) => [c.id, c.nombre]));
  const accMap = new Map(accounts.map((a) => [a.id, a.nombre]));
  const pocketMap = new Map(pockets.map((p) => [p.id, p.nombre]));

  const subscriptions = subs.map((s) => {
    const estaPagadaEsteMes = Boolean(
      s.ultimoMesPagado && s.ultimoMesPagado >= mes,
    );
    let estadoFactura: "pagada" | "pendiente" | "vencida" = "pendiente";
    if (estaPagadaEsteMes) {
      estadoFactura = "pagada";
    } else if (mes < currentMonth) {
      estadoFactura = "vencida";
    } else if (mes === currentMonth) {
      estadoFactura = s.diaCobro < currentDay ? "vencida" : "pendiente";
    } else {
      estadoFactura = "pendiente";
    }

    const diasParaVencer = s.diaCobro - currentDay;

    // Ventana de Inicio: aparece 7 días (1 semana) antes del cobro/vencimiento
    // (incluyendo si el vencimiento cae en los primeros días del mes siguiente)
    // y permanece allí hasta que el usuario pague o confirme el valor.
    let mostrarEnInicio = false;
    let mesObjetivoInicio: string | null = null;
    let diasParaVencerInicio: number | null = null;
    let estadoInicio:
      | "vencida"
      | "vence_hoy"
      | "proxima"
      | "confirmar_cobro"
      | null = null;

    if (s.activa) {
      let targetYear: number | null = null;
      let targetMonth: number | null = null;
      let targetMonthStr: string | null = null;

      if (!s.ultimoMesPagado || s.ultimoMesPagado < currentMonth) {
        if (s.periodicidad === "anual" && s.ultimoMesPagado) {
          const [lastY, lastM] = s.ultimoMesPagado.split("-").map(Number);
          if (lastY && lastM) {
            targetYear = lastY + 1;
            targetMonth = lastM;
            targetMonthStr = `${targetYear}-${String(targetMonth).padStart(2, "0")}`;
          }
        } else {
          targetYear = today.year;
          targetMonth = today.month;
          targetMonthStr = currentMonth;
        }
      } else if (s.ultimoMesPagado === currentMonth) {
        if (s.periodicidad === "anual") {
          targetYear = today.year + 1;
          targetMonth = today.month;
          targetMonthStr = `${targetYear}-${String(targetMonth).padStart(2, "0")}`;
        } else {
          const next = getNextMonthYM(today.year, today.month);
          targetYear = next.year;
          targetMonth = next.month;
          targetMonthStr = next.monthStr;
        }
      }

      if (targetYear !== null && targetMonth !== null && targetMonthStr !== null) {
        const dueUTC = getDueDateUTC(targetYear, targetMonth, s.diaCobro);
        const diffDays = Math.round(
          (dueUTC.getTime() - todayUTC.getTime()) / 86400000,
        );
        if (diffDays <= 7) {
          mostrarEnInicio = true;
          mesObjetivoInicio = targetMonthStr;
          diasParaVencerInicio = diffDays;
          if (diffDays < 0) {
            estadoInicio = s.tarjetaId ? "confirmar_cobro" : "vencida";
          } else if (diffDays === 0) {
            estadoInicio = s.tarjetaId ? "confirmar_cobro" : "vence_hoy";
          } else {
            estadoInicio = "proxima";
          }
        }
      }
    }

    let medioPagoNombre = "Sin asignar";
    if (s.tarjetaId) {
      medioPagoNombre = cardMap.get(s.tarjetaId) ?? "Tarjeta";
    } else if (s.cuentaId) {
      medioPagoNombre = accMap.get(s.cuentaId) ?? "Cuenta";
    } else if (s.bolsilloId) {
      medioPagoNombre = pocketMap.get(s.bolsilloId) ?? "Bolsillo";
    }

    const costoMensualEquivalente =
      s.periodicidad === "mensual" ? s.valor : Math.round(s.valor / 12);

    return {
      ...s,
      medioPagoNombre,
      costoMensualEquivalente,
      estaPagadaEsteMes,
      estadoFactura,
      diasParaVencer,
      mostrarEnInicio,
      mesObjetivoInicio,
      diasParaVencerInicio,
      estadoInicio,
    };
  });

  const activeSubs = subscriptions.filter((s) => s.activa);
  const totalFacturasMes = activeSubs.reduce(
    (sum, s) => sum + s.costoMensualEquivalente,
    0,
  );
  const totalPagadasMes = activeSubs
    .filter((s) => s.estaPagadaEsteMes)
    .reduce((sum, s) => sum + (s.ultimoPagoMonto || s.costoMensualEquivalente), 0);
  const totalPendientesMes = Math.max(0, totalFacturasMes - totalPagadasMes);

  const conteoTotal = activeSubs.length;
  const conteoPagadas = activeSubs.filter((s) => s.estaPagadaEsteMes).length;
  const conteoPendientes = conteoTotal - conteoPagadas;

  return NextResponse.json(
    {
      subscriptions,
      summary: {
        mes,
        totalFacturasMes,
        totalPagadasMes,
        totalPendientesMes,
        conteoTotal,
        conteoPagadas,
        conteoPendientes,
      },
    },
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
  const parsed = subscriptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Datos de suscripción inválidos",
      },
      { status: 400 },
    );
  }

  const subscription = await createSubscription(parsed.data);
  return NextResponse.json({ subscription }, { status: 201 });
}
