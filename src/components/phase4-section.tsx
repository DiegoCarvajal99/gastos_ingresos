"use client";

import * as React from "react";
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  HandCoins,
  History,
  Landmark,
  Layers,
  Link2,
  Pencil,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  UserCheck,
  Users,
  Wallet,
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
  ComputedReceivable,
  FriendReceivableSummary,
  ReceivablesSummary,
} from "@/lib/store";

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface ReceivableFormState {
  id?: string;
  amigo: string;
  concepto: string;
  compraAsociadaId: string;
  montoCobrar: number | "";
  cuotasAcordadas: number | "";
  tasaEfectivaAnual: number | "";
  fechaPrestamo: string;
  nota: string;
}

interface PaymentFormState {
  receivableId: string;
  amigo: string;
  concepto: string;
  saldoPendiente: number;
  cuotaSugeridaAmigo: number;
  tarjetaNombre: string | null;
  tipoAbono: "cuota" | "abono_capital";
  monto: number | "";
  fecha: string;
  cuentaId: string;
  nota: string;
}

export interface Phase4SectionProps {
  balances: BalancesSummary | null;
  onDataChange: () => Promise<void>;
  onRequestNewAccount: () => void;
}

export function Phase4Section({
  balances,
  onDataChange,
  onRequestNewAccount,
}: Phase4SectionProps) {
  const { showToast } = useToast();
  const [summary, setSummary] = React.useState<ReceivablesSummary | null>(null);
  const [installments, setInstallments] = React.useState<
    ComputedInstallmentPurchase[]
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  // Amigos expandidos en el acordeón (por defecto todos expandidos)
  const [expandedFriends, setExpandedFriends] = React.useState<Set<string>>(
    new Set(),
  );

  // Modal 1: Crear o Editar Cuenta por Cobrar
  const [recModalOpen, setRecModalOpen] = React.useState(false);
  const [initialRecForm, setInitialRecForm] =
    React.useState<ReceivableFormState>({
      amigo: "",
      concepto: "",
      compraAsociadaId: "ninguna",
      montoCobrar: "",
      cuotasAcordadas: 1,
      tasaEfectivaAnual: 0,
      fechaPrestamo: getTodayISO(),
      nota: "",
    });
  const [recForm, setRecForm] =
    React.useState<ReceivableFormState>(initialRecForm);

  // Modal 2: Registrar Abono del Amigo
  const [payModalOpen, setPayModalOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] =
    React.useState<ComputedReceivable | null>(null);
  const [deletingItem, setDeletingItem] = React.useState(false);
  const [initialPayForm, setInitialPayForm] = React.useState<PaymentFormState>({
    receivableId: "",
    amigo: "",
    concepto: "",
    saldoPendiente: 0,
    cuotaSugeridaAmigo: 0,
    tarjetaNombre: null,
    tipoAbono: "cuota",
    monto: "",
    fecha: getTodayISO(),
    cuentaId: "",
    nota: "",
  });
  const [payForm, setPayForm] = React.useState<PaymentFormState>(initialPayForm);

  const loadPhase4Data = React.useCallback(async () => {
    try {
      const ts = Date.now();
      const [recRes, instRes] = await Promise.all([
        fetch(`/api/receivables?_t=${ts}`, { cache: "no-store" }),
        fetch(`/api/installments?_t=${ts}`, { cache: "no-store" }),
      ]);
      if (recRes.ok) {
        const data = (await recRes.json()) as ReceivablesSummary;
        setSummary(data);
        // Los acordeones de amigos inician cerrados para no saturar la pantalla
        setExpandedFriends(new Set());
      }
      if (instRes.ok) {
        const data = (await instRes.json()) as {
          installments: ComputedInstallmentPurchase[];
        };
        setInstallments(data.installments);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadPhase4Data();
  }, [loadPhase4Data, balances]);

  function toggleFriendAccordion(amigo: string) {
    setExpandedFriends((prev) => {
      const next = new Set(prev);
      if (next.has(amigo)) next.delete(amigo);
      else next.add(amigo);
      return next;
    });
  }

  // Opciones de compras a cuotas para enlazar (se ocultan las ya asignadas)
  const linkedPurchaseOptions = React.useMemo<SelectOption[]>(() => {
    const base: SelectOption[] = [
      {
        value: "ninguna",
        label: "Sin enlazar a compra a cuotas (Préstamo o compra directa)",
        description: "Cobro independiente",
        icon: <HandCoins className="h-4 w-4" />,
      },
    ];

    const assignedIds = new Set(
      (summary?.items ?? [])
        .filter((item) => item.compraAsociadaId && item.id !== recForm.id)
        .map((item) => item.compraAsociadaId!),
    );

    const availablePurchases = installments.filter(
      (inst) => !assignedIds.has(inst.id),
    );

    return [
      ...base,
      ...availablePurchases.map((inst) => ({
        value: inst.id,
        label: `${inst.descripcion} (${inst.tarjetaNombre})`,
        description: `Monto: $ ${formatWithThousandsDots(inst.montoTotal)} · ${inst.cuotas} cuotas · ${inst.tasaEfectivaAnual}% EA`,
        badge: "Enlazar compra",
        icon: <ShoppingBag className="h-4 w-4" />,
      })),
    ];
  }, [installments, summary, recForm.id]);

  const existingFriendsOptions = React.useMemo<SelectOption[]>(() => {
    const list = summary?.amigos ?? [];
    return list.map((f) => ({
      value: f.amigo,
      label: f.amigo,
      description:
        f.saldoPendiente > 0
          ? `Saldo pendiente: $ ${formatWithThousandsDots(f.saldoPendiente)}`
          : "Al día",
      badge: "Amigo guardado",
      icon: <Users className="h-4 w-4" />,
    }));
  }, [summary]);

  const accountSelectOptions = React.useMemo<SelectOption[]>(() => {
    if (!balances) return [];
    return balances.accounts.map((acc) => ({
      value: acc.id,
      label: acc.nombre,
      description: `Saldo actual: $ ${formatWithThousandsDots(acc.saldoActual)}`,
      badge:
        acc.tipo === "banco"
          ? "Banco"
          : acc.tipo === "billetera"
            ? "Billetera"
            : "Efectivo",
      icon:
        acc.tipo === "banco" ? (
          <Landmark className="h-4 w-4" />
        ) : acc.tipo === "billetera" ? (
          <Wallet className="h-4 w-4" />
        ) : (
          <HandCoins className="h-4 w-4" />
        ),
    }));
  }, [balances]);

  const isRecFormDirty = React.useMemo(() => {
    return (
      recForm.amigo.trim() !== initialRecForm.amigo.trim() ||
      recForm.concepto.trim() !== initialRecForm.concepto.trim() ||
      recForm.compraAsociadaId !== initialRecForm.compraAsociadaId ||
      recForm.montoCobrar !== initialRecForm.montoCobrar ||
      recForm.cuotasAcordadas !== initialRecForm.cuotasAcordadas ||
      recForm.tasaEfectivaAnual !== initialRecForm.tasaEfectivaAnual ||
      recForm.fechaPrestamo !== initialRecForm.fechaPrestamo ||
      recForm.nota.trim() !== initialRecForm.nota.trim()
    );
  }, [recForm, initialRecForm]);

  const isPayFormDirty = React.useMemo(() => {
    return (
      payForm.monto !== initialPayForm.monto ||
      payForm.fecha !== initialPayForm.fecha ||
      payForm.cuentaId !== initialPayForm.cuentaId ||
      payForm.nota.trim() !== initialPayForm.nota.trim()
    );
  }, [payForm, initialPayForm]);

  // Simulador en vivo para el cobro
  const liveFriendPreview = React.useMemo(() => {
    const monto = Number(recForm.montoCobrar || 0);
    const n = Number(recForm.cuotasAcordadas || 1);
    const ea = Number(recForm.tasaEfectivaAnual || 0);
    const linkedInst = installments.find(
      (i) => i.id === recForm.compraAsociadaId,
    );
    const targetCardId = linkedInst?.tarjetaId;
    const diaCorte = targetCardId
      ? balances?.cards.find((c) => c.id === targetCardId)?.diaCorte ?? null
      : balances?.cards[0]?.diaCorte ?? null;

    const sched = buildBankSchedule(
      monto,
      n,
      ea,
      recForm.fechaPrestamo,
      diaCorte,
    );
    const primeraCuota = sched.plan[0] ?? null;

    return {
      tasaMensualPct: sched.tasaMensualPct,
      cuotaCalculada: primeraCuota ? primeraCuota.cuota : 0,
      capitalCuota: primeraCuota ? primeraCuota.capital : 0,
      interesCuota: primeraCuota ? primeraCuota.interes : 0,
      dias: primeraCuota ? primeraCuota.dias : 30,
      totalConInteres: monto + sched.totalIntereses,
      interesTotal: sched.totalIntereses,
    };
  }, [
    recForm.montoCobrar,
    recForm.cuotasAcordadas,
    recForm.tasaEfectivaAnual,
    recForm.compraAsociadaId,
    recForm.fechaPrestamo,
    installments,
    balances,
  ]);

  function openNewReceivableModal(prefillFriend?: string) {
    setFormError(null);
    const clean: ReceivableFormState = {
      amigo: prefillFriend ?? "",
      concepto: "",
      compraAsociadaId: "ninguna",
      montoCobrar: "",
      cuotasAcordadas: 1,
      tasaEfectivaAnual: 0,
      fechaPrestamo: getTodayISO(),
      nota: "",
    };
    setInitialRecForm(clean);
    setRecForm(clean);
    setRecModalOpen(true);
  }

  function openEditReceivableModal(item: ComputedReceivable) {
    setFormError(null);
    const state: ReceivableFormState = {
      id: item.id,
      amigo: item.amigo,
      concepto: item.concepto,
      compraAsociadaId: item.compraAsociadaId ?? "ninguna",
      montoCobrar: item.montoCobrar,
      cuotasAcordadas: item.cuotasAcordadas,
      tasaEfectivaAnual: item.tasaEfectivaAnual,
      fechaPrestamo: item.fechaPrestamo,
      nota: item.nota ?? "",
    };
    setInitialRecForm(state);
    setRecForm(state);
    setRecModalOpen(true);
  }

  function handleSelectLinkedPurchase(purchaseId: string) {
    if (purchaseId === "ninguna") {
      setRecForm((prev) => ({ ...prev, compraAsociadaId: "ninguna" }));
      return;
    }
    const inst = installments.find((i) => i.id === purchaseId);
    if (!inst) return;
    setRecForm((prev) => ({
      ...prev,
      compraAsociadaId: purchaseId,
      concepto: inst.descripcion,
      montoCobrar: inst.montoTotal,
      cuotasAcordadas: inst.cuotas,
      tasaEfectivaAnual: inst.tasaEfectivaAnual,
      fechaPrestamo: inst.fechaCompra || prev.fechaPrestamo,
    }));
  }

  async function handleSaveReceivable(e: React.FormEvent) {
    e.preventDefault();
    if (
      !recForm.amigo.trim() ||
      !recForm.concepto.trim() ||
      !recForm.montoCobrar ||
      recForm.montoCobrar <= 0 ||
      saving
    ) {
      return;
    }

    setSaving(true);
    setFormError(null);
    showToast(recForm.id ? "editing" : "saving");

    try {
      const url = recForm.id
        ? `/api/receivables/${recForm.id}`
        : "/api/receivables";
      const method = recForm.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amigo: recForm.amigo.trim(),
          concepto: recForm.concepto.trim(),
          compraAsociadaId:
            recForm.compraAsociadaId === "ninguna"
              ? null
              : recForm.compraAsociadaId || null,
          montoCobrar: Number(recForm.montoCobrar),
          cuotasAcordadas: Number(recForm.cuotasAcordadas || 1),
          tasaEfectivaAnual: Number(recForm.tasaEfectivaAnual || 0),
          fechaPrestamo: recForm.fechaPrestamo,
          nota: recForm.nota.trim() || null,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setFormError(err?.error ?? "No se pudo guardar la cuenta por cobrar");
        showToast("error");
        return;
      }

      setRecModalOpen(false);
      showToast(recForm.id ? "editing" : "saved");
      await loadPhase4Data();
    } catch {
      setFormError("Error de conexión al guardar");
      showToast("error");
    } finally {
      setSaving(false);
    }
  }

  function handleDeleteReceivable(id: string) {
    const rec = summary?.items.find((i) => i.id === id) ?? null;
    if (rec) setDeleteTarget(rec);
  }

  async function confirmDeleteReceivable() {
    if (!deleteTarget || deletingItem) return;
    setDeletingItem(true);
    try {
      const id = deleteTarget.id;
      showToast("deleted", "Cuenta por cobrar eliminada");
      setSummary((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.filter((i) => i.id !== id),
            }
          : prev,
      );
      await fetch(`/api/receivables/${id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await loadPhase4Data();
    } finally {
      setDeletingItem(false);
    }
  }

  function openPaymentModal(item: ComputedReceivable) {
    if (!balances?.accounts.length) {
      onRequestNewAccount();
      return;
    }
    setFormError(null);
    // Si la cuota de este ciclo está pendiente por cobrar, sugerir "cuota";
    // si ya pagó la cuota de este ciclo, sugerir "abono_capital" (reducción de cuota).
    const defaultTipo: "cuota" | "abono_capital" = item.listoParaCobrarEnInicio
      ? "cuota"
      : "abono_capital";
    const defaultMonto =
      defaultTipo === "cuota"
        ? item.cuotaSugeridaAmigo || item.saldoPendiente
        : "";
    const bankAccs = balances.accounts.filter((a) => a.tipo !== "efectivo");
    const clean: PaymentFormState = {
      receivableId: item.id,
      amigo: item.amigo,
      concepto: item.concepto,
      saldoPendiente: item.saldoPendiente,
      cuotaSugeridaAmigo: item.cuotaSugeridaAmigo,
      tarjetaNombre: item.tarjetaNombre ?? null,
      tipoAbono: defaultTipo,
      monto: defaultMonto,
      fecha: getTodayISO(),
      cuentaId: bankAccs[0]?.id ?? balances.accounts[0].id,
      nota: "",
    };
    setInitialPayForm(clean);
    setPayForm(clean);
    setPayModalOpen(true);
  }

  async function handleSavePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payForm.cuentaId || !payForm.monto || payForm.monto <= 0 || saving) {
      return;
    }

    setSaving(true);
    setFormError(null);
    showToast(
      "saving",
      payForm.tipoAbono === "abono_capital"
        ? `Aplicando abono a capital de ${payForm.amigo}...`
        : `Registrando cuota de ${payForm.amigo}...`,
    );

    try {
      const res = await fetch(
        `/api/receivables/${payForm.receivableId}/payments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            monto: Number(payForm.monto),
            fecha: payForm.fecha,
            cuentaId: payForm.cuentaId,
            tipoAbono: payForm.tipoAbono,
            nota: payForm.nota.trim() || null,
          }),
        },
      );

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setFormError(err?.error ?? "No se pudo registrar el abono");
        showToast("error");
        return;
      }

      setPayModalOpen(false);
      showToast(
        "saved",
        payForm.tarjetaNombre
          ? payForm.tipoAbono === "abono_capital"
            ? `¡Abono a capital aplicado y descontado de ${payForm.tarjetaNombre}!`
            : `¡Cuota registrada y descontada de ${payForm.tarjetaNombre}!`
          : "¡Abono registrado en cuenta bancaria!",
      );
      await Promise.all([loadPhase4Data(), onDataChange()]);
    } catch {
      setFormError("Error de conexión al guardar el abono");
      showToast("error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs transition-all duration-200">
      {/* Cabecera compacta */}
      <div className="flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-teal-600 dark:text-teal-400">
            <HandCoins className="h-3 w-3" />
            Cuentas por Cobrar a Amigos
          </span>
          <h2 className="mt-1.5 text-lg font-bold tracking-tight text-foreground">
            Compras para Amigos y Control de Abonos
          </h2>
          <p className="text-xs text-muted-foreground">
            Visualiza por cada amigo sus compras asignadas en formato acordeón y registra abonos directo a cuenta.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => openNewReceivableModal()}
            className="rounded-xl"
          >
            <Plus className="h-4 w-4" />
            Nueva cuenta por cobrar
          </Button>
        </div>
      </div>

      {/* Resumen Total Pendiente */}
      <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-teal-500/20 bg-teal-500/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          <span className="text-xs font-semibold text-foreground">
            Saldo Total por Cobrar a Amigos:
          </span>
        </div>
        <span className="font-mono text-lg font-bold text-teal-600 dark:text-teal-400">
          $ {formatWithThousandsDots(summary?.totalGeneralPorCobrar ?? 0)}
        </span>
      </div>

      {/* =====================================================================
          ACORDEÓN POR AMIGO (UX LIMPIA, ELEGANTE Y COMPACTA)
         ===================================================================== */}
      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Cargando cuentas de amigos...
          </div>
        ) : !summary?.amigos.length ? (
          <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-8 text-center">
            <Users className="mx-auto h-8 w-8 text-muted-foreground/40" />
            <p className="mt-2 text-sm font-semibold text-foreground">
              Aún no tienes cuentas por cobrar a amigos
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Cuando compras algo para un amigo con tu tarjeta, regístralo aquí para controlar sus abonos.
            </p>
            <Button
              size="sm"
              onClick={() => openNewReceivableModal()}
              className="mt-4 rounded-xl"
            >
              + Registrar primera cuenta
            </Button>
          </div>
        ) : (
          summary.amigos.map((friend) => {
            const isExpanded = expandedFriends.has(friend.amigo);
            const friendItems = (summary.items ?? []).filter(
              (it) => it.amigo === friend.amigo,
            );

            return (
              <div
                key={friend.amigo}
                className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-200"
              >
                {/* Cabecera del Acordeón para el Amigo */}
                <div
                  onClick={() => toggleFriendAccordion(friend.amigo)}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-transform"
                    >
                      <ChevronRight
                        className={cn(
                          "h-4 w-4 transition-transform duration-200",
                          isExpanded && "rotate-90",
                        )}
                      />
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground text-sm">
                          {friend.amigo}
                        </span>
                        <span className="rounded-full bg-teal-500/15 px-2 py-0.2 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                          {friendItems.length} compra(s)
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {friend.saldoPendiente > 0
                          ? `Cuota mensual aprox: $ ${formatWithThousandsDots(friend.cuotaMensualEstimada)}`
                          : "Totalmente al día"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-semibold text-muted-foreground">
                        Saldo Pendiente
                      </span>
                      <p className="font-mono text-base font-bold text-foreground">
                        $ {formatWithThousandsDots(friend.saldoPendiente)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openNewReceivableModal(friend.amigo);
                      }}
                      className="rounded-xl border border-border px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted cursor-pointer"
                      title="Agregar otra compra a este amigo"
                    >
                      + Cobro
                    </button>
                  </div>
                </div>

                {/* Contenido desplegado: Tabla compacta de compras del amigo */}
                {isExpanded && (
                  <div className="border-t border-border/70 bg-muted/10 p-3 sm:p-4">
                    <div className="overflow-x-auto rounded-xl border border-border/80 bg-card">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border/80 bg-muted/40 text-[11px] font-semibold text-muted-foreground uppercase">
                            <th className="px-3.5 py-2.5">Concepto / Fecha</th>
                            <th className="px-3.5 py-2.5 text-right">Capital</th>
                            <th className="px-3.5 py-2.5 text-center">Cuotas (Pagadas / Faltan)</th>
                            <th className="px-3.5 py-2.5 text-right">Cuota Actual</th>
                            <th className="px-3.5 py-2.5 text-right">Saldo Pendiente</th>
                            <th className="px-3.5 py-2.5 text-center">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                          {friendItems.map((item) => {
                            const pagadas = item.cuotasPagadas ?? 0;
                            const faltan =
                              item.cuotasPendientes ??
                              Math.max(0, item.cuotasAcordadas - pagadas);
                            const pct =
                              item.cuotasAcordadas > 0
                                ? Math.min(
                                    100,
                                    Math.round((pagadas / item.cuotasAcordadas) * 100),
                                  )
                                : 0;
                            const diaFin =
                              item.diaCorte && item.diaCorte > 1
                                ? item.diaCorte - 1
                                : 30;
                            return (
                              <tr
                                key={item.id}
                                className={cn(
                                  "hover:bg-muted/30 transition-colors",
                                  item.saldada && "opacity-60 bg-emerald-500/5",
                                )}
                              >
                                <td className="px-3.5 py-3">
                                  <span className="font-semibold text-foreground block">
                                    {item.concepto}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground">
                                    {item.fechaPrestamo}
                                    {item.tarjetaNombre &&
                                      ` · ${item.tarjetaNombre}${
                                        item.diaCorte
                                          ? ` (ciclo ${item.diaCorte}–${diaFin})`
                                          : ""
                                      }`}
                                  </span>
                                </td>

                                <td className="px-3.5 py-3 font-mono text-right font-medium whitespace-nowrap">
                                  $ {formatWithThousandsDots(item.montoCobrar)}
                                  <span className="block text-[10px] text-muted-foreground">
                                    {item.tasaEfectivaAnual}% EA
                                  </span>
                                </td>

                                <td className="px-3.5 py-3 text-center whitespace-nowrap">
                                  <div className="inline-flex flex-col items-center gap-1">
                                    <div className="flex items-center gap-1.5 font-mono text-[11px]">
                                      <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                                        {pagadas}/{item.cuotasAcordadas} pagas
                                      </span>
                                      <span
                                        className={cn(
                                          "rounded-md px-1.5 py-0.5 font-bold",
                                          faltan === 0
                                            ? "bg-muted text-muted-foreground"
                                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                                        )}
                                      >
                                        {faltan === 0
                                          ? "Al día"
                                          : faltan === 1
                                            ? "Falta 1"
                                            : `Faltan ${faltan}`}
                                      </span>
                                    </div>
                                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                                      <div
                                        className="h-full rounded-full bg-emerald-500 transition-all"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                </td>

                                <td className="px-3.5 py-3 font-mono text-right font-bold text-foreground whitespace-nowrap">
                                  $ {formatWithThousandsDots(item.cuotaSugeridaAmigo)}
                                  {!item.saldada && (
                                    <span className="block text-[10px] font-normal text-muted-foreground">
                                      Cuota {item.cuotaActualNumero}/{item.cuotasAcordadas}
                                    </span>
                                  )}
                                </td>

                                <td className="px-3.5 py-3 font-mono text-right font-bold text-foreground whitespace-nowrap">
                                  $ {formatWithThousandsDots(item.saldoPendiente)}
                                  {item.totalAbonado > 0 && (
                                    <span className="block text-[10px] font-normal text-emerald-600 dark:text-emerald-400">
                                      Abonado: $ {formatWithThousandsDots(item.totalAbonado)}
                                    </span>
                                  )}
                                </td>

                                <td className="px-3.5 py-3 text-center whitespace-nowrap">
                                  <div className="flex items-center justify-center gap-1.5">
                                    {!item.saldada ? (
                                      <button
                                        type="button"
                                        onClick={() => openPaymentModal(item)}
                                        className="rounded-lg bg-teal-500/15 px-2 py-1 text-[11px] font-bold text-teal-700 dark:text-teal-300 hover:bg-teal-500/25 cursor-pointer"
                                        title="Registrar abono"
                                      >
                                        + Abono
                                      </button>
                                    ) : (
                                      <span className="text-[10px] font-semibold text-emerald-600">
                                        ✓ Saldada
                                      </span>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => openEditReceivableModal(item)}
                                      className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                                      title="Editar cobro"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteReceivable(item.id)}
                                      className="rounded-lg p-1 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                                      title="Eliminar cobro"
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
            );
          })
        )}
      </div>

      {/* =====================================================================
          MODAL CREAR / EDITAR CUENTA POR COBRAR
         ===================================================================== */}
      <Modal
        open={recModalOpen}
        onClose={() => setRecModalOpen(false)}
        isDirty={isRecFormDirty}
        size="lg"
        icon={<Users className="h-5 w-5 text-teal-500" />}
        title={recForm.id ? "Editar cobro a amigo" : "Nueva cuenta por cobrar"}
        description="Registra la compra o préstamo y calcula la cuota justa."
      >
        <form onSubmit={handleSaveReceivable} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">
              Enlazar con compra de tu tarjeta (opcional)
            </label>
            <SearchableSelect
              options={linkedPurchaseOptions}
              value={recForm.compraAsociadaId}
              onChange={handleSelectLinkedPurchase}
              searchPlaceholder="Buscar compra a cuotas..."
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Amigo
              </label>
              <SearchableSelect
                options={existingFriendsOptions}
                value={recForm.amigo}
                onChange={(val) => setRecForm((prev) => ({ ...prev, amigo: val }))}
                placeholder="Escribe o selecciona amigo..."
                searchPlaceholder="Escribe el nombre del amigo..."
                emptyMessage="Escribe el nombre y pulsa '+ Usar nuevo'"
                allowCustomValue
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Concepto o producto
              </label>
              <Input
                value={recForm.concepto}
                onChange={(e) =>
                  setRecForm((prev) => ({ ...prev, concepto: e.target.value }))
                }
                placeholder="Ej. Lavadora, Celular, Préstamo..."
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Monto base
              </label>
              <CurrencyInput
                value={recForm.montoCobrar}
                onChange={(val) =>
                  setRecForm((prev) => ({ ...prev, montoCobrar: val }))
                }
                placeholder="600.000"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Cuotas
              </label>
              <NumberInput
                value={recForm.cuotasAcordadas}
                onChange={(val) =>
                  setRecForm((prev) => ({ ...prev, cuotasAcordadas: val }))
                }
                maxDigits={3}
                placeholder="1"
                suffix="cuotas"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Tasa EA (0=sin int)
              </label>
              <NumberInput
                value={recForm.tasaEfectivaAnual}
                onChange={(val) =>
                  setRecForm((prev) => ({ ...prev, tasaEfectivaAnual: val }))
                }
                allowDecimals
                maxDigits={5}
                placeholder="0"
                suffix="% EA"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Fecha de la compra / préstamo
              </label>
              <DatePicker
                value={recForm.fechaPrestamo}
                onChange={(val) =>
                  setRecForm((prev) => ({ ...prev, fechaPrestamo: val }))
                }
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Nota adicional (opcional)
              </label>
              <Input
                value={recForm.nota}
                onChange={(e) =>
                  setRecForm((prev) => ({ ...prev, nota: e.target.value }))
                }
                placeholder="Acuerdo de pago..."
              />
            </div>
          </div>

          {/* Resumen del cobro compacto */}
          <div className="rounded-xl border border-teal-500/20 bg-teal-500/5 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-teal-800 dark:text-teal-300">
                1ra Cuota al Amigo ({liveFriendPreview.tasaMensualPct}% MV):
              </span>
              <span className="font-mono font-bold text-foreground">
                $ {formatWithThousandsDots(liveFriendPreview.cuotaCalculada)}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Capital: ${formatWithThousandsDots(liveFriendPreview.capitalCuota)} + Interés: ${formatWithThousandsDots(liveFriendPreview.interesCuota)} ({liveFriendPreview.dias} días)
            </p>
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
              onClick={() => setRecModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando..." : "Guardar cobro"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL REGISTRAR ABONO */}
      <Modal
        open={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        isDirty={isPayFormDirty}
        size="md"
        icon={<HandCoins className="h-5 w-5 text-emerald-500" />}
        title={`Abono de ${payForm.amigo}`}
        description={`Concepto: ${payForm.concepto} · Saldo pendiente: $ ${formatWithThousandsDots(payForm.saldoPendiente)}`}
      >
        <form onSubmit={handleSavePayment} className="space-y-3.5">
          {/* Selector de tipo: Pago de cuota mensual vs Abono extraordinario a capital */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              ¿Qué tipo de abono es? *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-xl bg-muted/60 p-1 border border-border/60">
              <button
                type="button"
                onClick={() =>
                  setPayForm((prev) => ({
                    ...prev,
                    tipoAbono: "cuota",
                    monto: prev.cuotaSugeridaAmigo || prev.saldoPendiente,
                  }))
                }
                className={cn(
                  "rounded-lg px-2.5 py-2 text-left text-xs transition-all cursor-pointer",
                  payForm.tipoAbono === "cuota"
                    ? "bg-card text-foreground shadow-xs font-bold ring-1 ring-teal-500/40"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="block">Pago de cuota del mes</span>
                <span className="block text-[10px] font-normal text-muted-foreground">
                  Avanza +1 cuota pagada
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setPayForm((prev) => ({
                    ...prev,
                    tipoAbono: "abono_capital",
                  }))
                }
                className={cn(
                  "rounded-lg px-2.5 py-2 text-left text-xs transition-all cursor-pointer",
                  payForm.tipoAbono === "abono_capital"
                    ? "bg-card text-foreground shadow-xs font-bold ring-1 ring-emerald-500/40"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="block">Abono a capital</span>
                <span className="block text-[10px] font-normal text-muted-foreground">
                  NO suma cuota · baja cuota y prorratea intereses
                </span>
              </button>
            </div>
          </div>

          {payForm.tarjetaNombre && (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-800 dark:text-emerald-200">
              💳 <strong>Automático en {payForm.tarjetaNombre}:</strong> al guardar, <strong>se descuenta de tu cuenta bancaria</strong>, se reduce la deuda de la tarjeta y sube tu cupo disponible
              {payForm.tipoAbono === "abono_capital"
                ? " (manteniendo los mismos meses restantes y prorrateando intereses por días desde esta fecha)."
                : "."}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                {payForm.tarjetaNombre ? "Monto del abono *" : "Monto que te pagó *"}
              </label>
              <CurrencyInput
                value={payForm.monto}
                onChange={(val) =>
                  setPayForm((prev) => ({ ...prev, monto: val }))
                }
                placeholder="100.000"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Fecha del pago
              </label>
              <DatePicker
                value={payForm.fecha}
                onChange={(val) =>
                  setPayForm((prev) => ({ ...prev, fecha: val }))
                }
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">
              {payForm.tarjetaNombre
                ? "¿Desde qué cuenta bancaria sale el abono?"
                : "¿A qué cuenta bancaria entró el dinero?"}
            </label>
            <SearchableSelect
              options={accountSelectOptions}
              value={payForm.cuentaId}
              onChange={(val) =>
                setPayForm((prev) => ({ ...prev, cuentaId: val }))
              }
              placeholder="Selecciona tu cuenta..."
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">
              Nota (opcional)
            </label>
            <Input
              value={payForm.nota}
              onChange={(e) =>
                setPayForm((prev) => ({ ...prev, nota: e.target.value }))
              }
              placeholder="Ej. Transferencia Nequi, efectivo..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setPayModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando..." : "Registrar abono"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Eliminar cuenta por cobrar"
        description="¿Seguro que deseas eliminar esta deuda de amigo? Se quitará del registro de cuentas por cobrar."
        highlightLabel={
          deleteTarget
            ? `${deleteTarget.amigo} — ${deleteTarget.concepto}`
            : undefined
        }
        highlightValue={
          deleteTarget
            ? `$ ${formatWithThousandsDots(deleteTarget.saldoPendiente)}`
            : undefined
        }
        confirmLabel="Sí, eliminar deuda"
        loading={deletingItem}
        onConfirm={confirmDeleteReceivable}
      />
    </section>
  );
}
