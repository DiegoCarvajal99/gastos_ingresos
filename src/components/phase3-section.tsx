"use client";

import * as React from "react";
import {
  Calculator,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Edit2,
  ExternalLink,
  Eye,
  HandCoins,
  History,
  Landmark,
  Layers,
  Pencil,
  Plus,
  Repeat,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  Users,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CurrencyInput,
  formatWithThousandsDots,
} from "@/components/ui/currency-input";
import { NumberInput } from "@/components/ui/number-input";
import {
  SearchableSelect,
  type SelectOption,
} from "@/components/ui/searchable-select";
import { DatePicker } from "@/components/ui/date-picker";
import { Modal } from "@/components/ui/modal";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { useToast } from "@/components/ui/action-toast";
import { cn } from "@/lib/utils";
import { buildBankSchedule, formatPct } from "@/lib/interest";
import type {
  BalancesSummary,
  ComputedInstallmentPurchase,
  ComputedSubscription,
  InstallmentsMonthlySummary,
} from "@/lib/store";

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const PERIODICIDAD_OPTIONS: SelectOption[] = [
  {
    value: "mensual",
    label: "Mensual",
    description: "Se cobra todos los meses",
    badge: "Cada mes",
    icon: <Repeat className="h-4 w-4" />,
  },
  {
    value: "anual",
    label: "Anual",
    description: "Se cobra una vez al año (se prorratea por mes)",
    badge: "1 vez/año",
    icon: <CalendarClock className="h-4 w-4" />,
  },
];

interface InstallmentFormState {
  id?: string;
  descripcion: string;
  tarjetaId: string;
  montoTotal: number | "";
  cuotas: number | "";
  cuotasPagadas: number | "";
  tasaEfectivaAnual: number | "";
  fechaCompra: string;
  esAvance: boolean;
  costoAvance: number | "";
  cuotaManual: number | "";
  // Toggle: Es mía (true) o Es de un amigo (false)
  esPropia: boolean;
  amigoAsignado: string;
  cuentaDepositoAvanceId: string;
  yaIncluidoEnDeudaInicial: boolean;
}

interface SubscriptionFormState {
  id?: string;
  nombre: string;
  valor: number | "";
  periodicidad: "mensual" | "anual";
  diaCobro: number | "";
  sourceTarget: string; // "card:id" | "acc:id"
  activa: boolean;
}

export interface Phase3SectionProps {
  balances: BalancesSummary | null;
  onDataChange: () => Promise<void>;
  onRequestNewCard: () => void;
}

export function Phase3Section({
  balances,
  onDataChange,
  onRequestNewCard,
}: Phase3SectionProps) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = React.useState<
    "resumen" | "cuotas" | "suscripciones"
  >("cuotas");
  const [monthlySummary, setMonthlySummary] =
    React.useState<InstallmentsMonthlySummary | null>(null);
  const [installments, setInstallments] = React.useState<
    ComputedInstallmentPurchase[]
  >([]);
  const [subscriptions, setSubscriptions] = React.useState<
    ComputedSubscription[]
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  // Modal de Detalle de Compra (cuando el usuario da clic en la fila de la tabla)
  const [detailItem, setDetailItem] =
    React.useState<ComputedInstallmentPurchase | null>(null);

  // Modal de Abono Extraordinario a Capital (Reducción de cuota)
  const [prepayTarget, setPrepayTarget] =
    React.useState<ComputedInstallmentPurchase | null>(null);
  const [prepayForm, setPrepayForm] = React.useState<{
    cuentaId: string;
    monto: number | "";
    fecha: string;
    nota: string;
  }>({
    cuentaId: "",
    monto: "",
    fecha: getTodayISO(),
    nota: "",
  });
  const [prepaySaving, setPrepaySaving] = React.useState(false);
  const [prepayError, setPrepayError] = React.useState<string | null>(null);

  // Modal de Compra a Cuotas
  const [instModalOpen, setInstModalOpen] = React.useState(false);
  const [initialInstForm, setInitialInstForm] =
    React.useState<InstallmentFormState>({
      descripcion: "",
      tarjetaId: "",
      montoTotal: "",
      cuotas: 6,
      cuotasPagadas: 0,
      tasaEfectivaAnual: 0,
      fechaCompra: getTodayISO(),
      esAvance: false,
      costoAvance: "",
      cuotaManual: "",
      esPropia: true,
      amigoAsignado: "",
      cuentaDepositoAvanceId: "",
      yaIncluidoEnDeudaInicial: false,
    });
  const [instForm, setInstForm] =
    React.useState<InstallmentFormState>(initialInstForm);

  // Modal de Suscripción
  const [subModalOpen, setSubModalOpen] = React.useState(false);
  const [deleteDialog, setDeleteDialog] = React.useState<{
    open: boolean;
    title: string;
    description: string;
    highlightLabel?: string;
    highlightValue?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [deletingItem, setDeletingItem] = React.useState(false);
  const [initialSubForm, setInitialSubForm] =
    React.useState<SubscriptionFormState>({
      nombre: "",
      valor: "",
      periodicidad: "mensual",
      diaCobro: 15,
      sourceTarget: "",
      activa: true,
    });
  const [subForm, setSubForm] =
    React.useState<SubscriptionFormState>(initialSubForm);

  const loadPhase3Data = React.useCallback(async () => {
    try {
      const ts = Date.now();
      const [sumRes, instRes, subRes] = await Promise.all([
        fetch(`/api/installments/summary?_t=${ts}`, { cache: "no-store" }),
        fetch(`/api/installments?_t=${ts}`, { cache: "no-store" }),
        fetch(`/api/subscriptions?_t=${ts}`, { cache: "no-store" }),
      ]);
      if (sumRes.ok) {
        setMonthlySummary((await sumRes.json()) as InstallmentsMonthlySummary);
      }
      if (instRes.ok) {
        const data = (await instRes.json()) as {
          installments: ComputedInstallmentPurchase[];
        };
        setInstallments(data.installments);
      }
      if (subRes.ok) {
        const data = (await subRes.json()) as {
          subscriptions: ComputedSubscription[];
        };
        setSubscriptions(data.subscriptions);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadPhase3Data();
  }, [loadPhase3Data, balances]);

  const cardOptions = React.useMemo<SelectOption[]>(() => {
    if (!balances) return [];
    return balances.cards.map((c) => ({
      value: c.id,
      label: c.nombre,
      description: `Cupo disp: $ ${formatWithThousandsDots(c.cupoDisponible)} · Corte día ${c.diaCorte} · Pago día ${c.diaPago}`,
      badge: "Tarjeta",
      icon: <CreditCard className="h-4 w-4" />,
    }));
  }, [balances]);

  const subscriptionSourceOptions = React.useMemo<SelectOption[]>(() => {
    if (!balances) return [];
    const cards: SelectOption[] = balances.cards.map((c) => ({
      value: `card:${c.id}`,
      label: c.nombre,
      description: `Se suma al pago mensual de esta tarjeta (Corte día ${c.diaCorte})`,
      badge: "Tarjeta",
      icon: <CreditCard className="h-4 w-4" />,
    }));
    const accounts: SelectOption[] = balances.accounts.map((a) => ({
      value: `acc:${a.id}`,
      label: a.nombre,
      description: `Débito automático de cuenta ($ ${formatWithThousandsDots(a.saldoActual)})`,
      badge: "Cuenta",
      icon: <CreditCard className="h-4 w-4" />,
    }));
    return [...cards, ...accounts];
  }, [balances]);

  const bankAccountSimpleOptions = React.useMemo<SelectOption[]>(() => {
    if (!balances) return [];
    return balances.accounts
      .filter((a) => a.tipo !== "efectivo")
      .map((a) => ({
        value: a.id,
        label: a.nombre,
        description: `Saldo actual: $ ${formatWithThousandsDots(a.saldoActual)}`,
        badge: "Cuenta",
        icon: <Landmark className="h-4 w-4" />,
      }));
  }, [balances]);

  const prepayAccountOptions = React.useMemo<SelectOption[]>(() => {
    if (!balances) return [];
    const montoNum = Number(prepayForm.monto || 0);
    return balances.accounts
      .filter((a) => a.tipo !== "efectivo")
      .map((a) => {
        const insufficient = montoNum > 0 && a.saldoActual < montoNum;
        return {
          value: a.id,
          label: a.nombre,
          description: insufficient
            ? `Saldo insuficiente ($ ${formatWithThousandsDots(a.saldoActual)})`
            : `Disponible: $ ${formatWithThousandsDots(a.saldoActual)}`,
          badge: insufficient ? "Insuficiente" : "Cuenta",
          icon: <Landmark className="h-4 w-4" />,
          disabled: insufficient,
        };
      });
  }, [balances, prepayForm.monto]);

  const prepayLivePreview = React.useMemo(() => {
    if (!prepayTarget) return null;
    const montoNum = Number(prepayForm.monto || 0);
    const saldoAntes = prepayTarget.saldoCapitalEstimado;
    const cuotaAntes = prepayTarget.cuotaMensualEfectiva;
    const mesesRestantes = prepayTarget.cuotasRestantes;
    if (montoNum <= 0 || saldoAntes <= 0) {
      return {
        saldoAntes,
        saldoDespues: saldoAntes,
        cuotaAntes,
        cuotaDespues: cuotaAntes,
        ahorroMensual: 0,
        mesesRestantes,
        liquidaTotal: false,
      };
    }
    const abonoValido = Math.min(montoNum, saldoAntes);
    const saldoDespues = Math.max(0, saldoAntes - abonoValido);
    if (saldoDespues <= 0) {
      return {
        saldoAntes,
        saldoDespues: 0,
        cuotaAntes,
        cuotaDespues: 0,
        ahorroMensual: cuotaAntes,
        mesesRestantes: 0,
        liquidaTotal: true,
      };
    }
    const cardObj = balances?.cards.find((c) => c.id === prepayTarget.tarjetaId);
    const comision =
      prepayTarget.esAvance || prepayTarget.costoAvance != null
        ? (prepayTarget.costoAvance ?? cardObj?.costoAvance ?? 0)
        : 0;
    const nextSchedule = buildBankSchedule(
      prepayTarget.montoTotal,
      prepayTarget.cuotas,
      prepayTarget.tasaEfectivaAnual,
      prepayTarget.fechaCompra,
      cardObj?.diaCorte ?? null,
      comision,
      [
        ...(prepayTarget.abonosCapital ?? []),
        {
          monto: abonoValido,
          cuotaDespuesDe: prepayTarget.cuotasPagadas,
          fecha: prepayForm.fecha,
        },
      ],
    );
    const nextRow =
      nextSchedule.plan[
        Math.min(prepayTarget.cuotasPagadas, Math.max(0, nextSchedule.plan.length - 1))
      ];
    const cuotaDespues = nextRow?.cuota ?? 0;
    return {
      saldoAntes,
      saldoDespues,
      cuotaAntes,
      cuotaDespues,
      ahorroMensual: Math.max(0, cuotaAntes - cuotaDespues),
      mesesRestantes,
      liquidaTotal: false,
    };
  }, [prepayTarget, prepayForm.monto, prepayForm.fecha, balances]);

  function openPrepayModal(item: ComputedInstallmentPurchase) {
    setPrepayError(null);
    const bankAccs = (balances?.accounts ?? []).filter((a) => a.tipo !== "efectivo");
    setPrepayTarget(item);
    setPrepayForm({
      cuentaId: bankAccs[0]?.id ?? "",
      monto: "",
      fecha: getTodayISO(),
      nota: "",
    });
  }

  async function handleSavePrepay(e: React.FormEvent) {
    e.preventDefault();
    if (!prepayTarget || prepaySaving) return;

    const montoNum = Number(prepayForm.monto || 0);
    if (!prepayForm.cuentaId) {
      setPrepayError("Selecciona la cuenta bancaria desde donde realizas el abono.");
      return;
    }
    if (montoNum <= 0) {
      setPrepayError("Ingresa un valor de abono a capital mayor a 0.");
      return;
    }
    if (montoNum > prepayTarget.saldoCapitalEstimado) {
      setPrepayError(
        `El abono supera el saldo capital pendiente ($ ${formatWithThousandsDots(prepayTarget.saldoCapitalEstimado)}).`,
      );
      return;
    }
    const chosenAcc = balances?.accounts.find((a) => a.id === prepayForm.cuentaId);
    if (chosenAcc && chosenAcc.saldoActual < montoNum) {
      setPrepayError(
        `Saldo insuficiente en ${chosenAcc.nombre} (disponible: $ ${formatWithThousandsDots(chosenAcc.saldoActual)}).`,
      );
      return;
    }

    setPrepaySaving(true);
    setPrepayError(null);
    showToast("saving", "Aplicando abono a capital...");

    try {
      const res = await fetch(`/api/installments/${prepayTarget.id}/prepay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cuentaId: prepayForm.cuentaId,
          monto: montoNum,
          fecha: prepayForm.fecha,
          nota: prepayForm.nota.trim() || null,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        const msg = err?.error ?? "No se pudo aplicar el abono a capital";
        setPrepayError(msg);
        showToast("error", msg);
        return;
      }

      const desc = prepayTarget.descripcion;
      setPrepayTarget(null);
      showToast(
        "saved",
        `¡Abono a capital de $ ${formatWithThousandsDots(montoNum)} aplicado a ${desc}!`,
      );
      await Promise.all([loadPhase3Data(), onDataChange()]);
    } catch {
      setPrepayError("Error de conexión al registrar el abono a capital.");
      showToast("error", "Error de conexión");
    } finally {
      setPrepaySaving(false);
    }
  }

  const isInstFormDirty = React.useMemo(() => {
    return (
      instForm.descripcion.trim() !== initialInstForm.descripcion.trim() ||
      instForm.tarjetaId !== initialInstForm.tarjetaId ||
      instForm.montoTotal !== initialInstForm.montoTotal ||
      instForm.cuotas !== initialInstForm.cuotas ||
      instForm.cuotasPagadas !== initialInstForm.cuotasPagadas ||
      instForm.tasaEfectivaAnual !== initialInstForm.tasaEfectivaAnual ||
      instForm.fechaCompra !== initialInstForm.fechaCompra ||
      instForm.esAvance !== initialInstForm.esAvance ||
      instForm.costoAvance !== initialInstForm.costoAvance ||
      instForm.cuotaManual !== initialInstForm.cuotaManual ||
      instForm.esPropia !== initialInstForm.esPropia ||
      instForm.amigoAsignado.trim() !== initialInstForm.amigoAsignado.trim()
    );
  }, [instForm, initialInstForm]);

  const isSubFormDirty = React.useMemo(() => {
    return (
      subForm.nombre.trim() !== initialSubForm.nombre.trim() ||
      subForm.valor !== initialSubForm.valor ||
      subForm.periodicidad !== initialSubForm.periodicidad ||
      subForm.diaCobro !== initialSubForm.diaCobro ||
      subForm.sourceTarget !== initialSubForm.sourceTarget ||
      subForm.activa !== initialSubForm.activa
    );
  }, [subForm, initialSubForm]);

  // Previsualización en vivo con cálculo bancario por días
  const livePreview = React.useMemo(() => {
    const monto = Number(instForm.montoTotal || 0);
    const n = Number(instForm.cuotas || 1);
    const ea = Number(instForm.tasaEfectivaAnual || 0);
    const pagadas = Number(instForm.cuotasPagadas || 0);
    const targetCard = balances?.cards.find((c) => c.id === instForm.tarjetaId);
    const diaCorte = targetCard?.diaCorte ?? null;
    const comision = instForm.esAvance
      ? instForm.costoAvance !== ""
        ? Number(instForm.costoAvance)
        : targetCard?.costoAvance ?? 0
      : 0;

    const sched = buildBankSchedule(
      monto,
      n,
      ea,
      instForm.fechaCompra,
      diaCorte,
      comision,
    );
    const restantes = Math.max(0, n - pagadas);
    const actual =
      sched.plan[Math.min(pagadas, Math.max(0, sched.plan.length - 1))] ?? null;
    const cuotaCalculada = restantes > 0 && actual ? actual.cuota : 0;
    const efectiva =
      instForm.cuotaManual && Number(instForm.cuotaManual) > 0
        ? Number(instForm.cuotaManual)
        : cuotaCalculada;
    return {
      tasaMensualPct: sched.tasaMensualPct,
      cuotaCalculada,
      efectiva,
      restantes,
      actual: restantes > 0 ? actual : null,
      totalInteresesEstimado: sched.totalIntereses,
    };
  }, [
    instForm.montoTotal,
    instForm.cuotas,
    instForm.tasaEfectivaAnual,
    instForm.cuotasPagadas,
    instForm.cuotaManual,
    instForm.fechaCompra,
    instForm.esAvance,
    instForm.costoAvance,
    instForm.tarjetaId,
    balances,
  ]);

  function openNewInstallmentModal(preselectedCardId?: string) {
    setFormError(null);
    const defaultCardId = preselectedCardId ?? balances?.cards[0]?.id ?? "";
    const defaultCard = balances?.cards.find((c) => c.id === defaultCardId);
    const firstBankAcc =
      balances?.accounts.find((a) => a.tipo !== "efectivo")?.id ?? "";
    const clean: InstallmentFormState = {
      descripcion: "",
      tarjetaId: defaultCardId,
      montoTotal: "",
      cuotas: 6,
      cuotasPagadas: 0,
      tasaEfectivaAnual: 0,
      fechaCompra: getTodayISO(),
      esAvance: false,
      costoAvance: "",
      cuotaManual: "",
      esPropia: true,
      amigoAsignado: "",
      cuentaDepositoAvanceId: defaultCard?.cuentaAsociadaId ?? firstBankAcc,
      yaIncluidoEnDeudaInicial: false,
    };
    setInitialInstForm(clean);
    setInstForm(clean);
    setInstModalOpen(true);
  }

  function openEditInstallmentModal(item: ComputedInstallmentPurchase) {
    setFormError(null);
    const state: InstallmentFormState = {
      id: item.id,
      descripcion: item.descripcion,
      tarjetaId: item.tarjetaId,
      montoTotal: item.montoTotal,
      cuotas: item.cuotas,
      cuotasPagadas: item.cuotasPagadas,
      tasaEfectivaAnual: item.tasaEfectivaAnual,
      fechaCompra: item.fechaCompra,
      esAvance: item.esAvance ?? false,
      costoAvance: item.costoAvance ?? "",
      cuotaManual: item.cuotaManual ?? "",
      esPropia: true,
      amigoAsignado: "",
      cuentaDepositoAvanceId: "",
      yaIncluidoEnDeudaInicial: false,
    };
    setInitialInstForm(state);
    setInstForm(state);
    setInstModalOpen(true);
  }

  async function handleSaveInstallment(e: React.FormEvent) {
    e.preventDefault();
    if (
      !instForm.descripcion.trim() ||
      !instForm.tarjetaId ||
      !instForm.montoTotal ||
      instForm.montoTotal <= 0 ||
      saving
    ) {
      return;
    }

    if (!instForm.esPropia && !instForm.amigoAsignado.trim()) {
      setFormError("Por favor ingresa o selecciona el nombre del amigo.");
      return;
    }

    const targetCard = balances?.cards.find((c) => c.id === instForm.tarjetaId);
    const advanceDepositAccId =
      instForm.cuentaDepositoAvanceId || targetCard?.cuentaAsociadaId || "";
    const comisionVal =
      instForm.esAvance && instForm.costoAvance !== ""
        ? Number(instForm.costoAvance)
        : instForm.esAvance
          ? (targetCard?.costoAvance ?? null)
          : null;

    if (
      !instForm.id &&
      instForm.esAvance &&
      !instForm.yaIncluidoEnDeudaInicial &&
      !advanceDepositAccId
    ) {
      setFormError(
        "Selecciona la cuenta bancaria donde se deposita el avance (o enlaza una cuenta a esta tarjeta).",
      );
      return;
    }

    setSaving(true);
    setFormError(null);
    showToast(instForm.id ? "editing" : "saving");

    try {
      const url = instForm.id
        ? `/api/installments/${instForm.id}`
        : "/api/installments";
      const method = instForm.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          descripcion: instForm.descripcion.trim(),
          tarjetaId: instForm.tarjetaId,
          montoTotal: Number(instForm.montoTotal),
          cuotas: Number(instForm.cuotas || 1),
          cuotasPagadas: Number(instForm.cuotasPagadas || 0),
          tasaEfectivaAnual: Number(instForm.tasaEfectivaAnual || 0),
          fechaCompra: instForm.fechaCompra,
          esAvance: instForm.esAvance,
          costoAvance: comisionVal,
          cuotaManual:
            instForm.cuotaManual && Number(instForm.cuotaManual) > 0
              ? Number(instForm.cuotaManual)
              : null,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setFormError(err?.error ?? "No se pudo guardar la compra a cuotas");
        showToast("error", err?.error ?? "Error al guardar");
        return;
      }

      const resData = (await res.json().catch(() => null)) as {
        installment?: ComputedInstallmentPurchase;
      } | null;

      if (!instForm.id) {
        // 1. Si se marcó que es de un amigo, crear simultáneamente la cuenta por cobrar enlazada
        if (!instForm.esPropia && instForm.amigoAsignado.trim() && resData?.installment?.id) {
          await fetch("/api/receivables", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              amigo: instForm.amigoAsignado.trim(),
              concepto: instForm.descripcion.trim(),
              compraAsociadaId: resData.installment.id,
              montoCobrar: Number(instForm.montoTotal),
              cuotasAcordadas: Number(instForm.cuotas || 1),
              tasaEfectivaAnual: Number(instForm.tasaEfectivaAnual || 0),
              fechaPrestamo: instForm.fechaCompra,
              nota: `${instForm.esAvance ? "Avance" : "Compra"} enlazada a ${targetCard?.nombre ?? "tarjeta"}`,
            }),
          });
        }

        // 2. Crear el gasto en la tarjeta de crédito para descontar el cupo disponible y sumar a la deuda
        await fetch("/api/transactions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tipo: "gasto",
            monto: Number(instForm.montoTotal),
            fecha: instForm.fechaCompra,
            tarjetaId: instForm.tarjetaId,
            cuentaId: null,
            bolsilloId: null,
            cuentaDestinoId: null,
            categoria: instForm.esAvance ? "avances" : "otros",
            nota: instForm.descripcion.trim(),
            textoOriginal: null,
            yaIncluidoEnDeudaInicial: instForm.yaIncluidoEnDeudaInicial,
          }),
        });

        // 3. Si es un avance nuevo: sumar comisión a la tarjeta (si aplica) y depositar el avance a la cuenta bancaria asociada
        if (instForm.esAvance && !instForm.yaIncluidoEnDeudaInicial) {
          if (comisionVal && comisionVal > 0) {
            await fetch("/api/transactions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                tipo: "gasto",
                monto: comisionVal,
                fecha: instForm.fechaCompra,
                tarjetaId: instForm.tarjetaId,
                cuentaId: null,
                bolsilloId: null,
                cuentaDestinoId: null,
                categoria: "comision_avance",
                nota: `Comisión avance ${targetCard?.nombre ?? "tarjeta"}: ${instForm.descripcion.trim()}`,
                textoOriginal: null,
                yaIncluidoEnDeudaInicial: false,
              }),
            });
          }

          if (advanceDepositAccId) {
            await fetch("/api/transactions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                tipo: "ingreso",
                monto: Number(instForm.montoTotal),
                fecha: instForm.fechaCompra,
                cuentaId: advanceDepositAccId,
                tarjetaId: null,
                bolsilloId: null,
                cuentaDestinoId: null,
                categoria: "avance_tarjeta",
                nota: `Depósito avance ${targetCard?.nombre ?? "tarjeta"}: ${instForm.descripcion.trim()}`,
                textoOriginal: null,
              }),
            });
          }
        }
      }

      setInstModalOpen(false);
      const depositAccName = balances?.accounts.find(
        (a) => a.id === advanceDepositAccId,
      )?.nombre;
      showToast(
        instForm.id ? "editing" : "saved",
        !instForm.id && instForm.esAvance && !instForm.yaIncluidoEnDeudaInicial && depositAccName
          ? `¡Avance registrado! Cupo descontado y +$ ${formatWithThousandsDots(Number(instForm.montoTotal))} sumados a ${depositAccName}.`
          : !instForm.id && !instForm.esPropia
            ? `¡Compra registrada en tarjeta y asignada a ${instForm.amigoAsignado.trim()}!`
            : undefined,
      );
      await Promise.all([loadPhase3Data(), onDataChange()]);
    } catch {
      setFormError("Error de conexión al guardar la compra");
      showToast("error");
    } finally {
      setSaving(false);
    }
  }

  async function handleAdvancePaidInstallment(item: ComputedInstallmentPurchase) {
    if (item.cuotasPagadas >= item.cuotas) return;
    const nextPagadas = item.cuotasPagadas + 1;
    showToast("editing", `Marcada cuota ${nextPagadas} de ${item.cuotas}`);
    await fetch(`/api/installments/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        descripcion: item.descripcion,
        tarjetaId: item.tarjetaId,
        montoTotal: item.montoTotal,
        cuotas: item.cuotas,
        cuotasPagadas: nextPagadas,
        tasaEfectivaAnual: item.tasaEfectivaAnual,
        fechaCompra: item.fechaCompra,
        esAvance: item.esAvance ?? false,
        costoAvance: item.costoAvance ?? null,
        cuotaManual: item.cuotaManual ?? null,
      }),
    });
    await Promise.all([loadPhase3Data(), onDataChange()]);
  }

  function handleDeleteInstallment(id: string) {
    const item = installments.find((i) => i.id === id);
    setDeleteDialog({
      open: true,
      title: "Eliminar compra a cuotas",
      description:
        "¿Seguro que deseas eliminar esta compra a cuotas? Dejará de calcularse en el resumen mensual de tu tarjeta.",
      highlightLabel: item?.descripcion ?? "Compra a cuotas",
      highlightValue: item
        ? `$ ${formatWithThousandsDots(item.montoTotal)}`
        : undefined,
      onConfirm: async () => {
        showToast("deleted");
        setInstallments((prev) => prev.filter((it) => it.id !== id));
        if (detailItem?.id === id) setDetailItem(null);
        await fetch(`/api/installments/${id}`, { method: "DELETE" });
        await Promise.all([loadPhase3Data(), onDataChange()]);
      },
    });
  }

  function openNewSubscriptionModal(preselectedCardId?: string) {
    setFormError(null);
    const defaultTarget = preselectedCardId
      ? `card:${preselectedCardId}`
      : balances?.cards[0]?.id
        ? `card:${balances.cards[0].id}`
        : "";
    const clean: SubscriptionFormState = {
      nombre: "",
      valor: "",
      periodicidad: "mensual",
      diaCobro: 15,
      sourceTarget: defaultTarget,
      activa: true,
    };
    setInitialSubForm(clean);
    setSubForm(clean);
    setSubModalOpen(true);
  }

  function openEditSubscriptionModal(sub: ComputedSubscription) {
    setFormError(null);
    const target = sub.tarjetaId
      ? `card:${sub.tarjetaId}`
      : sub.cuentaId
        ? `acc:${sub.cuentaId}`
        : "";
    const state: SubscriptionFormState = {
      id: sub.id,
      nombre: sub.nombre,
      valor: sub.valor,
      periodicidad: sub.periodicidad,
      diaCobro: sub.diaCobro,
      sourceTarget: target,
      activa: sub.activa,
    };
    setInitialSubForm(state);
    setSubForm(state);
    setSubModalOpen(true);
  }

  async function handleSaveSubscription(e: React.FormEvent) {
    e.preventDefault();
    if (
      !subForm.nombre.trim() ||
      !subForm.valor ||
      subForm.valor <= 0 ||
      saving
    ) {
      return;
    }
    setSaving(true);
    setFormError(null);
    showToast(subForm.id ? "editing" : "saving");

    let tarjetaId: string | null = null;
    let cuentaId: string | null = null;
    if (subForm.sourceTarget.startsWith("card:")) {
      tarjetaId = subForm.sourceTarget.slice(5);
    } else if (subForm.sourceTarget.startsWith("acc:")) {
      cuentaId = subForm.sourceTarget.slice(4);
    }

    try {
      const url = subForm.id
        ? `/api/subscriptions/${subForm.id}`
        : "/api/subscriptions";
      const method = subForm.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: subForm.nombre.trim(),
          valor: Number(subForm.valor),
          periodicidad: subForm.periodicidad,
          diaCobro: Number(subForm.diaCobro || 15),
          tarjetaId,
          cuentaId,
          activa: subForm.activa,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setFormError(err?.error ?? "No se pudo guardar la suscripción");
        showToast("error");
        return;
      }

      setSubModalOpen(false);
      showToast(subForm.id ? "editing" : "saved");
      await loadPhase3Data();
    } catch {
      setFormError("Error de conexión al guardar la suscripción");
      showToast("error");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleSubscriptionActive(sub: ComputedSubscription) {
    showToast("editing", sub.activa ? "Suscripción pausada" : "Suscripción activada");
    await fetch(`/api/subscriptions/${sub.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre: sub.nombre,
        valor: sub.valor,
        periodicidad: sub.periodicidad,
        diaCobro: sub.diaCobro,
        tarjetaId: sub.tarjetaId ?? null,
        cuentaId: sub.cuentaId ?? null,
        activa: !sub.activa,
      }),
    });
    await loadPhase3Data();
  }

  function handleDeleteSubscription(id: string) {
    const sub = subscriptions.find((s) => s.id === id);
    setDeleteDialog({
      open: true,
      title: "Eliminar suscripción",
      description:
        "¿Seguro que deseas eliminar esta suscripción recurrente? Ya no aparecerá en tus cobros mensuales.",
      highlightLabel: sub?.nombre ?? "Suscripción",
      highlightValue:
        sub && sub.valor > 0
          ? `$ ${formatWithThousandsDots(sub.valor)}`
          : undefined,
      onConfirm: async () => {
        showToast("deleted");
        setSubscriptions((prev) => prev.filter((s) => s.id !== id));
        await fetch(`/api/subscriptions/${id}`, { method: "DELETE" });
        await loadPhase3Data();
      },
    });
  }

  const hasCards = (balances?.cards.length ?? 0) > 0;

  return (
    <section className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs transition-all duration-200">
      {/* Cabecera limpia y compacta */}
      <div className="flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            <ShoppingBag className="h-3 w-3" />
            Control de Cuotas y Amortización
          </span>
          <h2 className="mt-1.5 text-lg font-bold tracking-tight text-foreground">
            Compras a Cuotas y Suscripciones de Tarjeta
          </h2>
          <p className="text-xs text-muted-foreground">
            Liquidación bancaria por días, abono de capital y cálculo exacto de extracto.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasCards ? (
            <>
              <Button
                size="sm"
                onClick={() => openNewInstallmentModal()}
                className="rounded-xl"
              >
                <Plus className="h-4 w-4" />
                Nueva compra a cuotas
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openNewSubscriptionModal()}
                className="rounded-xl"
              >
                <Repeat className="h-3.5 w-3.5 text-indigo-500" />
                + Suscripción
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={onRequestNewCard} className="rounded-xl">
              <CreditCard className="h-4 w-4" />
              Crear primera tarjeta
            </Button>
          )}
        </div>
      </div>

      {/* Tabs superiores */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-muted/60 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("cuotas")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
              activeTab === "cuotas"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Tabla de Compras a Cuotas</span>
            <span className="rounded-full bg-amber-500/15 px-1.5 py-0.2 text-[10px] font-bold text-amber-600 dark:text-amber-400">
              {installments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("suscripciones")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
              activeTab === "suscripciones"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Repeat className="h-3.5 w-3.5" />
            <span>Suscripciones Recurrentes</span>
            <span className="rounded-full bg-muted px-1.5 py-0.2 text-[10px] text-muted-foreground">
              {subscriptions.length}
            </span>
          </button>
        </div>

        {/* Resumen rápido total */}
        <div className="flex items-center gap-2 rounded-2xl border border-amber-500/20 bg-amber-500/5 px-3.5 py-1.5 text-xs">
          <span className="text-muted-foreground">Total cuotas este mes:</span>
          <span className="font-mono text-sm font-bold text-amber-600 dark:text-amber-400">
            $ {formatWithThousandsDots(monthlySummary?.totalGeneralTarjetasMes ?? 0)}
          </span>
        </div>
      </div>

      {/* =====================================================================
          TABLA ELEGANTE DE COMPRAS A CUOTAS (Reemplaza las cards grandes)
         ===================================================================== */}
      {activeTab === "cuotas" && (
        <div className="mt-5">
          {loading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Cargando compras a cuotas...
            </div>
          ) : installments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-8 text-center">
              <ShoppingBag className="mx-auto h-8 w-8 text-muted-foreground/40" />
              <p className="mt-2 text-sm font-semibold text-foreground">
                No tienes compras a cuotas registradas
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Registra compras a más de 1 cuota para calcular intereses y liquidaciones mes a mes.
              </p>
              {hasCards && (
                <Button
                  size="sm"
                  onClick={() => openNewInstallmentModal()}
                  className="mt-4 rounded-xl"
                >
                  + Registrar primera compra
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border/80 bg-muted/50 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      <th className="px-4 py-3">Descripción / Fecha</th>
                      <th className="px-4 py-3">Tarjeta</th>
                      <th className="px-4 py-3 text-right">Monto Total</th>
                      <th className="px-4 py-3 text-center">Progreso</th>
                      <th className="px-4 py-3 text-right">Cuota Actual</th>
                      <th className="px-4 py-3 text-right">Saldo Capital</th>
                      <th className="px-4 py-3 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {installments.map((item) => {
                      const progressPct = Math.min(
                        100,
                        Math.round((item.cuotasPagadas / item.cuotas) * 100),
                      );
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setDetailItem(item)}
                          className={cn(
                            "group cursor-pointer transition-colors hover:bg-muted/40",
                            !item.activa && "opacity-60 bg-emerald-500/5",
                          )}
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-foreground group-hover:text-amber-500 transition-colors">
                                {item.descripcion}
                              </span>
                              {item.esAvance && (
                                <span className="rounded bg-amber-500/15 px-1.5 py-0.2 text-[9px] font-bold text-amber-700 dark:text-amber-300">
                                  AVANCE
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                              {item.fechaCompra}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                            <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground">
                              {item.tarjetaNombre}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 font-mono text-right font-semibold text-foreground whitespace-nowrap">
                            $ {formatWithThousandsDots(item.montoTotal)}
                          </td>

                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <div className="inline-flex flex-col items-center gap-1">
                              <span className="font-medium text-[11px] text-foreground">
                                {item.cuotasPagadas} / {item.cuotas} pagas
                              </span>
                              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-emerald-500 transition-all"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <span className="font-mono font-bold text-foreground">
                              $ {formatWithThousandsDots(item.cuotaMensualEfectiva)}
                            </span>
                            {item.cuotaManual && (
                              <p className="text-[10px] text-indigo-500">
                                (Extracto fijo)
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-3.5 font-mono text-right text-muted-foreground whitespace-nowrap">
                            <span>$ {formatWithThousandsDots(item.saldoCapitalEstimado)}</span>
                            {item.totalAbonadoCapital > 0 && (
                              <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                -$ {formatWithThousandsDots(item.totalAbonadoCapital)} capital
                              </p>
                            )}
                          </td>

                          <td
                            className="px-4 py-3.5 text-center whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-center gap-1">
                              {item.activa && (
                                <button
                                  type="button"
                                  onClick={() => openPrepayModal(item)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
                                  title="Abonar a capital (reducción de cuota)"
                                >
                                  <HandCoins className="h-3.5 w-3.5" />
                                  <span>Abonar</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDetailItem(item)}
                                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                                title="Ver detalles y amortización"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditInstallmentModal(item)}
                                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                                title="Editar compra"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {item.activa && (
                                <button
                                  type="button"
                                  onClick={() => void handleAdvancePaidInstallment(item)}
                                  className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
                                  title="Marcar +1 cuota pagada"
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleDeleteInstallment(item.id)}
                                className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                                title="Eliminar compra"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TABLA DE SUSCRIPCIONES
         ===================================================================== */}
      {activeTab === "suscripciones" && (
        <div className="mt-5">
          {subscriptions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-8 text-center">
              <Repeat className="mx-auto h-8 w-8 text-muted-foreground/40" />
              <p className="mt-2 text-sm font-semibold text-foreground">
                No tienes suscripciones registradas
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Agrega Netflix, Spotify, iCloud u otros servicios automáticos.
              </p>
              <Button
                size="sm"
                onClick={() => openNewSubscriptionModal()}
                className="mt-4 rounded-xl"
              >
                + Nueva suscripción
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-border/80 bg-muted/50 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      <th className="px-4 py-3">Nombre</th>
                      <th className="px-4 py-3">Medio de cobro</th>
                      <th className="px-4 py-3 text-center">Día cobro</th>
                      <th className="px-4 py-3 text-right">Valor mensual</th>
                      <th className="px-4 py-3 text-center">Estado</th>
                      <th className="px-4 py-3 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {subscriptions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-muted/40 transition-colors">
                        <td className="px-4 py-3.5 font-semibold text-foreground whitespace-nowrap">
                          {sub.nombre}
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                          {sub.medioPagoNombre}
                        </td>
                        <td className="px-4 py-3.5 text-center text-muted-foreground font-mono whitespace-nowrap">
                          Día {sub.diaCobro}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-right font-bold text-foreground whitespace-nowrap">
                          $ {formatWithThousandsDots(sub.costoMensualEquivalente)}
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void handleToggleSubscriptionActive(sub)}
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer transition-all",
                              sub.activa
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            {sub.activa ? "Activa" : "Pausada"}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditSubscriptionModal(sub)}
                              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteSubscription(sub.id)}
                              className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          MODAL DETALLE DE LA COMPRA (Al dar clic en la fila de la tabla)
         ===================================================================== */}
      {detailItem && (
        <Modal
          open={Boolean(detailItem)}
          onClose={() => setDetailItem(null)}
          size="xl"
          icon={<Calculator className="h-5 w-5 text-amber-500" />}
          title={`Detalle: ${detailItem.descripcion}`}
          description={`Compra con ${detailItem.tarjetaNombre} · ${detailItem.fechaCompra}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-muted/40 p-3.5 sm:grid-cols-4">
              <div>
                <span className="text-muted-foreground text-[11px]">Monto Original:</span>
                <p className="font-mono text-sm font-bold text-foreground">
                  $ {formatWithThousandsDots(detailItem.montoTotal)}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground text-[11px]">Cuotas:</span>
                <p className="font-mono text-sm font-bold text-foreground">
                  {detailItem.cuotasPagadas} / {detailItem.cuotas}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground text-[11px]">Tasa E.A:</span>
                <p className="font-mono text-sm font-bold text-foreground">
                  {formatPct(detailItem.tasaEfectivaAnual)}% EA
                </p>
              </div>
              <div>
                <span className="text-muted-foreground text-[11px]">Saldo Capital:</span>
                <p className="font-mono text-sm font-bold text-foreground">
                  $ {formatWithThousandsDots(detailItem.saldoCapitalEstimado)}
                </p>
              </div>
            </div>

            {/* Historial de Abonos Extraordinarios a Capital */}
            {detailItem.abonosCapital && detailItem.abonosCapital.length > 0 && (
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <HandCoins className="h-3.5 w-3.5" />
                  Abonos a capital realizados ({detailItem.abonosCapital.length}) · Reducción de cuota
                </p>
                <div className="space-y-1.5">
                  {detailItem.abonosCapital.map((ab) => (
                    <div
                      key={ab.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card/80 px-3 py-1.5 border border-border/60 text-[11px]"
                    >
                      <span className="text-muted-foreground">
                        <strong className="text-foreground">{ab.fecha}</strong> · después de cuota {ab.cuotaDespuesDe}
                        {ab.cuentaNombre ? ` · desde ${ab.cuentaNombre}` : ""}
                        {ab.nota ? ` · ${ab.nota}` : ""}
                      </span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        -$ {formatWithThousandsDots(ab.monto)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Plan de cuotas bancario */}
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Plan de Pagos y Amortización
              </p>
              <div className="max-h-60 overflow-x-auto overflow-y-auto rounded-xl border border-border">
                <table className="w-full min-w-[460px] text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-border/70 bg-muted/60 text-muted-foreground">
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Corte</th>
                      <th className="px-3 py-2 text-right">Capital</th>
                      <th className="px-3 py-2 text-right">Interés</th>
                      <th className="px-3 py-2 text-right">Cuota</th>
                      <th className="px-3 py-2 text-right">Saldo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {detailItem.plan.map((row) => {
                      const isCurrent = row.numero === detailItem.cuotasPagadas + 1;
                      const isPast = row.numero <= detailItem.cuotasPagadas;
                      return (
                        <tr
                          key={row.numero}
                          className={cn(
                            isCurrent && "bg-amber-500/10 font-semibold",
                            isPast && "text-muted-foreground/60 bg-muted/20",
                          )}
                        >
                          <td className="px-3 py-2 font-mono">
                            {row.numero} {isPast && "✓"} {isCurrent && "👉"}
                            {row.abonoCapitalPrevio ? (
                              <span className="ml-1 rounded bg-emerald-500/15 px-1 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                -${formatWithThousandsDots(row.abonoCapitalPrevio)}
                              </span>
                            ) : null}
                          </td>
                          <td className="px-3 py-2">{row.fechaCorte}</td>
                          <td className="px-3 py-2 font-mono text-right">
                            $ {formatWithThousandsDots(row.capital)}
                          </td>
                          <td className="px-3 py-2 font-mono text-right">
                            $ {formatWithThousandsDots(row.interes)}
                          </td>
                          <td className="px-3 py-2 font-mono text-right font-bold text-foreground">
                            $ {formatWithThousandsDots(row.cuota)}
                          </td>
                          <td className="px-3 py-2 font-mono text-right text-muted-foreground">
                            $ {formatWithThousandsDots(row.saldo)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-border">
              {detailItem.activa && (
                <Button
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white"
                  onClick={() => {
                    const it = detailItem;
                    setDetailItem(null);
                    openPrepayModal(it);
                  }}
                >
                  <HandCoins className="h-3.5 w-3.5" /> Abonar a capital
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const it = detailItem;
                  setDetailItem(null);
                  openEditInstallmentModal(it);
                }}
              >
                <Pencil className="h-3.5 w-3.5" /> Editar compra
              </Button>
              <Button size="sm" onClick={() => setDetailItem(null)}>
                Cerrar
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* =====================================================================
          MODAL CREAR / EDITAR COMPRA A CUOTAS (Con Switch: ¿Mía o de un amigo?)
         ===================================================================== */}
      <Modal
        open={instModalOpen}
        onClose={() => setInstModalOpen(false)}
        isDirty={isInstFormDirty}
        size="lg"
        icon={<CreditCard className="h-5 w-5 text-amber-500" />}
        title={instForm.id ? "Editar compra a cuotas" : "Nueva compra a cuotas"}
        description="Liquidación bancaria real sobre saldo pendiente."
      >
        <form onSubmit={handleSaveInstallment} className="space-y-4">
          {/* SWITCH UX SR: ¿Compra Mía o de un Amigo? */}
          {!instForm.id && (
            <div className="flex items-center justify-between rounded-2xl border border-border/80 bg-muted/40 p-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-xl transition-colors",
                    instForm.esPropia
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-teal-500/15 text-teal-600 dark:text-teal-400",
                  )}
                >
                  {instForm.esPropia ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Users className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <span className="text-xs font-bold text-foreground">
                    {instForm.esPropia
                      ? "Compra personal (Mía)"
                      : "Compra para un Amigo (Cobro)"}
                  </span>
                  <p className="text-[11px] text-muted-foreground">
                    {instForm.esPropia
                      ? "Se suma a tus gastos y tus cuotas personales"
                      : "Crea automáticamente la cuenta por cobrar al amigo"}
                  </p>
                </div>
              </div>

              {/* Toggle switch visual */}
              <button
                type="button"
                onClick={() =>
                  setInstForm((prev) => ({ ...prev, esPropia: !prev.esPropia }))
                }
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus:outline-none",
                  instForm.esPropia ? "bg-emerald-500" : "bg-teal-500",
                )}
                role="switch"
                aria-checked={instForm.esPropia}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform duration-200",
                    instForm.esPropia ? "translate-x-6" : "translate-x-1",
                  )}
                />
              </button>
            </div>
          )}

          {/* Si es de un amigo, campo para escribir o elegir amigo directamente */}
          {!instForm.id && !instForm.esPropia && (
            <div className="space-y-1 rounded-2xl border border-teal-500/30 bg-teal-500/5 p-3">
              <label className="text-xs font-semibold text-foreground">
                ¿A cuál amigo se le asigna esta compra?
              </label>
              <Input
                value={instForm.amigoAsignado}
                onChange={(e) =>
                  setInstForm((prev) => ({
                    ...prev,
                    amigoAsignado: e.target.value,
                  }))
                }
                placeholder="Nombre del amigo (ej. Alejandra, Sebas, Carlos...)"
                required={!instForm.esPropia}
              />
              <p className="text-[10px] text-muted-foreground">
                Se registrará en Cuentas por Cobrar con esta misma fecha y cuotas.
              </p>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Descripción
              </label>
              <Input
                value={instForm.descripcion}
                onChange={(e) =>
                  setInstForm((prev) => ({ ...prev, descripcion: e.target.value }))
                }
                placeholder="Ej. iPhone 15, Lavadora, Boletas..."
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Tarjeta de crédito
              </label>
              <SearchableSelect
                options={cardOptions}
                value={instForm.tarjetaId}
                onChange={(val) => {
                  const chosen = balances?.cards.find((c) => c.id === val);
                  setInstForm((prev) => ({
                    ...prev,
                    tarjetaId: val,
                    cuentaDepositoAvanceId:
                      chosen?.cuentaAsociadaId || prev.cuentaDepositoAvanceId,
                  }));
                }}
                placeholder="Selecciona tarjeta..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Monto compra
              </label>
              <CurrencyInput
                value={instForm.montoTotal}
                onChange={(val) =>
                  setInstForm((prev) => ({ ...prev, montoTotal: val }))
                }
                placeholder="1.200.000"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Cuotas
              </label>
              <NumberInput
                value={instForm.cuotas}
                onChange={(val) =>
                  setInstForm((prev) => ({ ...prev, cuotas: val }))
                }
                maxDigits={3}
                placeholder="6"
                suffix="cuotas"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Cuotas pagas
              </label>
              <NumberInput
                value={instForm.cuotasPagadas}
                onChange={(val) =>
                  setInstForm((prev) => ({ ...prev, cuotasPagadas: val }))
                }
                maxDigits={3}
                placeholder="0"
                suffix="pagas"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Tasa EA (0 = sin int.)
              </label>
              <NumberInput
                value={instForm.tasaEfectivaAnual}
                onChange={(val) =>
                  setInstForm((prev) => ({ ...prev, tasaEfectivaAnual: val }))
                }
                allowDecimals
                maxDigits={6}
                placeholder="28,32"
                suffix="% EA"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Fecha de compra
              </label>
              <DatePicker
                value={instForm.fechaCompra}
                onChange={(val) =>
                  setInstForm((prev) => ({ ...prev, fechaCompra: val }))
                }
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Ajuste extracto
              </label>
              <CurrencyInput
                value={instForm.cuotaManual}
                onChange={(val) =>
                  setInstForm((prev) => ({ ...prev, cuotaManual: val }))
                }
                placeholder="Opcional"
              />
            </div>
          </div>

          {/* Casilla de avance colapsada */}
          <div className="rounded-xl border border-border/80 bg-muted/20 p-2.5 space-y-2.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={instForm.esAvance}
                onChange={(e) => {
                  const checked = e.target.checked;
                  const targetCard = balances?.cards.find((c) => c.id === instForm.tarjetaId);
                  const firstBank =
                    balances?.accounts.find((a) => a.tipo !== "efectivo")?.id ?? "";
                  setInstForm((prev) => ({
                    ...prev,
                    esAvance: checked,
                    costoAvance: checked ? (prev.costoAvance || targetCard?.costoAvance || "") : "",
                    cuentaDepositoAvanceId: checked
                      ? prev.cuentaDepositoAvanceId ||
                        targetCard?.cuentaAsociadaId ||
                        firstBank
                      : prev.cuentaDepositoAvanceId,
                  }));
                }}
                className="h-3.5 w-3.5 rounded border-border text-amber-600"
              />
              <span>Es un Avance en efectivo / transferencia</span>
            </label>

            {instForm.esAvance && (
              <div className="space-y-2.5 pl-1 sm:pl-5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-foreground">
                    Comisión por avance (opcional)
                  </label>
                  <CurrencyInput
                    value={instForm.costoAvance}
                    onChange={(val) =>
                      setInstForm((prev) => ({ ...prev, costoAvance: val }))
                    }
                    placeholder="Comisión banco (ej. 7.500)"
                  />
                </div>

                {!instForm.id && !instForm.yaIncluidoEnDeudaInicial && (
                  <div className="space-y-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                    <label className="text-[11px] font-semibold text-foreground">
                      Cuenta bancaria donde se deposita el avance *
                    </label>
                    <SearchableSelect
                      options={bankAccountSimpleOptions}
                      value={
                        instForm.cuentaDepositoAvanceId ||
                        balances?.cards.find((c) => c.id === instForm.tarjetaId)
                          ?.cuentaAsociadaId ||
                        ""
                      }
                      onChange={(val) =>
                        setInstForm((prev) => ({
                          ...prev,
                          cuentaDepositoAvanceId: val,
                        }))
                      }
                      placeholder="Selecciona la cuenta bancaria..."
                      searchPlaceholder="Buscar Davivienda, Nequi..."
                    />
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-200">
                      💵 Se <strong>descuenta del cupo de la tarjeta</strong> y se <strong>suma automáticamente</strong> al saldo de esta cuenta bancaria.
                    </p>
                  </div>
                )}
              </div>
            )}

            {!instForm.id && (
              <label className="flex items-start gap-2 pt-1.5 border-t border-border/60 text-xs cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={instForm.yaIncluidoEnDeudaInicial}
                  onChange={(e) =>
                    setInstForm((prev) => ({
                      ...prev,
                      yaIncluidoEnDeudaInicial: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-3.5 w-3.5 rounded accent-emerald-600"
                />
                <span className="text-[11px] text-muted-foreground leading-tight">
                  <strong className="text-foreground">Ya incluida en extracto / deuda inicial:</strong> marcar solo para compras viejas (no vuelve a descontar cupo ni depositar avance).
                </span>
              </label>
            )}
          </div>

          {/* Previsualización bancaria compacta */}
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-700 dark:text-amber-300">
                Simulación Banco ({livePreview.tasaMensualPct}% MV)
              </span>
              <span className="font-mono font-bold text-foreground">
                1ra Cuota: $ {formatWithThousandsDots(livePreview.efectiva)}
              </span>
            </div>
            {livePreview.actual && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Capital: ${formatWithThousandsDots(livePreview.actual.capital)} + Interés: ${formatWithThousandsDots(livePreview.actual.interes)} ({livePreview.actual.dias} días)
                {livePreview.actual.comisionAvance ? ` + Comisión: $${formatWithThousandsDots(livePreview.actual.comisionAvance)}` : ""}
              </p>
            )}
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setInstModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando..." : instForm.id ? "Guardar cambios" : "Registrar compra"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL SUSCRIPCIÓN */}
      <Modal
        open={subModalOpen}
        onClose={() => setSubModalOpen(false)}
        isDirty={isSubFormDirty}
        size="md"
        icon={<Zap className="h-5 w-5 text-indigo-500" />}
        title={subForm.id ? "Editar suscripción" : "Nueva suscripción"}
        description="Se sumará automáticamente a la tarjeta cada mes."
      >
        <form onSubmit={handleSaveSubscription} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">
              Nombre del servicio
            </label>
            <Input
              value={subForm.nombre}
              onChange={(e) =>
                setSubForm((prev) => ({ ...prev, nombre: e.target.value }))
              }
              placeholder="Netflix, Spotify, ChatGPT..."
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Valor
              </label>
              <CurrencyInput
                value={subForm.valor}
                onChange={(val) =>
                  setSubForm((prev) => ({ ...prev, valor: val }))
                }
                placeholder="24.900"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Día de cobro
              </label>
              <NumberInput
                value={subForm.diaCobro}
                onChange={(val) =>
                  setSubForm((prev) => ({ ...prev, diaCobro: val }))
                }
                maxDigits={2}
                placeholder="15"
                suffix="del mes"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">
              Medio de pago
            </label>
            <SearchableSelect
              options={subscriptionSourceOptions}
              value={subForm.sourceTarget}
              onChange={(val) =>
                setSubForm((prev) => ({ ...prev, sourceTarget: val }))
              }
              placeholder="Seleccionar tarjeta o cuenta..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSubModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando..." : "Guardar suscripción"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* =====================================================================
          MODAL ABONO EXTRAORDINARIO A CAPITAL (REDUCCIÓN DE CUOTA)
         ===================================================================== */}
      {prepayTarget && (
        <Modal
          open={Boolean(prepayTarget)}
          onClose={() => setPrepayTarget(null)}
          isDirty={Boolean(prepayForm.monto)}
          size="md"
          icon={<HandCoins className="h-5 w-5 text-emerald-500" />}
          title="Abonar a capital de compra"
          description={`${prepayTarget.descripcion} · ${prepayTarget.tarjetaNombre}`}
        >
          <form onSubmit={handleSavePrepay} className="space-y-4">
            {/* Resumen actual de la compra */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl border border-border bg-muted/40 p-3 text-xs">
              <div>
                <span className="text-muted-foreground">Saldo capital pendiente:</span>
                <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                  $ {formatWithThousandsDots(prepayTarget.saldoCapitalEstimado)}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setPrepayForm((prev) => ({
                      ...prev,
                      monto: prepayTarget.saldoCapitalEstimado,
                    }))
                  }
                  className="mt-1 text-[11px] font-semibold text-emerald-600 hover:underline cursor-pointer"
                >
                  Liquidar saldo total
                </button>
              </div>
              <div>
                <span className="text-muted-foreground">Progreso actual:</span>
                <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                  {prepayTarget.cuotasPagadas} / {prepayTarget.cuotas} pagas
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Quedan <strong>{prepayTarget.cuotasRestantes} meses</strong> (reducción de cuota)
                </p>
              </div>
            </div>

            {/* Aviso si aún tiene 0 cuotas pagadas: recordar que el abono a capital va después de pagar la cuota */}
            {prepayTarget.cuotasPagadas === 0 ? (
              <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                <p className="leading-snug">
                  <strong>Recuerda:</strong> el abono a capital se realiza <strong>después de pagar la cuota del mes</strong>. Esta compra aparece con <strong>0 cuotas pagadas</strong>.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-xl border-amber-500/40 bg-card text-[11px] font-bold text-amber-700 dark:text-amber-300"
                  onClick={async () => {
                    await handleAdvancePaidInstallment(prepayTarget);
                    // Actualizar el target localmente para que refleje 1 cuota pagada
                    const cardObj = balances?.cards.find(
                      (c) => c.id === prepayTarget.tarjetaId,
                    );
                    const comision =
                      prepayTarget.esAvance || prepayTarget.costoAvance != null
                        ? (prepayTarget.costoAvance ?? cardObj?.costoAvance ?? 0)
                        : 0;
                    const sched = buildBankSchedule(
                      prepayTarget.montoTotal,
                      prepayTarget.cuotas,
                      prepayTarget.tasaEfectivaAnual,
                      prepayTarget.fechaCompra,
                      cardObj?.diaCorte ?? null,
                      comision,
                      prepayTarget.abonosCapital,
                    );
                    const nextPaid = Math.min(
                      prepayTarget.cuotas,
                      prepayTarget.cuotasPagadas + 1,
                    );
                    const nextSaldo =
                      sched.plan[nextPaid - 1]?.saldo ?? prepayTarget.saldoCapitalEstimado;
                    const nextCuota =
                      sched.plan[Math.min(nextPaid, sched.plan.length - 1)]?.cuota ?? 0;
                    setPrepayTarget((prev) =>
                      prev
                        ? {
                            ...prev,
                            cuotasPagadas: nextPaid,
                            cuotasRestantes: Math.max(0, prev.cuotas - nextPaid),
                            saldoCapitalEstimado: nextSaldo,
                            cuotaMensualEfectiva: nextCuota,
                          }
                        : null,
                    );
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Marcar cuota 1 como pagada primero
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-800 dark:text-emerald-200">
                ✓ Aplicado después de la cuota <strong>{prepayTarget.cuotasPagadas}/{prepayTarget.cuotas}</strong>. Se mantienen los <strong>{prepayTarget.cuotasRestantes} meses</strong> y baja el valor de tu cuota mensual.
              </div>
            )}

            {/* Monto y Fecha */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Monto a abonar a capital *
                </label>
                <CurrencyInput
                  value={prepayForm.monto}
                  onChange={(val) =>
                    setPrepayForm((prev) => ({ ...prev, monto: val }))
                  }
                  placeholder="1.000.000"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Fecha del abono *
                </label>
                <DatePicker
                  value={prepayForm.fecha}
                  onChange={(val) =>
                    setPrepayForm((prev) => ({ ...prev, fecha: val }))
                  }
                />
              </div>
            </div>

            {/* Cuenta bancaria de origen */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                ¿Desde qué cuenta bancaria sale el dinero? *
              </label>
              <SearchableSelect
                options={prepayAccountOptions}
                value={prepayForm.cuentaId}
                onChange={(val) =>
                  setPrepayForm((prev) => ({ ...prev, cuentaId: val }))
                }
                placeholder="Selecciona tu cuenta bancaria..."
                searchPlaceholder="Buscar Davivienda, Nequi..."
              />
            </div>

            {/* Aviso 4x1000 si la cuenta es bajo monto */}
            {(() => {
              const acc = balances?.accounts.find((a) => a.id === prepayForm.cuentaId);
              const montoNum = Number(prepayForm.monto || 0);
              if (!acc?.esBajoMonto || montoNum <= 0) return null;
              const projectedOut = acc.salidasMesActual + montoNum;
              const willTrigger = projectedOut > acc.tope4x1000Efectivo;
              if (!willTrigger) return null;
              const taxable =
                acc.salidasMesActual >= acc.tope4x1000Efectivo
                  ? montoNum
                  : projectedOut - acc.tope4x1000Efectivo;
              const estTax = Math.round(taxable * 0.004);
              return (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                  ⚠️ <strong>4x1000 ({acc.nombre}):</strong> este abono supera tu tope mensual exento y generaría aprox. <strong>$ {formatWithThousandsDots(estTax)}</strong> de 4x1000.
                </div>
              );
            })()}

            {/* Vista previa en vivo del impacto (Antes → Después) */}
            {prepayLivePreview && Number(prepayForm.monto || 0) > 0 && (
              <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs space-y-1.5">
                <p className="font-bold text-indigo-800 dark:text-indigo-200 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Simulación de reducción de cuota
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <div className="rounded-xl bg-card/80 p-2 border border-border/60">
                    <span className="text-[10px] text-muted-foreground">Nuevo saldo capital:</span>
                    <p className="font-mono font-bold text-foreground">
                      $ {formatWithThousandsDots(prepayLivePreview.saldoDespues)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-card/80 p-2 border border-border/60">
                    <span className="text-[10px] text-muted-foreground">
                      {prepayLivePreview.liquidaTotal
                        ? "Compra saldada:"
                        : `Nueva cuota (${prepayLivePreview.mesesRestantes} meses):`}
                    </span>
                    <p className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      $ {formatWithThousandsDots(prepayLivePreview.cuotaDespues)}
                      {prepayLivePreview.ahorroMensual > 0 && !prepayLivePreview.liquidaTotal && (
                        <span className="ml-1 text-[10px] font-semibold">
                          (-$ {formatWithThousandsDots(prepayLivePreview.ahorroMensual)}/mes)
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                  💳 Se descontará <strong>$ {formatWithThousandsDots(Number(prepayForm.monto))}</strong> de tu cuenta bancaria y se sumará ese mismo valor al <strong>cupo disponible</strong> de {prepayTarget.tarjetaNombre}.
                </p>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Nota (opcional)
              </label>
              <Input
                value={prepayForm.nota}
                onChange={(e) =>
                  setPrepayForm((prev) => ({ ...prev, nota: e.target.value }))
                }
                placeholder="Ej. Abono extra prima / reducción de cuota..."
              />
            </div>

            {prepayError && (
              <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                {prepayError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPrepayTarget(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={prepaySaving}
                className="bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                {prepaySaving ? "Aplicando..." : "Confirmar abono a capital"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteDialog?.open)}
        onClose={() => setDeleteDialog(null)}
        title={deleteDialog?.title ?? "Eliminar"}
        description={
          deleteDialog?.description ?? "¿Seguro que deseas eliminar este elemento?"
        }
        highlightLabel={deleteDialog?.highlightLabel}
        highlightValue={deleteDialog?.highlightValue}
        loading={deletingItem}
        onConfirm={async () => {
          if (!deleteDialog || deletingItem) return;
          setDeletingItem(true);
          try {
            await deleteDialog.onConfirm();
            setDeleteDialog(null);
          } finally {
            setDeletingItem(false);
          }
        }}
      />
    </section>
  );
}
