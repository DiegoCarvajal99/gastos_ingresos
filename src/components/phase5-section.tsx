"use client";

import * as React from "react";
import {
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Landmark,
  PieChart,
  Scale,
  Smartphone,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CurrencyInput,
  formatWithThousandsDots,
} from "@/components/ui/currency-input";
import {
  SearchableSelect,
  type SelectOption,
} from "@/components/ui/searchable-select";
import { DatePicker } from "@/components/ui/date-picker";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import type { BalancesSummary, Transaction } from "@/lib/store";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const MONTH_SHORT = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const CATEGORY_LABELS: Record<string, { label: string; color: string }> = {
  d1: { label: "D1 (Tiendas D1)", color: "bg-red-500" },
  ara: { label: "ARA (Tiendas Ara)", color: "bg-orange-500" },
  exito: { label: "ÉXITO (Almacenes Éxito)", color: "bg-yellow-500" },
  super_bosque_robledal: {
    label: "SUPER BOSQUE ROBLEDAL",
    color: "bg-emerald-600",
  },
  dollarcity: { label: "DOLLARCITY", color: "bg-green-600" },
  restaurante: { label: "RESTAURANTE y Comidas Fuera", color: "bg-amber-500" },
  simona: { label: "SIMONA", color: "bg-pink-500" },
  gasolina: { label: "GASOLINA y Vehículo", color: "bg-sky-500" },
  alimentacion: {
    label: "Alimentación General",
    color: "bg-emerald-500",
  },
  servicios: { label: "Servicios y Suscripciones", color: "bg-amber-600" },
  compras: { label: "Compras y Estilo de Vida", color: "bg-indigo-500" },
  vivienda: { label: "Vivienda y Arriendo", color: "bg-rose-500" },
  negocio: { label: "Operación del Negocio", color: "bg-teal-500" },
  ahorro: { label: "Ahorro e Inversión", color: "bg-violet-500" },
  pago_tarjeta: { label: "Pagos a Tarjeta de Crédito", color: "bg-cyan-500" },
  ajuste_saldo: { label: "Ajustes de Saldo", color: "bg-slate-500" },
};

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const DEFAULT_SIX_MONTHS: { ym: string; label: string }[] = [
  { ym: "2026-06", label: "Jun 26" },
  { ym: "2026-07", label: "Jul 26" },
  { ym: "2026-08", label: "Ago 26" },
  { ym: "2026-09", label: "Sep 26" },
  { ym: "2026-10", label: "Oct 26" },
  { ym: "2026-11", label: "Nov 26" },
];

function computeLastSixMonthsFromNow(): { ym: string; label: string }[] {
  const result: { ym: string; label: string }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    result.push({
      ym: `${y}-${m}`,
      label: `${MONTH_SHORT[d.getMonth()]} ${String(y).slice(2)}`,
    });
  }
  return result;
}

export interface Phase5SectionProps {
  balances: BalancesSummary | null;
  transactions: Transaction[];
  onDataChange: () => Promise<void>;
  onRequestNewAccount: () => void;
}

export function Phase5Section({
  balances,
  transactions,
  onDataChange,
  onRequestNewAccount,
}: Phase5SectionProps) {
  const [sixMonths, setSixMonths] =
    React.useState<{ ym: string; label: string }[]>(DEFAULT_SIX_MONTHS);
  const [selectedMonth, setSelectedMonth] = React.useState<string>("2026-11");

  // PWA Install Prompt
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [pwaInfoOpen, setPwaInfoOpen] = React.useState(false);

  // Modal de Ajuste de Saldo
  const [adjustModalOpen, setAdjustModalOpen] = React.useState(false);
  const [savingAdjust, setSavingAdjust] = React.useState(false);
  const [adjustError, setAdjustError] = React.useState<string | null>(null);
  const [initialAdjustForm, setInitialAdjustForm] = React.useState({
    cuentaId: "",
    saldoReal: "" as number | "",
    fecha: "2026-11-24",
    nota: "",
  });
  const [adjustForm, setAdjustForm] = React.useState(initialAdjustForm);

  React.useEffect(() => {
    const computed = computeLastSixMonthsFromNow();
    setSixMonths(computed);
    if (computed.length > 0) {
      setSelectedMonth(computed[computed.length - 1].ym);
    }
  }, []);

  React.useEffect(() => {
    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () =>
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
  }, []);

  const monthSelectOptions = React.useMemo<SelectOption[]>(() => {
    return [...sixMonths].reverse().map((m) => ({
      value: m.ym,
      label: `Periodo ${m.label} (${m.ym})`,
      badge: "Mes",
    }));
  }, [sixMonths]);

  const accountSelectOptions = React.useMemo<SelectOption[]>(() => {
    if (!balances) return [];
    return balances.accounts.map((acc) => ({
      value: acc.id,
      label: acc.nombre,
      description: `Saldo actual en app: $ ${formatWithThousandsDots(acc.saldoActual)}`,
      badge: acc.tipo,
      icon: <Landmark className="h-4 w-4" />,
    }));
  }, [balances]);

  // Datos para el gráfico de barras de los últimos 6 meses (Ingresos vs Gastos)
  const monthlyChartData = React.useMemo(() => {
    const stats = sixMonths.map((m) => {
      let ingresos = 0;
      let gastos = 0;
      for (const tx of transactions) {
        if (!tx.fecha.startsWith(m.ym)) continue;
        if (tx.tipo === "ingreso") ingresos += tx.monto;
        else if (tx.tipo === "gasto") gastos += tx.monto;
      }
      return { ...m, ingresos, gastos };
    });
    const maxVal = Math.max(
      1,
      ...stats.map((s) => Math.max(s.ingresos, s.gastos)),
    );
    return { stats, maxVal };
  }, [sixMonths, transactions]);

  // Distribución de gastos por categoría en el mes seleccionado
  const categoryBreakdown = React.useMemo(() => {
    const totals = new Map<string, number>();
    let totalGastosMes = 0;

    for (const tx of transactions) {
      if (tx.tipo !== "gasto" || !tx.fecha.startsWith(selectedMonth)) continue;
      totalGastosMes += tx.monto;
      totals.set(tx.categoria, (totals.get(tx.categoria) ?? 0) + tx.monto);
    }

    const items = Array.from(totals.entries())
      .map(([cat, amount]) => {
        const meta = CATEGORY_LABELS[cat] ?? {
          label: cat,
          color: "bg-emerald-500",
        };
        const pct =
          totalGastosMes > 0 ? Math.round((amount / totalGastosMes) * 100) : 0;
        return {
          categoria: cat,
          label: meta.label,
          color: meta.color,
          amount,
          pct,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    return { items, totalGastosMes };
  }, [transactions, selectedMonth]);

  const selectedAccountForAdjust = React.useMemo(() => {
    return balances?.accounts.find((a) => a.id === adjustForm.cuentaId) ?? null;
  }, [balances, adjustForm.cuentaId]);

  const adjustDiff = React.useMemo(() => {
    if (!selectedAccountForAdjust || adjustForm.saldoReal === "") return 0;
    return Number(adjustForm.saldoReal) - selectedAccountForAdjust.saldoActual;
  }, [selectedAccountForAdjust, adjustForm.saldoReal]);

  const isAdjustFormDirty = React.useMemo(() => {
    return (
      adjustForm.saldoReal !== initialAdjustForm.saldoReal ||
      adjustForm.nota.trim() !== initialAdjustForm.nota.trim()
    );
  }, [adjustForm, initialAdjustForm]);

  function openAdjustModal(preselectedAccountId?: string) {
    if (!balances?.accounts.length) {
      onRequestNewAccount();
      return;
    }
    setAdjustError(null);
    const accId = preselectedAccountId ?? balances.accounts[0]?.id ?? "";
    const acc = balances.accounts.find((a) => a.id === accId);
    const clean = {
      cuentaId: accId,
      saldoReal: (acc?.saldoActual ?? "") as number | "",
      fecha: getTodayISO(),
      nota: "",
    };
    setInitialAdjustForm(clean);
    setAdjustForm(clean);
    setAdjustModalOpen(true);
  }

  async function handleSaveAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustForm.cuentaId || adjustForm.saldoReal === "" || savingAdjust)
      return;

    setSavingAdjust(true);
    setAdjustError(null);

    try {
      const res = await fetch(
        `/api/accounts/${adjustForm.cuentaId}/adjust`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            saldoReal: Number(adjustForm.saldoReal),
            fecha: adjustForm.fecha,
            nota: adjustForm.nota.trim() || undefined,
          }),
        },
      );

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setAdjustError(err?.error ?? "No se pudo ajustar el saldo");
        return;
      }

      setAdjustModalOpen(false);
      await onDataChange();
    } finally {
      setSavingAdjust(false);
    }
  }

  async function handleInstallPwa() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } else {
      setPwaInfoOpen(true);
    }
  }

  function downloadCsv(tipo: "movimientos" | "resumen") {
    const url = `/api/export/csv?tipo=${tipo}&mes=${selectedMonth}`;
    window.open(url, "_blank");
  }

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-xs">
      {/* Cabecera de Fase 5 */}
      <div className="flex flex-col gap-4 border-b border-border/80 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-violet-600 dark:text-violet-400">
            <BarChart3 className="h-3 w-3" />
            Analítica, Cuadre de Saldo, Exportación y App Móvil
          </span>
          <h2 className="mt-1.5 text-lg font-bold tracking-tight text-foreground">
            Resumen Mensual con Gráficos y Herramientas de Control
          </h2>
          <p className="text-xs text-muted-foreground">
            Visualiza tu evolución mensual, cuadra el saldo de cualquier cuenta
            con un clic, descarga reportes en CSV o instala la app en tu
            teléfono.
          </p>
        </div>

        {/* Botones de Acción de Fase 5 */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => openAdjustModal()}
          >
            <Scale className="h-3.5 w-3.5 text-emerald-500" />
            Ajustar saldo de cuenta
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadCsv("movimientos")}
          >
            <Download className="h-3.5 w-3.5 text-indigo-500" />
            Exportar Movimientos CSV
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadCsv("resumen")}
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-amber-500" />
            Exportar Resumen CSV
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleInstallPwa()}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Instalar App
          </Button>
        </div>
      </div>

      {/* Selector de Periodo */}
      <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Haz clic en una barra del gráfico o elige el mes a analizar:</span>
        </div>
        <div className="w-full sm:w-64">
          <SearchableSelect
            options={monthSelectOptions}
            value={selectedMonth}
            onChange={setSelectedMonth}
            searchPlaceholder="Buscar mes..."
          />
        </div>
      </div>

      {/* Gráficos Interactivos (En Tarjetas Visuales) */}
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        {/* TARJETA 1: Gráfico de Barras Comparativo Ingresos vs Gastos (Últimos 6 meses) */}
        <div className="flex flex-col justify-between rounded-3xl border border-border bg-muted/20 p-5">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Flujo Mensual: Ingresos vs. Gastos
                </h3>
                <p className="text-xs text-muted-foreground">
                  Comparativa de los últimos 6 meses (clic en un mes para ver su
                  desglose)
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Ingresos
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  Gastos
                </span>
              </div>
            </div>

            {/* Barras SVG / CSS interactivas */}
            <div className="mt-6 grid h-48 grid-cols-6 items-end gap-1 sm:gap-3 border-b border-border/80 pb-3 pt-4">
              {monthlyChartData.stats.map((item) => {
                const incHeight = Math.max(
                  6,
                  Math.round((item.ingresos / monthlyChartData.maxVal) * 100),
                );
                const expHeight = Math.max(
                  6,
                  Math.round((item.gastos / monthlyChartData.maxVal) * 100),
                );
                const isSelected = item.ym === selectedMonth;

                return (
                  <button
                    key={item.ym}
                    type="button"
                    onClick={() => setSelectedMonth(item.ym)}
                    className={cn(
                      "group flex h-full flex-col items-center justify-end rounded-xl sm:rounded-2xl p-1 sm:p-1.5 transition-all cursor-pointer",
                      isSelected
                        ? "bg-emerald-500/10 ring-1 ring-emerald-500/40"
                        : "hover:bg-muted/70",
                    )}
                    title={`${item.label}: Ingresos $ ${formatWithThousandsDots(item.ingresos)} | Gastos $ ${formatWithThousandsDots(item.gastos)}`}
                  >
                    <div className="flex h-32 w-full items-end justify-center gap-1 sm:gap-1.5">
                      <div
                        className="w-2.5 sm:w-3.5 rounded-t-md bg-emerald-500 transition-all duration-300 group-hover:opacity-90"
                        style={{
                          height:
                            item.ingresos > 0 ? `${incHeight}%` : "4px",
                          opacity: item.ingresos > 0 ? 1 : 0.25,
                        }}
                      />
                      <div
                        className="w-2.5 sm:w-3.5 rounded-t-md bg-rose-500 transition-all duration-300 group-hover:opacity-90"
                        style={{
                          height: item.gastos > 0 ? `${expHeight}%` : "4px",
                          opacity: item.gastos > 0 ? 1 : 0.25,
                        }}
                      />
                    </div>
                    <span
                      className={cn(
                        "mt-2 text-[11px] font-semibold",
                        isSelected
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-muted-foreground",
                      )}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Resumen numérico del mes seleccionado */}
          {(() => {
            const current = monthlyChartData.stats.find(
              (s) => s.ym === selectedMonth,
            );
            const net = (current?.ingresos ?? 0) - (current?.gastos ?? 0);
            return (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-2xl bg-card p-2.5">
                  <span className="text-[11px] text-muted-foreground">
                    Ingresos ({selectedMonth})
                  </span>
                  <p className="mt-0.5 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    $ {formatWithThousandsDots(current?.ingresos ?? 0)}
                  </p>
                </div>
                <div className="rounded-2xl bg-card p-2.5">
                  <span className="text-[11px] text-muted-foreground">
                    Gastos ({selectedMonth})
                  </span>
                  <p className="mt-0.5 font-mono font-bold text-rose-600 dark:text-rose-400">
                    $ {formatWithThousandsDots(current?.gastos ?? 0)}
                  </p>
                </div>
                <div className="rounded-2xl bg-card p-2.5">
                  <span className="text-[11px] text-muted-foreground">
                    Balance Neto
                  </span>
                  <p
                    className={cn(
                      "mt-0.5 font-mono font-bold",
                      net >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400",
                    )}
                  >
                    {net >= 0 ? "+" : "-"} ${" "}
                    {formatWithThousandsDots(Math.abs(net))}
                  </p>
                </div>
              </div>
            );
          })()}
        </div>

        {/* TARJETA 2: Gráfico de Distribución de Gastos por Categoría en el Mes */}
        <div className="flex flex-col justify-between rounded-3xl border border-border bg-muted/20 p-5">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Gastos por Categoría ({selectedMonth})
                </h3>
                <p className="text-xs text-muted-foreground">
                  En qué se fue el dinero durante el periodo seleccionado
                </p>
              </div>
              <PieChart className="h-4 w-4 text-violet-500" />
            </div>

            {categoryBreakdown.items.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center text-center">
                <p className="text-xs font-semibold text-foreground">
                  Sin gastos registrados en {selectedMonth}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Cuando registres gastos en este mes verás aquí el gráfico de
                  distribución por categoría.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3.5">
                {/* Barra apilada multicolor */}
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-muted">
                  {categoryBreakdown.items.map((cat) => (
                    <div
                      key={cat.categoria}
                      className={cn("h-full transition-all", cat.color)}
                      style={{ width: `${Math.max(4, cat.pct)}%` }}
                      title={`${cat.label}: ${cat.pct}%`}
                    />
                  ))}
                </div>

                {/* Lista detallada de cada categoría */}
                <div className="max-h-44 space-y-2.5 overflow-y-auto pr-1 pt-1">
                  {categoryBreakdown.items.map((cat) => (
                    <div key={cat.categoria} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                          <span
                            className={cn("h-2.5 w-2.5 shrink-0 rounded-full", cat.color)}
                          />
                          <span className="truncate">{cat.label}</span>
                        </span>
                        <span className="shrink-0 font-mono font-semibold text-foreground">
                          $ {formatWithThousandsDots(cat.amount)}{" "}
                          <span className="text-muted-foreground">
                            ({cat.pct}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn("h-full rounded-full", cat.color)}
                          style={{ width: `${cat.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-xs">
            <span className="text-muted-foreground">
              Total gastos analizados:
            </span>
            <span className="font-mono font-bold text-foreground">
              $ {formatWithThousandsDots(categoryBreakdown.totalGastosMes)}
            </span>
          </div>
        </div>
      </div>

      {/* =====================================================================
          MODAL 1 DE FASE 5: BOTÓN DE AJUSTE DE SALDO
         ===================================================================== */}
      <Modal
        open={adjustModalOpen}
        onClose={() => setAdjustModalOpen(false)}
        isDirty={isAdjustFormDirty}
        size="md"
        icon={<Sparkles className="h-5 w-5 text-indigo-500" />}
        title="Ajustar saldo real de una cuenta"
        description="Si olvidaste anotar un gasto pequeño o hay una diferencia con tu banco, escribe el saldo real que tienes hoy y crearemos automáticamente el movimiento de cuadre."
      >
        <form onSubmit={handleSaveAdjust} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Cuenta bancaria o billetera a cuadrar
            </label>
            <SearchableSelect
              options={accountSelectOptions}
              value={adjustForm.cuentaId}
              onChange={(val) => {
                const acc = balances?.accounts.find((a) => a.id === val);
                setAdjustForm((prev) => ({
                  ...prev,
                  cuentaId: val,
                  saldoReal: acc ? acc.saldoActual : "",
                }));
              }}
              searchPlaceholder="Buscar cuenta..."
            />
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Saldo real actual en tu banco / billetera
              </label>
              <CurrencyInput
                value={adjustForm.saldoReal}
                onChange={(val) =>
                  setAdjustForm((prev) => ({ ...prev, saldoReal: val }))
                }
                placeholder="0"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Fecha del ajuste
              </label>
              <DatePicker
                value={adjustForm.fecha}
                onChange={(val) =>
                  setAdjustForm((prev) => ({ ...prev, fecha: val }))
                }
              />
            </div>
          </div>

          {/* Vista previa de la diferencia calculada */}
          {selectedAccountForAdjust && (
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="font-semibold text-foreground">
                  Saldo calculado en la app:
                </span>
                <span className="font-mono font-bold text-foreground">
                  $ {formatWithThousandsDots(selectedAccountForAdjust.saldoActual)}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between border-t border-emerald-500/20 pt-2">
                <span className="font-semibold text-foreground">
                  Movimiento automático a generar:
                </span>
                <span
                  className={cn(
                    "font-mono text-sm font-bold",
                    adjustDiff > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : adjustDiff < 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-muted-foreground",
                  )}
                >
                  {adjustDiff === 0
                    ? "Sin diferencia ($ 0)"
                    : adjustDiff > 0
                      ? `+ $ ${formatWithThousandsDots(adjustDiff)} (Ingreso de ajuste)`
                      : `- $ ${formatWithThousandsDots(Math.abs(adjustDiff))} (Gasto de ajuste)`}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Motivo o nota (opcional)
            </label>
            <Input
              value={adjustForm.nota}
              onChange={(e) =>
                setAdjustForm((prev) => ({ ...prev, nota: e.target.value }))
              }
              placeholder="Ej. Cuadre con extracto bancario..."
            />
          </div>

          {adjustError && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {adjustError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (isAdjustFormDirty) {
                  window.dispatchEvent(
                    new KeyboardEvent("keydown", { key: "Escape" }),
                  );
                } else {
                  setAdjustModalOpen(false);
                }
              }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                adjustForm.saldoReal === "" ||
                adjustDiff === 0 ||
                savingAdjust
              }
            >
              {savingAdjust ? "Aplicando ajuste..." : "Confirmar ajuste de saldo"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL INFORMATIVO PARA INSTALAR LA APP (PWA) */}
      <Modal
        open={pwaInfoOpen}
        onClose={() => setPwaInfoOpen(false)}
        isDirty={false}
        title="Instalar Mis Gastos en tu teléfono o computador"
        description="La aplicación ya cuenta con Manifiesto Web e icono vectorial listos para instalarse como aplicación nativa."
      >
        <div className="space-y-3.5 text-xs leading-relaxed text-muted-foreground">
          <div className="rounded-2xl border border-border bg-muted/40 p-3.5">
            <p className="font-bold text-foreground">
              En Android (Chrome / Edge):
            </p>
            <p className="mt-1">
              Abre el menú de los tres puntos <strong>(⋮)</strong> arriba a la
              derecha y toca <strong>«Instalar aplicación»</strong> o{" "}
              <strong>«Agregar a la pantalla principal»</strong>.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-3.5">
            <p className="font-bold text-foreground">En iPhone / iPad (Safari):</p>
            <p className="mt-1">
              Toca el botón <strong>Compartir</strong> en la barra inferior y
              selecciona <strong>«Agregar a inicio»</strong>.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-3.5">
            <p className="font-bold text-foreground">
              En Computador (Chrome / Edge):
            </p>
            <p className="mt-1">
              Haz clic en el icono de instalación que aparece al lado derecho de
              la barra de direcciones (`localhost:3000`).
            </p>
          </div>

          <div className="flex justify-end pt-2">
            <Button size="sm" onClick={() => setPwaInfoOpen(false)}>
              Entendido
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
