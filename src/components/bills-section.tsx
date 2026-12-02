"use client";

import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Edit2,
  ExternalLink,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Home,
  Landmark,
  Layers,
  Pencil,
  PiggyBank,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  Smartphone,
  Sparkles,
  Trash2,
  Tv,
  Wifi,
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
import { useToast } from "@/components/ui/action-toast";
import { cn } from "@/lib/utils";
import type { BalancesSummary, ComputedSubscription } from "@/lib/store";

export type BillType =
  | "arriendo"
  | "servicios"
  | "telefonia"
  | "internet"
  | "suscripcion"
  | "educacion"
  | "salud"
  | "transporte"
  | "otro";

const BILL_TYPE_CONFIG: Record<
  BillType,
  { label: string; icon: React.ReactNode; colorClass: string; badgeClass: string }
> = {
  arriendo: {
    label: "Arriendo / Vivienda",
    icon: <Home className="h-4 w-4" />,
    colorClass: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  telefonia: {
    label: "Plan Móvil / Celular",
    icon: <Smartphone className="h-4 w-4" />,
    colorClass: "text-sky-500 bg-sky-500/10 border-sky-500/20",
    badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
  internet: {
    label: "Internet / WiFi",
    icon: <Wifi className="h-4 w-4" />,
    colorClass: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20",
    badgeClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  },
  servicios: {
    label: "Servicios Públicos (Luz/Agua/Gas)",
    icon: <Zap className="h-4 w-4" />,
    colorClass: "text-amber-500 bg-amber-500/10 border-amber-500/20",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  suscripcion: {
    label: "Streaming / Suscripción",
    icon: <Tv className="h-4 w-4" />,
    colorClass: "text-rose-500 bg-rose-500/10 border-rose-500/20",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
  salud: {
    label: "Gimnasio / Salud",
    icon: <HeartPulse className="h-4 w-4" />,
    colorClass: "text-red-500 bg-red-500/10 border-red-500/20",
    badgeClass: "bg-red-500/15 text-red-700 dark:text-red-300",
  },
  educacion: {
    label: "Educación / Cursos",
    icon: <GraduationCap className="h-4 w-4" />,
    colorClass: "text-purple-500 bg-purple-500/10 border-purple-500/20",
    badgeClass: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
  },
  transporte: {
    label: "Transporte / Vehículo",
    icon: <CreditCard className="h-4 w-4" />,
    colorClass: "text-blue-500 bg-blue-500/10 border-blue-500/20",
    badgeClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  },
  otro: {
    label: "Otro Gasto Fijo",
    icon: <ReceiptText className="h-4 w-4" />,
    colorClass: "text-slate-500 bg-slate-500/10 border-slate-500/20",
    badgeClass: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  },
};

const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getCurrentMonthISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

interface BillFormState {
  id?: string;
  nombre: string;
  tipoGasto: BillType;
  valor: number | "";
  esVariable?: boolean;
  diaCobro: number | "";
  periodicidad: "mensual" | "anual";
  sourceTarget: string;
  categoria: string;
  descripcion: string;
}

interface PayBillFormState {
  billId: string;
  nombre: string;
  monto: number | "";
  fecha: string;
  sourceTarget: string;
  mes: string;
  nota: string;
}

export interface BillsSectionProps {
  balances: BalancesSummary | null;
  onDataChange: () => Promise<void>;
  onOpenNewMovement?: () => void;
}

export function BillsSection({
  balances,
  onDataChange,
}: BillsSectionProps) {
  const { showToast } = useToast();

  const [selectedMonth, setSelectedMonth] = React.useState<string>(getCurrentMonthISO());
  const [bills, setBills] = React.useState<ComputedSubscription[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filterStatus, setFilterStatus] = React.useState<"todas" | "pendientes" | "pagadas">("todas");
  const [searchQuery, setSearchQuery] = React.useState("");

  // Modal Crear / Editar Factura
  const [billModalOpen, setBillModalOpen] = React.useState(false);
  const [initialBillForm, setInitialBillForm] = React.useState<BillFormState>({
    nombre: "",
    tipoGasto: "servicios",
    valor: "",
    esVariable: false,
    diaCobro: 5,
    periodicidad: "mensual",
    sourceTarget: "",
    categoria: "servicios",
    descripcion: "",
  });
  const [billForm, setBillForm] = React.useState<BillFormState>(initialBillForm);
  const [savingBill, setSavingBill] = React.useState(false);

  // Modal Pagar Factura
  const [payModalOpen, setPayModalOpen] = React.useState(false);
  const [payForm, setPayForm] = React.useState<PayBillFormState>({
    billId: "",
    nombre: "",
    monto: "",
    fecha: getTodayISO(),
    sourceTarget: "",
    mes: getCurrentMonthISO(),
    nota: "",
  });
  const [payingBill, setPayingBill] = React.useState(false);

  // Modal Confirmar Eliminación
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);
  const [itemToDelete, setItemToDelete] = React.useState<ComputedSubscription | null>(null);

  // Modal Confirmar Reversión de Pago
  const [revertConfirmOpen, setRevertConfirmOpen] = React.useState(false);
  const [itemToRevert, setItemToRevert] = React.useState<ComputedSubscription | null>(null);

  // Opciones de Cuentas, Bolsillos y Tarjetas para pagar
  const paymentSourceOptions = React.useMemo<SelectOption[]>(() => {
    const list: SelectOption[] = [];
    if (!balances) return list;

    balances.accounts.forEach((acc) => {
      list.push({
        value: `acc:${acc.id}`,
        label: `${acc.nombre}`,
        description: `Saldo disponible: $ ${formatWithThousandsDots(acc.saldoActual)}`,
        badge: "Cuenta",
        icon: <Landmark className="h-4 w-4 text-emerald-500" />,
      });
    });

    balances.pockets.forEach((p) => {
      list.push({
        value: `pocket:${p.id}`,
        label: `${p.nombre} (${p.cuentaNombre})`,
        description: `Saldo en bolsillo: $ ${formatWithThousandsDots(p.saldoActual)}`,
        badge: "Bolsillo",
        icon: <PiggyBank className="h-4 w-4 text-teal-500" />,
      });
    });

    balances.cards.forEach((card) => {
      list.push({
        value: `card:${card.id}`,
        label: `${card.nombre}`,
        description: `Cupo disponible: $ ${formatWithThousandsDots(card.cupoDisponible)}`,
        badge: "Tarjeta Crédito",
        icon: <CreditCard className="h-4 w-4 text-amber-500" />,
      });
    });

    return list;
  }, [balances]);

  // Cargar facturas
  const loadBills = React.useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(
        `/api/subscriptions?mes=${selectedMonth}&_t=${Date.now()}`,
        { cache: "no-store" },
      );
      if (res.ok) {
        const data = await res.json();
        setBills(data.subscriptions || []);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  React.useEffect(() => {
    loadBills();
  }, [loadBills]);

  // Cálculos KPI del mes seleccionado
  const activeBills = React.useMemo(() => bills.filter((b) => b.activa), [bills]);
  const totalFacturasMes = React.useMemo(
    () => activeBills.reduce((sum, b) => sum + b.costoMensualEquivalente, 0),
    [activeBills],
  );
  const totalPagadasMes = React.useMemo(
    () =>
      activeBills
        .filter((b) => b.estaPagadaEsteMes)
        .reduce((sum, b) => sum + (b.ultimoPagoMonto || b.costoMensualEquivalente), 0),
    [activeBills],
  );
  const totalPendientesMes = Math.max(0, totalFacturasMes - totalPagadasMes);
  const conteoPagadas = activeBills.filter((b) => b.estaPagadaEsteMes).length;
  const conteoPendientes = activeBills.filter((b) => !b.estaPagadaEsteMes).length;

  // Filtrado de la lista
  const filteredBills = React.useMemo(() => {
    let list = bills;
    if (filterStatus === "pendientes") {
      list = list.filter((b) => !b.estaPagadaEsteMes);
    } else if (filterStatus === "pagadas") {
      list = list.filter((b) => b.estaPagadaEsteMes);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (b) =>
          b.nombre.toLowerCase().includes(q) ||
          b.medioPagoNombre.toLowerCase().includes(q) ||
          (b.tipoGasto && b.tipoGasto.toLowerCase().includes(q)),
      );
    }

    // Ordenar: primero las pendientes (ordenadas por día de vencimiento), luego las pagadas
    return [...list].sort((a, b) => {
      if (a.estaPagadaEsteMes && !b.estaPagadaEsteMes) return 1;
      if (!a.estaPagadaEsteMes && b.estaPagadaEsteMes) return -1;
      return a.diaCobro - b.diaCobro;
    });
  }, [bills, filterStatus, searchQuery]);

  // Navegación de mes
  function handlePrevMonth() {
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m - 2, 1);
    const nextY = d.getFullYear();
    const nextM = String(d.getMonth() + 1).padStart(2, "0");
    setSelectedMonth(`${nextY}-${nextM}`);
  }

  function handleNextMonth() {
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m, 1);
    const nextY = d.getFullYear();
    const nextM = String(d.getMonth() + 1).padStart(2, "0");
    setSelectedMonth(`${nextY}-${nextM}`);
  }

  const formattedMonthName = React.useMemo(() => {
    const [y, m] = selectedMonth.split("-").map(Number);
    return `${MONTH_NAMES[m - 1]} ${y}`;
  }, [selectedMonth]);

  // Abrir Modal para Crear Factura
  function handleOpenCreateModal() {
    const defaultAcc = balances?.accounts[0]?.id ? `acc:${balances.accounts[0].id}` : "";
    const init: BillFormState = {
      nombre: "",
      tipoGasto: "servicios",
      valor: "",
      esVariable: false,
      diaCobro: 5,
      periodicidad: "mensual",
      sourceTarget: defaultAcc,
      categoria: "servicios",
      descripcion: "",
    };
    setInitialBillForm(init);
    setBillForm(init);
    setBillModalOpen(true);
  }

  // Abrir Modal para Editar Factura
  function handleOpenEditModal(b: ComputedSubscription) {
    let source = "";
    if (b.tarjetaId) source = `card:${b.tarjetaId}`;
    else if (b.cuentaId) source = `acc:${b.cuentaId}`;
    else if (b.bolsilloId) source = `pocket:${b.bolsilloId}`;

    const isVar = Boolean(b.esVariable || !b.valor || b.valor <= 0);
    const init: BillFormState = {
      id: b.id,
      nombre: b.nombre,
      tipoGasto: (b.tipoGasto as BillType) || "servicios",
      valor: isVar ? "" : b.valor,
      esVariable: isVar,
      diaCobro: b.diaCobro,
      periodicidad: b.periodicidad,
      sourceTarget: source,
      categoria: b.categoria || "servicios",
      descripcion: b.descripcion || "",
    };
    setInitialBillForm(init);
    setBillForm(init);
    setBillModalOpen(true);
  }

  // Guardar Factura
  async function handleSaveBill(e: React.FormEvent) {
    e.preventDefault();
    if (!billForm.nombre.trim()) return;
    const isVariable = Boolean(billForm.esVariable || !billForm.valor || Number(billForm.valor) <= 0);
    if (!isVariable && (!billForm.valor || Number(billForm.valor) <= 0)) return;

    setSavingBill(true);
    try {
      let tarjetaId: string | null = null;
      let cuentaId: string | null = null;
      let bolsilloId: string | null = null;

      if (billForm.sourceTarget.startsWith("card:")) {
        tarjetaId = billForm.sourceTarget.replace("card:", "");
      } else if (billForm.sourceTarget.startsWith("acc:")) {
        cuentaId = billForm.sourceTarget.replace("acc:", "");
      } else if (billForm.sourceTarget.startsWith("pocket:")) {
        bolsilloId = billForm.sourceTarget.replace("pocket:", "");
      }

      const payload = {
        nombre: billForm.nombre.trim(),
        tipoGasto: billForm.tipoGasto,
        valor: isVariable ? 0 : Number(billForm.valor),
        esVariable: isVariable,
        diaCobro: Number(billForm.diaCobro) || 1,
        periodicidad: billForm.periodicidad,
        tarjetaId,
        cuentaId,
        bolsilloId,
        categoria: billForm.categoria || "servicios",
        descripcion: billForm.descripcion.trim(),
        activa: true,
      };

      const isEdit = Boolean(billForm.id);
      const url = isEdit ? `/api/subscriptions/${billForm.id}` : "/api/subscriptions";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Error al guardar factura");
      }

      setBillModalOpen(false);
      showToast(isEdit ? "editing" : "saved", isEdit ? "Factura actualizada" : "Factura registrada");
      await loadBills();
      await onDataChange();
    } catch (err: unknown) {
      alert((err as Error).message || "No se pudo guardar la factura");
    } finally {
      setSavingBill(false);
    }
  }

  // Abrir Modal de Pago Rápido
  function handleOpenPayModal(b: ComputedSubscription) {
    let source = "";
    if (b.tarjetaId) source = `card:${b.tarjetaId}`;
    else if (b.cuentaId) source = `acc:${b.cuentaId}`;
    else if (b.bolsilloId) source = `pocket:${b.bolsilloId}`;
    else if (balances?.accounts[0]?.id) source = `acc:${balances.accounts[0].id}`;

    setPayForm({
      billId: b.id,
      nombre: b.nombre,
      monto: b.valor > 0 ? b.valor : "",
      fecha: getTodayISO(),
      sourceTarget: source,
      mes: selectedMonth,
      nota: `Pago factura: ${b.nombre} (${formattedMonthName})`,
    });
    setPayModalOpen(true);
  }

  // Confirmar Pago de Factura
  async function handleConfirmPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payForm.monto || Number(payForm.monto) <= 0) {
      alert("Debes ingresar el valor a pagar de la factura (debe ser mayor a 0)");
      return;
    }

    setPayingBill(true);
    try {
      const res = await fetch(`/api/subscriptions/${payForm.billId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monto: Number(payForm.monto),
          fecha: payForm.fecha,
          sourceTarget: payForm.sourceTarget,
          mes: payForm.mes,
          nota: payForm.nota,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "No se pudo registrar el pago");
      }

      setPayModalOpen(false);
      showToast("saved", `¡Factura de ${payForm.nombre} pagada con éxito!`);
      await loadBills();
      await onDataChange();
    } catch (err: unknown) {
      alert((err as Error).message || "Error al procesar el pago");
    } finally {
      setPayingBill(false);
    }
  }

  // Confirmar Reversión de Pago
  async function handleConfirmRevert() {
    if (!itemToRevert) return;
    try {
      const res = await fetch(`/api/subscriptions/${itemToRevert.id}/revert`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Error al revertir pago");

      showToast("deleted", "Pago de factura revertido");
      setItemToRevert(null);
      setRevertConfirmOpen(false);
      await loadBills();
      await onDataChange();
    } catch (err: unknown) {
      alert((err as Error).message || "No se pudo revertir el pago");
    }
  }

  // Confirmar Eliminación de Factura
  async function handleConfirmDelete() {
    if (!itemToDelete) return;
    try {
      const res = await fetch(`/api/subscriptions/${itemToDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Error al eliminar factura");

      showToast("deleted", `Factura "${itemToDelete.nombre}" eliminada`);
      setItemToDelete(null);
      setDeleteConfirmOpen(false);
      await loadBills();
      await onDataChange();
    } catch (err: unknown) {
      alert((err as Error).message || "No se pudo eliminar la factura");
    }
  }

  // Pausar o Activar Factura
  async function handleToggleActive(b: ComputedSubscription) {
    try {
      const res = await fetch(`/api/subscriptions/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activa: !b.activa }),
      });
      if (!res.ok) throw new Error("Error al cambiar estado");

      showToast("editing", b.activa ? "Factura pausada" : "Factura reactivada");
      await loadBills();
    } catch (err: unknown) {
      alert((err as Error).message || "No se pudo actualizar");
    }
  }

  const isBillFormDirty =
    billForm.nombre !== initialBillForm.nombre ||
    billForm.tipoGasto !== initialBillForm.tipoGasto ||
    billForm.valor !== initialBillForm.valor ||
    billForm.diaCobro !== initialBillForm.diaCobro ||
    billForm.sourceTarget !== initialBillForm.sourceTarget;

  return (
    <div className="space-y-6">
      {/* Cabecera Principal */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-xs">
              <ReceiptText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                Facturas y Gastos Fijos
              </h1>
              <p className="text-xs text-muted-foreground">
                Regístralos 1 sola vez (arriendo, planes, internet, servicios) y contrólalos como facturas por pagar cada mes.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {/* Selector de Mes */}
          <div className="flex items-center rounded-2xl border border-border/80 bg-card p-1 shadow-xs">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer transition-colors"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 px-3 text-xs font-semibold text-foreground">
              <Calendar className="h-3.5 w-3.5 text-emerald-500" />
              <span>{formattedMonthName}</span>
            </div>
            <button
              type="button"
              onClick={handleNextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer transition-colors"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Button
            type="button"
            onClick={handleOpenCreateModal}
            className="flex items-center gap-1.5 h-10 px-4 rounded-xl shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva Factura</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards del Mes */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Total a Pagar este Mes */}
        <div className="rounded-3xl border border-border/80 bg-card/90 p-4 shadow-sm backdrop-blur-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Total facturas del mes</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-500/10 text-slate-600 dark:text-slate-400">
              <CalendarClock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tracking-tight text-foreground">
              $ {formatWithThousandsDots(totalFacturasMes)}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {activeBills.length} facturas programadas en {formattedMonthName}
          </p>
        </div>

        {/* Ya Pagadas */}
        <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-4 shadow-sm backdrop-blur-xs">
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
            <span className="text-xs font-semibold">Ya pagadas este mes</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300">
              $ {formatWithThousandsDots(totalPagadasMes)}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
            {conteoPagadas} de {activeBills.length} facturas pagadas ({totalFacturasMes > 0 ? Math.round((totalPagadasMes / totalFacturasMes) * 100) : 0}%)
          </p>
        </div>

        {/* Pendientes por Pagar */}
        <div className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-4 shadow-sm backdrop-blur-xs">
          <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
            <span className="text-xs font-semibold">Pendientes por pagar</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tracking-tight text-amber-700 dark:text-amber-300">
              $ {formatWithThousandsDots(totalPendientesMes)}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-amber-700/80 dark:text-amber-300/80">
            {conteoPendientes} facturas listas para pagar
          </p>
        </div>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-muted/60 p-1 border border-border/50">
          <button
            type="button"
            onClick={() => setFilterStatus("todas")}
            className={cn(
              "rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
              filterStatus === "todas"
                ? "bg-card text-foreground shadow-xs border border-border/60"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Todas ({bills.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("pendientes")}
            className={cn(
              "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
              filterStatus === "pendientes"
                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 shadow-xs border border-amber-500/30"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span>Pendientes</span>
            {conteoPendientes > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                {conteoPendientes}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("pagadas")}
            className={cn(
              "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
              filterStatus === "pagadas"
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shadow-xs border border-emerald-500/30"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span>Pagadas ({conteoPagadas})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre o medio..."
            className="pl-9 h-9 text-xs"
          />
        </div>
      </div>

      {/* Lista de Facturas y Gastos Fijos */}
      {loading ? (
        <div className="flex h-48 items-center justify-center rounded-3xl border border-dashed border-border bg-card/40">
          <p className="text-xs text-muted-foreground animate-pulse">Cargando tus facturas fijas...</p>
        </div>
      ) : filteredBills.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/40 p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-3">
            <ReceiptText className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            {searchQuery
              ? "No se encontraron facturas con esa búsqueda"
              : filterStatus === "pendientes"
                ? "¡Excelente! No tienes facturas pendientes este mes"
                : "No tienes gastos fijos registrados todavía"}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm">
            {searchQuery
              ? "Prueba con otro término o limpia el buscador."
              : "Registra aquí tu arriendo, planes de celular, internet, energía o suscripciones para controlarlos mes a mes sin anotarlos manualmente cada vez."}
          </p>
          {!searchQuery && (
            <Button
              type="button"
              onClick={handleOpenCreateModal}
              className="mt-4 flex items-center gap-1.5 rounded-xl h-9 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Registrar mi primer gasto fijo</span>
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredBills.map((b) => {
            const billTypeKey = ((b.tipoGasto as BillType) in BILL_TYPE_CONFIG
              ? b.tipoGasto
              : "servicios") as BillType;
            const config = BILL_TYPE_CONFIG[billTypeKey];

            const isPaid = b.estaPagadaEsteMes;
            const isOverdue = !isPaid && b.estadoFactura === "vencida";
            const daysLeft = b.diasParaVencer ?? 0;

            return (
              <div
                key={b.id}
                className={cn(
                  "relative flex flex-col justify-between rounded-3xl border p-4.5 transition-all duration-200 shadow-xs",
                  isPaid
                    ? "border-emerald-500/30 bg-emerald-500/[0.03] hover:border-emerald-500/50"
                    : isOverdue
                      ? "border-rose-500/30 bg-rose-500/[0.03] hover:border-rose-500/50"
                      : "border-border/80 bg-card hover:border-slate-300 dark:hover:border-slate-700",
                )}
              >
                <div>
                  {/* Encabezado de la Factura: Icono + Nombre + Estado */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border shadow-2xs",
                          config.colorClass,
                        )}
                      >
                        {config.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm sm:text-base text-foreground truncate">
                            {b.nombre}
                          </h4>
                          <span
                            className={cn(
                              "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                              config.badgeClass,
                            )}
                          >
                            {config.label}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Medio habitual: <strong className="text-foreground/80">{b.medioPagoNombre}</strong>
                        </p>
                      </div>
                    </div>

                    {/* Acciones de edición / menú */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(b)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer transition-colors"
                        title="Editar factura"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setItemToDelete(b);
                          setDeleteConfirmOpen(true);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer transition-colors"
                        title="Eliminar factura"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Estado de Pago del Mes */}
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted/30 border border-border/50 px-3 py-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        Vence: <strong>Día {b.diaCobro} de cada mes</strong>
                      </span>
                    </div>

                    {/* Badges de Estado */}
                    {isPaid ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        Pagada {b.ultimoPagoFecha ? `(${b.ultimoPagoFecha.slice(8, 10)} ${MONTH_NAMES[Number(b.ultimoPagoFecha.slice(5, 7)) - 1]?.slice(0, 3)})` : ""}
                      </span>
                    ) : isOverdue ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-500/25 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                        <AlertCircle className="h-3 w-3" />
                        Venció {Math.abs(daysLeft)} {Math.abs(daysLeft) === 1 ? "día" : "días"} atrás
                      </span>
                    ) : daysLeft === 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="h-3 w-3" />
                        ¡Vence hoy!
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 border border-sky-500/25 px-2.5 py-0.5 text-[11px] font-bold text-sky-600 dark:text-sky-400">
                        <Clock className="h-3 w-3" />
                        Vence en {daysLeft} {daysLeft === 1 ? "día" : "días"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer de la Card: Monto en Grande y Botón de Pago Rápido */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-border/60 pt-3">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Monto a pagar
                    </span>
                    {b.valor > 0 && !b.esVariable ? (
                      <p className="font-mono text-lg font-bold text-foreground">
                        $ {formatWithThousandsDots(isPaid && b.ultimoPagoMonto ? b.ultimoPagoMonto : b.valor)}
                      </p>
                    ) : (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="rounded-lg bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                          {isPaid && b.ultimoPagoMonto
                            ? `$ ${formatWithThousandsDots(b.ultimoPagoMonto)}`
                            : "Valor variable"}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    {isPaid ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setItemToRevert(b);
                          setRevertConfirmOpen(true);
                        }}
                        className="flex items-center gap-1 rounded-xl text-xs text-muted-foreground hover:text-rose-600 border-border/80"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Revertir pago</span>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleOpenPayModal(b)}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-3.5 shadow-sm shadow-emerald-600/20"
                      >
                        <HandCoins className="h-3.5 w-3.5" />
                        <span>Pagar Factura</span>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          MODAL 1: REGISTRAR / EDITAR FACTURA O GASTO FIJO (1 SOLA VEZ)
         ===================================================================== */}
      <Modal
        open={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        isDirty={isBillFormDirty}
        size="lg"
        icon={<ReceiptText className="h-5 w-5 text-emerald-500" />}
        title={billForm.id ? "Editar Factura / Gasto Fijo" : "Nueva Factura o Gasto Fijo"}
        description="Se registrará 1 sola vez y aparecerá automáticamente cada mes como factura por pagar."
      >
        <form onSubmit={handleSaveBill} className="space-y-4">
          {/* Selector de Tipo de Gasto Fijo */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Tipo de Factura / Categoría *
            </label>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(
                [
                  "arriendo",
                  "servicios",
                  "telefonia",
                  "internet",
                  "suscripcion",
                  "salud",
                  "educacion",
                  "otro",
                ] as const
              ).map((typeKey) => {
                const conf = BILL_TYPE_CONFIG[typeKey];
                const selected = billForm.tipoGasto === typeKey;
                return (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => {
                      setBillForm((prev) => ({
                        ...prev,
                        tipoGasto: typeKey,
                        categoria:
                          typeKey === "arriendo"
                            ? "vivienda"
                            : typeKey === "servicios"
                              ? "servicios"
                              : typeKey === "telefonia" || typeKey === "internet"
                                ? "comunicaciones"
                                : typeKey === "suscripcion"
                                  ? "suscripciones"
                                  : typeKey === "salud"
                                    ? "salud"
                                    : "general",
                      }));
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-xl p-2 text-left text-xs transition-all cursor-pointer border",
                      selected
                        ? "bg-card border-emerald-500 ring-2 ring-emerald-500/20 font-bold text-foreground shadow-xs"
                        : "border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/40 hover:text-foreground",
                    )}
                  >
                    <span className={conf.colorClass}>{conf.icon}</span>
                    <span className="truncate">{conf.label.split("/")[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Factura con valor variable */}
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3 flex items-start gap-2.5">
            <input
              type="checkbox"
              id="bill-is-variable"
              checked={Boolean(billForm.esVariable)}
              onChange={(e) => {
                const checked = e.target.checked;
                setBillForm((prev) => ({
                  ...prev,
                  esVariable: checked,
                  valor: checked ? "" : prev.valor,
                }));
              }}
              className="mt-0.5 h-4 w-4 rounded border-amber-400 text-amber-600 focus:ring-amber-500 cursor-pointer"
            />
            <label htmlFor="bill-is-variable" className="text-xs text-foreground font-medium cursor-pointer">
              <strong>Servicio público con valor variable</strong>
              <p className="text-[11px] text-muted-foreground font-normal mt-0.5">
                Marca esta casilla si el recibo varía cada mes (EPM, agua, luz, gas, etc.). Te permite registrar la factura sin valor y cuando le des a pagar en Inicio será obligatorio ingresar el monto exacto del mes.
              </p>
            </label>
          </div>

          {/* Nombre y Monto */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Nombre de la Factura *
              </label>
              <Input
                value={billForm.nombre}
                onChange={(e) =>
                  setBillForm((prev) => ({ ...prev, nombre: e.target.value }))
                }
                placeholder="Ej. EPM, Arriendo, Plan Claro, Internet..."
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {billForm.esVariable
                  ? "Monto estimado (Opcional si es variable)"
                  : "Monto habitual mensual *"}
              </label>
              <CurrencyInput
                value={billForm.valor}
                onChange={(val) =>
                  setBillForm((prev) => ({ ...prev, valor: val }))
                }
                placeholder={billForm.esVariable ? "Dejar vacío si es variable" : "1.200.000"}
                required={!billForm.esVariable}
              />
            </div>
          </div>

          {/* Día de Pago del Mes y Medio de Pago Preferido */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Día de pago / vencimiento del mes *
              </label>
              <NumberInput
                value={billForm.diaCobro}
                onChange={(val) =>
                  setBillForm((prev) => ({
                    ...prev,
                    diaCobro: val !== "" && val > 31 ? 31 : val,
                  }))
                }
                maxDigits={2}
                placeholder="5"
                suffix="de cada mes"
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Día en que vence la factura para avisarte a tiempo.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Cuenta o Tarjeta predeterminada (opcional)
              </label>
              <SearchableSelect
                options={[
                  {
                    value: "",
                    label: "Elegir al momento de pagar",
                    description: "Se te preguntará cada mes de dónde pagar",
                    icon: <Layers className="h-4 w-4" />,
                  },
                  ...paymentSourceOptions,
                ]}
                value={billForm.sourceTarget}
                onChange={(val) =>
                  setBillForm((prev) => ({ ...prev, sourceTarget: val }))
                }
                placeholder="Elegir al momento de pagar..."
                searchPlaceholder="Buscar cuenta o tarjeta..."
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 pt-4 mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setBillModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                !billForm.nombre.trim() ||
                (!billForm.esVariable && (!billForm.valor || Number(billForm.valor) <= 0)) ||
                savingBill
              }
            >
              {savingBill
                ? "Guardando..."
                : billForm.id
                  ? "Guardar cambios"
                  : billForm.esVariable
                    ? "Registrar factura variable"
                    : "Registrar factura fija"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* =====================================================================
          MODAL 2: PAGAR FACTURA (1 CLIC)
         ===================================================================== */}
      <Modal
        open={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        size="md"
        icon={<CheckCircle2 className="h-5 w-5 text-emerald-500" />}
        title={`Pagar: ${payForm.nombre}`}
        description={`Registrar el pago de ${formattedMonthName}. Descontará automáticamente el saldo de tu cuenta o tarjeta seleccionada.`}
      >
        <form onSubmit={handleConfirmPayment} className="space-y-4">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Periodo a pagar:
              </span>
              <span className="font-bold text-xs text-foreground bg-card px-2 py-0.5 rounded-lg border border-border/60">
                {formattedMonthName}
              </span>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Monto a pagar hoy * <span className="text-rose-500 font-bold">(Obligatorio)</span></span>
                <span className="text-[10px] text-muted-foreground font-normal">COP ($)</span>
              </label>
              <CurrencyInput
                value={payForm.monto}
                onChange={(val) =>
                  setPayForm((prev) => ({ ...prev, monto: val }))
                }
                placeholder="Ingresa el valor del recibo"
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Ingresa el valor exacto facturado para este mes.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Fecha del pago *
              </label>
              <DatePicker
                value={payForm.fecha}
                onChange={(val) =>
                  setPayForm((prev) => ({ ...prev, fecha: val }))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              ¿De qué Cuenta o Tarjeta sale el dinero? *
            </label>
            <SearchableSelect
              options={paymentSourceOptions}
              value={payForm.sourceTarget}
              onChange={(val) =>
                setPayForm((prev) => ({ ...prev, sourceTarget: val }))
              }
              placeholder="Seleccionar cuenta de ahorros, bolsillo o tarjeta..."
              searchPlaceholder="Buscar medio de pago..."
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 pt-4 mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setPayModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!payForm.monto || payForm.monto <= 0 || !payForm.sourceTarget || payingBill}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              {payingBill ? "Registrando pago..." : "Confirmar y pagar factura"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* =====================================================================
          MODAL 3: CONFIRMAR ELIMINACIÓN DE FACTURA
         ===================================================================== */}
      <Modal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        size="sm"
        icon={<AlertTriangle className="h-5 w-5 text-rose-500" />}
        title="¿Eliminar esta factura?"
        description="Esta acción eliminará el gasto fijo programado. No afectará los pagos ya registrados en el historial de movimientos."
      >
        <div className="space-y-4">
          <p className="text-xs text-foreground">
            ¿Estás seguro de que deseas eliminar permanentemente la factura{" "}
            <strong>&ldquo;{itemToDelete?.nombre}&rdquo;</strong>?
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={handleConfirmDelete}
            >
              Sí, eliminar
            </Button>
          </div>
        </div>
      </Modal>

      {/* =====================================================================
          MODAL 4: CONFIRMAR REVERSIÓN DE PAGO
         ===================================================================== */}
      <Modal
        open={revertConfirmOpen}
        onClose={() => setRevertConfirmOpen(false)}
        size="sm"
        icon={<RotateCcw className="h-5 w-5 text-amber-500" />}
        title="¿Revertir pago de factura?"
        description="La factura volverá a quedar marcada como pendiente en este mes y se borrará el movimiento de gasto asociado."
      >
        <div className="space-y-4">
          <p className="text-xs text-foreground">
            ¿Deseas desmarcar como pagada la factura{" "}
            <strong>&ldquo;{itemToRevert?.nombre}&rdquo;</strong> para el periodo{" "}
            <strong>{formattedMonthName}</strong>?
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRevertConfirmOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={handleConfirmRevert}
            >
              Sí, revertir pago
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
