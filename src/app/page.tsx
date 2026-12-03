"use client";

import * as React from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  Briefcase,
  Building2,
  Calculator,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Database,
  Filter,
  FolderKanban,
  HandCoins,
  Landmark,
  Layers,
  LayoutDashboard,
  Link2,
  Menu,
  Pencil,
  PiggyBank,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Utensils,
  Wallet,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import { LogoutButton } from "@/components/logout-button";
import { useToast } from "@/components/ui/action-toast";
import { Phase3Section } from "@/components/phase3-section";
import { Phase4Section } from "@/components/phase4-section";
import { Phase5Section } from "@/components/phase5-section";
import { BillsSection } from "@/components/bills-section";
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
import { cn } from "@/lib/utils";
import type {
  BalancesSummary,
  ComputedAccountBalance,
  ComputedCardUsage,
  ComputedPocketBalance,
  ComputedSubscription,
  CustomCategory,
  ReceivablesSummary,
  Transaction,
} from "@/lib/store";

type MovementType = "ingreso" | "gasto" | "transferencia" | "retiro";
type ProductCategoryTab = "todas" | "cuentas" | "tarjetas" | "bolsillos";
type AppViewId =
  | "resumen"
  | "cuentas"
  | "bolsillos"
  | "tarjetas"
  | "facturas"
  | "movimientos"
  | "cuotas"
  | "amigos"
  | "analitica";

const CATEGORY_OPTIONS: SelectOption[] = [
  {
    value: "ara",
    label: "Ara",
    description: "Supermercado y compras en Tiendas Ara",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  {
    value: "d1",
    label: "D1",
    description: "Supermercado y mercado diario en D1",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  {
    value: "dollarcity",
    label: "Dollarcity",
    description: "Artículos de hogar, aseo y variedades",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  {
    value: "exito",
    label: "Exito",
    description: "Mercado, despensa y compras en Éxito",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  {
    value: "gasolina",
    label: "Gasolina",
    description: "Tanqueo de gasolina, parqueaderos y peajes",
    icon: <Zap className="h-4 w-4" />,
  },
  {
    value: "gatos",
    label: "Gatos",
    description: "Comida, arena, veterinario y cuidados de gatos",
    icon: <Sparkles className="h-4 w-4" />,
  },
  {
    value: "otros",
    label: "Otros",
    description: "Otros gastos varios",
    icon: <Layers className="h-4 w-4" />,
  },
  {
    value: "restaurante",
    label: "Restaurante",
    description: "Almuerzos, cenas, cafés y domicilios",
    icon: <Utensils className="h-4 w-4" />,
  },
  {
    value: "retiro_efectivo",
    label: "Retiro en efectivo",
    description: "Retiro de cajero o corresponsal (suma a tu Efectivo en mano)",
    icon: <Banknote className="h-4 w-4" />,
  },
  {
    value: "ropa_accesorios",
    label: "Ropa y accesorios",
    description: "Prendas de vestir, calzado y accesorios",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  {
    value: "simona",
    label: "Simona",
    description: "Gastos y cuidados de Simona",
    icon: <Sparkles className="h-4 w-4" />,
  },
  {
    value: "super_bosque_robledal",
    label: "Super Bosque Robledal",
    description: "Mercado y compras en Super Bosque Robledal",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  {
    value: "tecnologia",
    label: "Tecnología",
    description: "Equipos, gadgets, software y accesorios tech",
    icon: <Zap className="h-4 w-4" />,
  },
];

const INCOME_CATEGORY_OPTIONS: SelectOption[] = [
  {
    value: "salario",
    label: "Salario / Nómina",
    description: "Sueldo laboral quincenal o mensual",
    badge: "Laboral",
    icon: <Landmark className="h-4 w-4 text-emerald-500" />,
  },
  {
    value: "honorarios",
    label: "Honorarios / Freelance",
    description: "Servicios profesionales o consultorías",
    badge: "Independiente",
    icon: <Briefcase className="h-4 w-4 text-sky-500" />,
  },
  {
    value: "negocio",
    label: "Ventas o Negocio",
    description: "Ingresos por ventas de productos o comercio",
    badge: "Comercial",
    icon: <TrendingUp className="h-4 w-4 text-indigo-500" />,
  },
  {
    value: "rendimientos",
    label: "Rendimientos / Intereses",
    description: "Rentabilidad Nu, Lulo, CDT o rendimientos",
    badge: "Inversión",
    icon: <PiggyBank className="h-4 w-4 text-amber-500" />,
  },
  {
    value: "amigo_pago",
    label: "Abono o Pago de Amigo",
    description: "Dinero recibido de préstamos o cobros",
    badge: "Cobro",
    icon: <Users className="h-4 w-4 text-teal-500" />,
  },
  {
    value: "otro_ingreso",
    label: "Otro Ingreso / Regalo",
    description: "Cualquier otra entrada de dinero",
    badge: "General",
    icon: <Sparkles className="h-4 w-4 text-emerald-500" />,
  },
];

const CATEGORY_GROUP_OPTIONS: SelectOption[] = [
  { value: "Mercado", label: "Mercado y Supermercados", badge: "Mercado" },
  { value: "Restaurante", label: "Restaurante y Comidas", badge: "Comida" },
  { value: "Transporte", label: "Gasolina y Transporte", badge: "Transporte" },
  { value: "Hogar y Compras", label: "Hogar, Dollarcity y Compras", badge: "Hogar" },
  { value: "Simona / Mascota", label: "Simona / Mascota / Personal", badge: "Simona" },
  { value: "Servicios", label: "Servicios y Suscripciones", badge: "Fijo" },
  { value: "Vivienda", label: "Vivienda y Arriendo", badge: "Vivienda" },
  { value: "Negocio", label: "Negocio", badge: "Negocio" },
  { value: "Avance", label: "Avance de Tarjeta", badge: "Avance" },
  { value: "Ingreso", label: "Ingresos", badge: "Ingreso" },
  { value: "Otro", label: "Otra Categoría", badge: "Otro" },
];

const FILTER_CATEGORY_OPTIONS: SelectOption[] = [
  {
    value: "todas",
    label: "Todas las categorías",
    description: "Mostrar todos los rubros",
    icon: <Layers className="h-4 w-4" />,
  },
  ...CATEGORY_OPTIONS,
];

const ACCOUNT_TYPE_OPTIONS: SelectOption[] = [
  {
    value: "banco",
    label: "Cuenta de Ahorros / Bancaria",
    description: "Bancolombia, Davivienda, Nu, Lulo Bank, etc.",
    badge: "Ahorros",
    icon: <Landmark className="h-4 w-4" />,
  },
  {
    value: "billetera",
    label: "Billetera Digital",
    description: "Nequi, DaviPlata, Dale!, Movii",
    badge: "Billetera",
    icon: <Wallet className="h-4 w-4" />,
  },
  {
    value: "efectivo",
    label: "Efectivo Físico",
    description: "Dinero en billetera o caja menor",
    badge: "Efectivo",
    icon: <Banknote className="h-4 w-4" />,
  },
];

const POCKET_TYPE_OPTIONS: SelectOption[] = [
  {
    value: "ahorro",
    label: "Bolsillo de Ahorro",
    description: "Fondo de emergencia, viajes, metas",
    badge: "Personal",
    icon: <PiggyBank className="h-4 w-4" />,
  },
  {
    value: "negocio",
    label: "Bolsillo del Negocio",
    description: "Separa ingresos y capital del negocio",
    badge: "Negocio",
    icon: <Briefcase className="h-4 w-4" />,
  },
];

const CARD_GRADIENTS = [
  "from-slate-900 via-slate-800 to-indigo-950",
  "from-emerald-950 via-teal-900 to-slate-900",
  "from-violet-950 via-indigo-900 to-slate-900",
  "from-amber-950 via-stone-900 to-slate-900",
];

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const MONTH_NAMES_ES = [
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

const MONTH_SHORT_ES = [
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

function formatYearMonthLabel(ym: string, short = false): string {
  const [yStr, mStr] = ym.split("-");
  const mIdx = Number(mStr) - 1;
  if (!yStr || Number.isNaN(mIdx) || mIdx < 0 || mIdx > 11) return ym;
  return `${short ? MONTH_SHORT_ES[mIdx] : MONTH_NAMES_ES[mIdx]} ${yStr}`;
}

function getExtractoMonthInfo(
  fechaISO: string,
  diaCorte: number,
): { ym: string; label: string; shortLabel: string; diaCorte: number; diaFinCiclo: number } {
  const y = Number(fechaISO.slice(0, 4));
  const m = Number(fechaISO.slice(5, 7));
  const d = Number(fechaISO.slice(8, 10));
  let targetY = y || new Date().getFullYear();
  let targetM = m || new Date().getMonth() + 1;
  // El ciclo va desde el día de corte hasta el día anterior del mes siguiente (ej. 19 al 18).
  // Compras en el mismo día de corte o después (>= diaCorte) entran al extracto del mes siguiente.
  if (d >= diaCorte) {
    if (targetM === 12) {
      targetY += 1;
      targetM = 1;
    } else {
      targetM += 1;
    }
  }
  const ym = `${targetY}-${String(targetM).padStart(2, "0")}`;
  return {
    ym,
    label: formatYearMonthLabel(ym, false),
    shortLabel: formatYearMonthLabel(ym, true),
    diaCorte,
    diaFinCiclo: diaCorte > 1 ? diaCorte - 1 : 30,
  };
}

export type MovementModalTab =
  | "gasto"
  | "cuotas"
  | "suscripcion"
  | "ingreso"
  | "transferencia"
  | "retiro";

interface MovementFormState {
  id?: string;
  modalTab: MovementModalTab;
  tipo: MovementType;
  gastoMedio: "cuenta" | "tarjeta" | "efectivo";
  ingresoMedio: "cuenta" | "efectivo";
  transferenciaModo: "cuentas" | "cuenta_bolsillo" | "efectivo_cuenta";
  bolsilloDireccion: "a_bolsillo" | "desde_bolsillo";
  monto: number | "";
  fecha: string;
  sourceTarget: string;
  cuentaDestinoId: string;
  bolsilloId: string;
  categoria: string;
  cuotasTarjeta: number | "";
  cuotasPagadasTarjeta: number | "";
  tasaEATarjeta: number | "";
  esAvance: boolean;
  esPropia: boolean;
  amigoAsignado: string;
  suscripcionPeriodicidad: "mensual" | "anual";
  suscripcionDiaCobro: number | "";
  yaIncluidoEnDeudaInicial: boolean;
  nota: string;
  textoOriginal: string;
  esGastoFijo?: boolean;
}

const TOPE_BAJO_MONTO_4X1000_DEFAULT = 3404310; // 65 UVT Colombia 2026 ($52.374 x 65)

interface AccountFormState {
  id?: string;
  nombre: string;
  tipo: "banco" | "billetera" | "efectivo";
  saldoInicial: number | "";
  fechaInicial: string;
  esBajoMonto: boolean;
  tope4x1000Mensual: number | "";
}

interface CardFormState {
  id?: string;
  nombre: string;
  cupo: number | "";
  cupoDisponibleInput: number | "";
  deudaInicial: number | "";
  pagoMinimoMes: number | "";
  diaCorte: number | "";
  diaPago: number | "";
  costoAvance: number | "";
  ultimos4Digitos: number | "";
  cuentaAsociadaId: string;
}

interface PocketFormState {
  id?: string;
  nombre: string;
  cuentaId: string;
  tipo: "ahorro" | "negocio";
  saldoInicial: number | "";
  meta: number | "";
}

export default function Home() {
  const [summary, setSummary] = React.useState<BalancesSummary | null>(null);
  const [receivablesSummary, setReceivablesSummary] =
    React.useState<ReceivablesSummary | null>(null);
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [pendingBillsCount, setPendingBillsCount] = React.useState(0);
  const [monthlyBills, setMonthlyBills] = React.useState<ComputedSubscription[]>(
    [],
  );
  const [customCategories, setCustomCategories] = React.useState<
    CustomCategory[]
  >([]);
  const [categoryModalOpen, setCategoryModalOpen] = React.useState(false);
  const [newCategoryForm, setNewCategoryForm] = React.useState({
    nombre: "",
    grupo: "Mercado",
    descripcion: "",
  });
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const { showToast } = useToast();

  // Vista activa del menú lateral (para no tener todo el aplicativo en una sola página)
  const [activeView, setActiveView] = React.useState<AppViewId>("resumen");
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  // Acordeón de Productos en el Menú Lateral
  const [navProductsOpen, setNavProductsOpen] = React.useState(true);

  // Acordeón de productos en la vista principal (Cuentas, Tarjetas, Bolsillos)
  const [expandedProductSections, setExpandedProductSections] = React.useState<{
    cuentas: boolean;
    tarjetas: boolean;
    bolsillos: boolean;
  }>({
    cuentas: false,
    tarjetas: false,
    bolsillos: false,
  });

  const toggleProductSection = (section: "cuentas" | "tarjetas" | "bolsillos") => {
    setExpandedProductSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Categoría activa del apartado visual de productos (Todas | Cuentas Bancarias | Tarjetas | Bolsillos)
  const [productCategoryTab, setProductCategoryTab] =
    React.useState<ProductCategoryTab>("todas");

  // Filtros de movimientos
  const [searchQuery, setSearchQuery] = React.useState("");
  const [filterCategory, setFilterCategory] = React.useState("todas");
  const [filterType, setFilterType] = React.useState<"todos" | MovementType>(
    "todos",
  );
  const [filterAccountOrCard, setFilterAccountOrCard] = React.useState("todos");

  // Modal de Movimiento (Crear o Editar)
  const [txModalOpen, setTxModalOpen] = React.useState(false);
  const [initialTxForm, setInitialTxForm] = React.useState<MovementFormState>({
    modalTab: "gasto",
    tipo: "gasto",
    gastoMedio: "cuenta",
    ingresoMedio: "cuenta",
    transferenciaModo: "cuentas",
    bolsilloDireccion: "a_bolsillo",
    monto: "",
    fecha: "2026-12-02",
    sourceTarget: "",
    cuentaDestinoId: "",
    bolsilloId: "ninguno",
    categoria: "restaurante",
    cuotasTarjeta: 1,
    cuotasPagadasTarjeta: 0,
    tasaEATarjeta: 0,
    esAvance: false,
    esPropia: true,
    amigoAsignado: "",
    suscripcionPeriodicidad: "mensual",
    suscripcionDiaCobro: 1,
    yaIncluidoEnDeudaInicial: false,
    nota: "",
    textoOriginal: "",
    esGastoFijo: false,
  });
  const [txForm, setTxForm] = React.useState<MovementFormState>(initialTxForm);

  // Modal de Entidad (Cuenta de Ahorros / Tarjeta de Crédito / Bolsillo)
  const [entityModalOpen, setEntityModalOpen] = React.useState(false);
  const [entityTab, setEntityTab] = React.useState<
    "account" | "card" | "pocket"
  >("account");

  const [initialAccountForm, setInitialAccountForm] =
    React.useState<AccountFormState>({
      nombre: "",
      tipo: "banco",
      saldoInicial: "",
      fechaInicial: "2026-11-24",
      esBajoMonto: false,
      tope4x1000Mensual: TOPE_BAJO_MONTO_4X1000_DEFAULT,
    });
  const [accountForm, setAccountForm] =
    React.useState<AccountFormState>(initialAccountForm);

  const [initialCardForm, setInitialCardForm] = React.useState<CardFormState>({
    nombre: "",
    cupo: "",
    cupoDisponibleInput: "",
    deudaInicial: "",
    pagoMinimoMes: "",
    diaCorte: "",
    diaPago: "",
    costoAvance: "",
    ultimos4Digitos: "",
    cuentaAsociadaId: "",
  });
  const [cardForm, setCardForm] =
    React.useState<CardFormState>(initialCardForm);

  // Modal para Pagar Tarjeta de Crédito desde una Cuenta de Ahorros
  const [payCardModalOpen, setPayCardModalOpen] = React.useState(false);
  const [payCardForm, setPayCardForm] = React.useState({
    tarjetaId: "",
    tarjetaNombre: "",
    deudaActual: 0,
    pagoMinimo: 0,
    cuentaId: "",
    monto: "" as number | "",
    fecha: "2026-11-24",
    nota: "",
    marcarAmigosPagados: true,
  });

  // Modal para Ajustar Tarjeta con Extracto Bancario
  const [adjustStatementModalOpen, setAdjustStatementModalOpen] =
    React.useState(false);
  const [adjustStatementForm, setAdjustStatementForm] = React.useState({
    tarjetaId: "",
    tarjetaNombre: "",
    deudaActual: 0,
    deudaExtracto: "" as number | "",
    pagoMinimoMes: "" as number | "",
    fechaCorte: "2026-11-24",
  });

  // Modal para Registrar Abono a Amigo desde el Inicio
  const [friendAbonoModalOpen, setFriendAbonoModalOpen] = React.useState(false);
  const [friendAbonoForm, setFriendAbonoForm] = React.useState({
    receivableId: "",
    amigo: "",
    concepto: "",
    saldoPendiente: 0,
    cuotaMes: 0,
    monto: "" as number | "",
    cuentaId: "",
    fecha: "2026-11-24",
    nota: "",
  });

  // Modal para Pagar Factura desde el Inicio
  const [billPayModalOpen, setBillPayModalOpen] = React.useState(false);
  const [billPayForm, setBillPayForm] = React.useState<{
    subId: string;
    nombre: string;
    valor: number | "";
    cuentaId: string;
    tarjetaId: string;
    fecha: string;
    medioPagoNombre: string;
    esVariable?: boolean;
    mesObjetivo?: string;
  }>({
    subId: "",
    nombre: "",
    valor: "",
    cuentaId: "",
    tarjetaId: "",
    fecha: "2026-11-24",
    medioPagoNombre: "",
    esVariable: false,
    mesObjetivo: "",
  });

  // Modal de confirmación estilizado para eliminaciones (reemplaza window.confirm)
  const [deleteDialog, setDeleteDialog] = React.useState<{
    open: boolean;
    title: string;
    description: string;
    highlightLabel?: string;
    highlightValue?: string;
    confirmLabel?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [deletingItem, setDeletingItem] = React.useState(false);

  const [initialPocketForm, setInitialPocketForm] =
    React.useState<PocketFormState>({
      nombre: "",
      cuentaId: "",
      tipo: "ahorro",
      saldoInicial: "",
      meta: "",
    });
  const [pocketForm, setPocketForm] =
    React.useState<PocketFormState>(initialPocketForm);

  const loadData = React.useCallback(async () => {
    try {
      const ts = Date.now();
      const [balRes, txRes, catRes, recRes, subRes] = await Promise.all([
        fetch(`/api/balances?_t=${ts}`, { cache: "no-store" }),
        fetch(`/api/transactions?_t=${ts}`, { cache: "no-store" }),
        fetch(`/api/categories?_t=${ts}`, { cache: "no-store" }),
        fetch(`/api/receivables?_t=${ts}`, { cache: "no-store" }),
        fetch(`/api/subscriptions?_t=${ts}`, { cache: "no-store" }),
      ]);
      if (balRes.ok) {
        const balData = (await balRes.json()) as BalancesSummary;
        setSummary(balData);
      }
      if (txRes.ok) {
        const txData = (await txRes.json()) as { transactions: Transaction[] };
        setTransactions(txData.transactions);
      }
      if (catRes.ok) {
        const catData = (await catRes.json()) as {
          categories: CustomCategory[];
        };
        setCustomCategories(catData.categories ?? []);
      }
      if (recRes.ok) {
        const recData = (await recRes.json()) as ReceivablesSummary;
        setReceivablesSummary(recData);
      }
      if (subRes.ok) {
        const subData = await subRes.json();
        setPendingBillsCount(subData.summary?.conteoPendientes ?? 0);
        setMonthlyBills(subData.subscriptions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Lista combinada de Categorías ordenada alfabéticamente (A → Z)
  const allCategoryOptions = React.useMemo<SelectOption[]>(() => {
    const customOpts: SelectOption[] = customCategories.map((c) => ({
      value: c.slug,
      label: c.nombre,
      description: c.descripcion || `${c.grupo} · Personalizada`,
      badge: c.grupo,
      icon: <Sparkles className="h-4 w-4" />,
    }));
    return [...CATEGORY_OPTIONS, ...customOpts].sort((a, b) =>
      a.label.localeCompare(b.label, "es", { sensitivity: "base" }),
    );
  }, [customCategories]);

  const allFilterCategoryOptions = React.useMemo<SelectOption[]>(() => {
    return [
      {
        value: "todas",
        label: "Todas las categorías y comercios",
        description: "Mostrar todos los rubros",
        icon: <Layers className="h-4 w-4" />,
      },
      ...allCategoryOptions,
    ];
  }, [allCategoryOptions]);

  async function handleCreateCustomCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategoryForm.nombre.trim() || saving) return;
    setSaving(true);
    setFormError(null);
    showToast("saving", "Guardando categoría...");
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: newCategoryForm.nombre.trim(),
          grupo: newCategoryForm.grupo,
          descripcion: newCategoryForm.descripcion.trim() || undefined,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { category: CustomCategory };
        setCustomCategories((prev) => [...prev, data.category]);
        setTxForm((prev) => ({ ...prev, categoria: data.category.slug }));
        setNewCategoryForm({ nombre: "", grupo: "Mercado", descripcion: "" });
        showToast("saved", `¡Categoría "${data.category.nombre}" guardada!`);
      } else {
        const err = await res.json().catch(() => null);
        const msg = err?.error ?? "No se pudo guardar la categoría";
        setFormError(msg);
        showToast("error", msg);
      }
    } catch {
      setFormError("Error de conexión al guardar la categoría");
      showToast("error", "Error de conexión");
    } finally {
      setSaving(false);
    }
  }

  function handleDeleteCustomCategory(id: string) {
    const cat = customCategories.find((c) => c.id === id);
    setDeleteDialog({
      open: true,
      title: "Eliminar categoría",
      description:
        "¿Seguro que deseas eliminar esta categoría personalizada? Los movimientos ya registrados conservarán su etiqueta.",
      highlightLabel: cat?.nombre ?? "Categoría personalizada",
      confirmLabel: "Sí, eliminar categoría",
      onConfirm: async () => {
        setCustomCategories((prev) => prev.filter((c) => c.id !== id));
        await fetch(`/api/categories/${id}`, { method: "DELETE" });
        showToast("deleted", "Categoría eliminada");
      },
    });
  }

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  // Cuenta de efectivo principal ("Efectivo en mano") y solo cuentas bancarias/billeteras
  const cashAccount = React.useMemo(
    () => summary?.accounts.find((a) => a.tipo === "efectivo") ?? null,
    [summary],
  );

  const bankAccountsOnly = React.useMemo(
    () => (summary?.accounts ?? []).filter((a) => a.tipo !== "efectivo"),
    [summary],
  );

  const bankAccountSelectOptions = React.useMemo<SelectOption[]>(() => {
    return bankAccountsOnly.map((acc) => ({
      value: acc.id,
      label: acc.nombre,
      description: `Saldo disponible: $ ${formatWithThousandsDots(acc.saldoActual)}`,
      badge: acc.tipo === "banco" ? "Banco" : "Billetera",
      icon:
        acc.tipo === "banco" ? (
          <Landmark className="h-4 w-4" />
        ) : (
          <Wallet className="h-4 w-4" />
        ),
    }));
  }, [bankAccountsOnly]);

  // Opciones dinámicas para SearchableSelect
  const accountSelectOptions = React.useMemo<SelectOption[]>(() => {
    if (!summary) return [];
    return summary.accounts.map((acc) => ({
      value: acc.id,
      label: acc.nombre,
      description: `Saldo disponible: $ ${formatWithThousandsDots(acc.saldoActual)}`,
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
          <Banknote className="h-4 w-4" />
        ),
    }));
  }, [summary]);

  const paymentSourceOptions = React.useMemo<SelectOption[]>(() => {
    if (!summary) return [];
    const accounts: SelectOption[] = summary.accounts.map((acc) => ({
      value: `acc:${acc.id}`,
      label: `${acc.nombre} (Plata propia — Sin cuotas)`,
      description: `Saldo disponible: $ ${formatWithThousandsDots(acc.saldoActual)}`,
      badge: "Cuenta Ahorros",
      icon: <Landmark className="h-4 w-4" />,
    }));
    const pockets: SelectOption[] = summary.pockets.map((p) => ({
      value: `pock:${p.id}`,
      label: `Bolsillo: ${p.nombre} (${p.cuentaNombre ?? "Cuenta"})`,
      description: `Disponible en bolsillo: $ ${formatWithThousandsDots(p.saldoActual)} (Sin cuotas)`,
      badge: "Bolsillo",
      icon: <PiggyBank className="h-4 w-4" />,
    }));
    const cards: SelectOption[] = summary.cards.map((card) => ({
      value: `card:${card.id}`,
      label: `${card.nombre} (Tarjeta de Crédito)`,
      description: `Cupo disp: $ ${formatWithThousandsDots(card.cupoDisponible)} · Corte día ${card.diaCorte}`,
      badge: "Tarjeta Crédito",
      icon: <CreditCard className="h-4 w-4" />,
    }));
    return [...accounts, ...pockets, ...cards];
  }, [summary]);

  // Bolsillos filtrados según la cuenta seleccionada (o todos con el nombre de su cuenta asociada)
  const pocketSelectOptions = React.useMemo<SelectOption[]>(() => {
    const base: SelectOption[] = [
      {
        value: "ninguno",
        label: "Sin bolsillo (Disponible directo en cuenta)",
        description: "No se aparta en ningún bolsillo",
        icon: <Layers className="h-4 w-4" />,
      },
    ];
    if (!summary) return base;

    const selectedAccId = txForm.sourceTarget.replace(/^acc:/, "");
    const matchingPockets = summary.pockets.filter(
      (p) => !selectedAccId || p.cuentaId === selectedAccId,
    );

    return [
      ...base,
      ...matchingPockets.map((p) => ({
        value: p.id,
        label: `${p.nombre} (${p.cuentaNombre ?? "Cuenta"})`,
        description: `Saldo en bolsillo: $ ${formatWithThousandsDots(p.saldoActual)}`,
        badge: p.tipo === "negocio" ? "Negocio" : "Ahorro",
        icon:
          p.tipo === "negocio" ? (
            <Briefcase className="h-4 w-4" />
          ) : (
            <PiggyBank className="h-4 w-4" />
          ),
      })),
    ];
  }, [summary, txForm.sourceTarget]);

  const filterSourceOptions = React.useMemo<SelectOption[]>(() => {
    return [
      {
        value: "todos",
        label: "Todas las cuentas y tarjetas",
        description: "Ver todos los orígenes",
        icon: <Layers className="h-4 w-4" />,
      },
      ...paymentSourceOptions,
    ];
  }, [paymentSourceOptions]);

  const cardOnlyOptions = React.useMemo<SelectOption[]>(() => {
    if (!summary?.cards.length) return [];
    return summary.cards.map((c) => ({
      value: `card:${c.id}`,
      label: c.nombre,
      description: `Cupo disponible: $ ${formatWithThousandsDots(c.cupoDisponible)} · Corte día ${c.diaCorte}`,
      badge: "Tarjeta Crédito",
      icon: <CreditCard className="h-4 w-4 text-amber-500" />,
    }));
  }, [summary?.cards]);

  const friendOptions = React.useMemo<SelectOption[]>(() => {
    if (!receivablesSummary?.amigos.length) return [];
    return receivablesSummary.amigos.map((f) => ({
      value: f.amigo,
      label: f.amigo,
      description: `Saldo actual por cobrar: $ ${formatWithThousandsDots(f.saldoPendiente)}`,
      badge: "Amigo",
      icon: <Users className="h-4 w-4 text-teal-500" />,
    }));
  }, [receivablesSummary?.amigos]);

  // Detectar cambios sin guardar en los modales
  const isTxFormDirty = React.useMemo(() => {
    return (
      txForm.modalTab !== initialTxForm.modalTab ||
      txForm.tipo !== initialTxForm.tipo ||
      txForm.gastoMedio !== initialTxForm.gastoMedio ||
      txForm.ingresoMedio !== initialTxForm.ingresoMedio ||
      txForm.transferenciaModo !== initialTxForm.transferenciaModo ||
      txForm.bolsilloDireccion !== initialTxForm.bolsilloDireccion ||
      txForm.monto !== initialTxForm.monto ||
      txForm.fecha !== initialTxForm.fecha ||
      txForm.sourceTarget !== initialTxForm.sourceTarget ||
      txForm.cuentaDestinoId !== initialTxForm.cuentaDestinoId ||
      txForm.bolsilloId !== initialTxForm.bolsilloId ||
      txForm.categoria !== initialTxForm.categoria ||
      txForm.cuotasTarjeta !== initialTxForm.cuotasTarjeta ||
      txForm.cuotasPagadasTarjeta !== initialTxForm.cuotasPagadasTarjeta ||
      txForm.tasaEATarjeta !== initialTxForm.tasaEATarjeta ||
      txForm.esAvance !== initialTxForm.esAvance ||
      txForm.esPropia !== initialTxForm.esPropia ||
      txForm.amigoAsignado.trim() !== initialTxForm.amigoAsignado.trim() ||
      txForm.suscripcionPeriodicidad !== initialTxForm.suscripcionPeriodicidad ||
      txForm.suscripcionDiaCobro !== initialTxForm.suscripcionDiaCobro ||
      txForm.yaIncluidoEnDeudaInicial !== initialTxForm.yaIncluidoEnDeudaInicial ||
      Boolean(txForm.esGastoFijo) !== Boolean(initialTxForm.esGastoFijo) ||
      txForm.nota.trim() !== initialTxForm.nota.trim() ||
      txForm.textoOriginal.trim() !== initialTxForm.textoOriginal.trim()
    );
  }, [txForm, initialTxForm]);

  const isEntityFormDirty = React.useMemo(() => {
    if (entityTab === "account") {
      return (
        accountForm.nombre.trim() !== initialAccountForm.nombre.trim() ||
        accountForm.tipo !== initialAccountForm.tipo ||
        accountForm.saldoInicial !== initialAccountForm.saldoInicial ||
        accountForm.fechaInicial !== initialAccountForm.fechaInicial ||
        accountForm.esBajoMonto !== initialAccountForm.esBajoMonto ||
        accountForm.tope4x1000Mensual !== initialAccountForm.tope4x1000Mensual
      );
    }
    if (entityTab === "card") {
      return (
        cardForm.nombre.trim() !== initialCardForm.nombre.trim() ||
        cardForm.cupo !== initialCardForm.cupo ||
        cardForm.deudaInicial !== initialCardForm.deudaInicial ||
        cardForm.pagoMinimoMes !== initialCardForm.pagoMinimoMes ||
        cardForm.diaCorte !== initialCardForm.diaCorte ||
        cardForm.diaPago !== initialCardForm.diaPago ||
        cardForm.ultimos4Digitos !== initialCardForm.ultimos4Digitos ||
        cardForm.cuentaAsociadaId !== initialCardForm.cuentaAsociadaId
      );
    }
    return (
      pocketForm.nombre.trim() !== initialPocketForm.nombre.trim() ||
      pocketForm.cuentaId !== initialPocketForm.cuentaId ||
      pocketForm.tipo !== initialPocketForm.tipo ||
      pocketForm.saldoInicial !== initialPocketForm.saldoInicial ||
      pocketForm.meta !== initialPocketForm.meta
    );
  }, [
    entityTab,
    accountForm,
    initialAccountForm,
    cardForm,
    initialCardForm,
    pocketForm,
    initialPocketForm,
  ]);

  function openNewEntityModal(
    tab: "account" | "card" | "pocket",
    preselectedAccountId?: string,
  ) {
    setFormError(null);
    setEntityTab(tab);

    const defaultAccountId =
      preselectedAccountId ?? summary?.accounts[0]?.id ?? "";

    const cleanAcc: AccountFormState = {
      nombre: "",
      tipo: "banco",
      saldoInicial: "",
      fechaInicial: getTodayISO(),
      esBajoMonto: false,
      tope4x1000Mensual: TOPE_BAJO_MONTO_4X1000_DEFAULT,
    };
    setInitialAccountForm(cleanAcc);
    setAccountForm(cleanAcc);

    const defaultBankForCard =
      preselectedAccountId ??
      bankAccountsOnly[0]?.id ??
      summary?.accounts[0]?.id ??
      "";
    const cleanCard: CardFormState = {
      nombre: "",
      cupo: "",
      cupoDisponibleInput: "",
      deudaInicial: "",
      pagoMinimoMes: "",
      diaCorte: "",
      diaPago: "",
      costoAvance: "",
      ultimos4Digitos: "",
      cuentaAsociadaId: defaultBankForCard,
    };
    setInitialCardForm(cleanCard);
    setCardForm(cleanCard);

    const cleanPocket: PocketFormState = {
      nombre: "",
      cuentaId: defaultAccountId,
      tipo: "ahorro",
      saldoInicial: "",
      meta: "",
    };
    setInitialPocketForm(cleanPocket);
    setPocketForm(cleanPocket);

    setEntityModalOpen(true);
  }

  function openEditAccountModal(acc: ComputedAccountBalance) {
    setFormError(null);
    setEntityTab("account");
    const state: AccountFormState = {
      id: acc.id,
      nombre: acc.nombre,
      tipo: acc.tipo,
      saldoInicial: acc.saldoInicial,
      fechaInicial: acc.fechaInicial,
      esBajoMonto: Boolean(acc.esBajoMonto),
      tope4x1000Mensual: acc.tope4x1000Mensual ?? TOPE_BAJO_MONTO_4X1000_DEFAULT,
    };
    setInitialAccountForm(state);
    setAccountForm(state);
    setEntityModalOpen(true);
  }

  function openEditCardModal(card: ComputedCardUsage) {
    setFormError(null);
    setEntityTab("card");
    const deuda = card.deudaInicial ?? card.gastoAcumulado ?? 0;
    const disp = Math.max(0, card.cupo - deuda);
    const state: CardFormState = {
      id: card.id,
      nombre: card.nombre,
      cupo: card.cupo,
      cupoDisponibleInput: disp,
      deudaInicial: deuda,
      pagoMinimoMes: card.pagoMinimoMes ?? "",
      diaCorte: card.diaCorte,
      diaPago: card.diaPago,
      costoAvance: card.costoAvance ?? "",
      ultimos4Digitos: card.ultimos4Digitos
        ? Number(card.ultimos4Digitos)
        : "",
      cuentaAsociadaId: card.cuentaAsociadaId ?? "",
    };
    setInitialCardForm(state);
    setCardForm(state);
    setEntityModalOpen(true);
  }

  function openPayCardModal(card: ComputedCardUsage) {
    if (!summary?.accounts.length) {
      openNewEntityModal("account");
      return;
    }
    setFormError(null);
    const defaultAmount =
      card.pagoMinimoMes && card.pagoMinimoMes > 0
        ? card.pagoMinimoMes
        : card.gastoAcumulado > 0
          ? card.gastoAcumulado
          : "";
    setPayCardForm({
      tarjetaId: card.id,
      tarjetaNombre: card.nombre,
      deudaActual: card.gastoAcumulado,
      pagoMinimo: card.pagoMinimoMes ?? 0,
      cuentaId: summary.accounts[0]?.id ?? "",
      monto: defaultAmount,
      fecha: getTodayISO(),
      nota: `Pago extracto / cuota ${card.nombre}`,
      marcarAmigosPagados: true,
    });
    setPayCardModalOpen(true);
  }

  async function handlePayCardSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!payCardForm.cuentaId || !payCardForm.monto || payCardForm.monto <= 0 || saving) {
      return;
    }
    setSaving(true);
    setFormError(null);
    showToast("saving", "Procesando pago de tarjeta...");
    try {
      const res = await fetch(`/api/cards/${payCardForm.tarjetaId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cuentaId: payCardForm.cuentaId,
          monto: Number(payCardForm.monto),
          fecha: payCardForm.fecha,
          nota: payCardForm.nota.trim() || undefined,
          marcarCuotasAmigosPagadas: payCardForm.marcarAmigosPagados,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        const errMsg = err?.error ?? "No se pudo registrar el pago de la tarjeta";
        setFormError(errMsg);
        showToast("error", errMsg);
        return;
      }
      const data = await res.json().catch(() => null);
      setPayCardModalOpen(false);
      if (data?.friendSettlements?.friendCount > 0) {
        showToast(
          "saved",
          `¡Pago a tarjeta aplicado y se marcaron al día ${data.friendSettlements.friendCount} cuotas de amigos!`,
        );
      } else {
        showToast("saved", "¡Pago de tarjeta aplicado con éxito!");
      }
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  function openAdjustStatementModal(card: ComputedCardUsage) {
    setFormError(null);
    setAdjustStatementForm({
      tarjetaId: card.id,
      tarjetaNombre: card.nombre,
      deudaActual: card.gastoAcumulado,
      deudaExtracto: card.gastoAcumulado > 0 ? card.gastoAcumulado : "",
      pagoMinimoMes: card.pagoMinimoMes && card.pagoMinimoMes > 0 ? card.pagoMinimoMes : "",
      fechaCorte: getTodayISO(),
    });
    setAdjustStatementModalOpen(true);
  }

  async function handleAdjustStatementSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (adjustStatementForm.deudaExtracto === "" || saving) {
      return;
    }
    setSaving(true);
    setFormError(null);
    showToast("saving", "Sincronizando tarjeta con extracto...");
    try {
      const res = await fetch(
        `/api/cards/${adjustStatementForm.tarjetaId}/adjust-statement`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deudaExtracto: Number(adjustStatementForm.deudaExtracto),
            pagoMinimoMes:
              adjustStatementForm.pagoMinimoMes !== ""
                ? Number(adjustStatementForm.pagoMinimoMes)
                : null,
            fechaCorte: adjustStatementForm.fechaCorte,
          }),
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        const errMsg = err?.error ?? "No se pudo sincronizar el extracto";
        setFormError(errMsg);
        showToast("error", errMsg);
        return;
      }
      setAdjustStatementModalOpen(false);
      showToast(
        "saved",
        `¡${adjustStatementForm.tarjetaNombre} sincronizada 1 a 1 con tu extracto!`,
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  function openFriendAbonoFromHome(item: {
    id: string;
    amigo: string;
    concepto: string;
    cuotaMes: number;
    saldoPendiente: number;
  }) {
    setFormError(null);
    const firstAcc = summary?.accounts[0]?.id ?? "";
    setFriendAbonoForm({
      receivableId: item.id,
      amigo: item.amigo,
      concepto: item.concepto,
      saldoPendiente: item.saldoPendiente,
      cuotaMes: item.cuotaMes,
      monto: item.cuotaMes > 0 ? item.cuotaMes : item.saldoPendiente,
      cuentaId: firstAcc,
      fecha: getTodayISO(),
      nota: `Pago cuota ${item.concepto}`,
    });
    setFriendAbonoModalOpen(true);
  }

  async function handleFriendAbonoSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!friendAbonoForm.cuentaId || !friendAbonoForm.monto || friendAbonoForm.monto <= 0 || saving) {
      return;
    }
    setSaving(true);
    setFormError(null);
    showToast("saving", `Registrando abono de ${friendAbonoForm.amigo}...`);
    try {
      const res = await fetch(
        `/api/receivables/${friendAbonoForm.receivableId}/payments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            monto: Number(friendAbonoForm.monto),
            fecha: friendAbonoForm.fecha,
            cuentaId: friendAbonoForm.cuentaId,
            nota: friendAbonoForm.nota.trim() || null,
          }),
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        const msg = err?.error ?? "No se pudo registrar el abono";
        setFormError(msg);
        showToast("error", msg);
        return;
      }
      setFriendAbonoModalOpen(false);
      showToast("saved", `¡Abono de ${friendAbonoForm.amigo} registrado con éxito!`);
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  function openBillPayFromHome(bill: ComputedSubscription) {
    setFormError(null);
    const firstAcc = summary?.accounts[0]?.id ?? "";
    const isVar = Boolean(bill.esVariable || !bill.valor || bill.valor <= 0);
    setBillPayForm({
      subId: bill.id,
      nombre: bill.nombre,
      valor: isVar ? "" : bill.valor,
      cuentaId: bill.tarjetaId ? "" : bill.cuentaId || firstAcc,
      tarjetaId: bill.tarjetaId || "",
      fecha: getTodayISO(),
      medioPagoNombre:
        bill.medioPagoNombre ||
        (bill.tarjetaId ? "Tarjeta de crédito" : "Cuenta bancaria"),
      esVariable: isVar,
      mesObjetivo: bill.mesObjetivoInicio || getTodayISO().slice(0, 7),
    });
    setBillPayModalOpen(true);
  }

  async function handleBillPaySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!billPayForm.subId || saving) return;
    const montoNumerico = Number(billPayForm.valor);
    if (!montoNumerico || montoNumerico <= 0) {
      setFormError("Debes ingresar el valor a pagar de la factura (debe ser mayor a 0).");
      return;
    }
    setSaving(true);
    setFormError(null);
    showToast(
      "saving",
      billPayForm.tarjetaId
        ? `Registrando cobro en tarjeta para ${billPayForm.nombre}...`
        : `Registrando pago de ${billPayForm.nombre}...`,
    );
    try {
      const res = await fetch(`/api/subscriptions/${billPayForm.subId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fecha: billPayForm.fecha,
          mes: billPayForm.mesObjetivo || billPayForm.fecha.slice(0, 7),
          cuentaId: billPayForm.cuentaId || undefined,
          tarjetaId: billPayForm.tarjetaId || undefined,
          sourceTarget: billPayForm.tarjetaId
            ? `card:${billPayForm.tarjetaId}`
            : billPayForm.cuentaId
              ? `acc:${billPayForm.cuentaId}`
              : "",
          monto: montoNumerico,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        const msg = err?.error ?? "No se pudo registrar el pago de la factura";
        setFormError(msg);
        showToast("error", msg);
        return;
      }
      setBillPayModalOpen(false);
      showToast(
        "saved",
        billPayForm.tarjetaId
          ? `¡Suscripción ${billPayForm.nombre} cargada en tu tarjeta con éxito!`
          : `¡Factura ${billPayForm.nombre} pagada con éxito!`,
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  function openEditPocketModal(pocket: ComputedPocketBalance) {
    setFormError(null);
    setEntityTab("pocket");
    const state: PocketFormState = {
      id: pocket.id,
      nombre: pocket.nombre,
      cuentaId: pocket.cuentaId || (summary?.accounts[0]?.id ?? ""),
      tipo: pocket.tipo,
      saldoInicial: pocket.saldoInicial,
      meta: pocket.meta ?? "",
    };
    setInitialPocketForm(state);
    setPocketForm(state);
    setEntityModalOpen(true);
  }

  function handleDeleteAccount(id: string) {
    const acc = summary?.accounts.find((a) => a.id === id);
    setDeleteDialog({
      open: true,
      title: "Eliminar cuenta bancaria",
      description:
        "¿Seguro que deseas eliminar esta cuenta? Se quitará del resumen principal de saldos.",
      highlightLabel: acc?.nombre ?? "Cuenta bancaria",
      highlightValue: acc
        ? `$ ${formatWithThousandsDots(acc.saldoActual)}`
        : undefined,
      confirmLabel: "Sí, eliminar cuenta",
      onConfirm: async () => {
        setSummary((prev) =>
          prev
            ? { ...prev, accounts: prev.accounts.filter((a) => a.id !== id) }
            : prev,
        );
        await fetch(`/api/accounts/${id}`, { method: "DELETE" });
        showToast("deleted", "Cuenta bancaria eliminada");
        await loadData();
      },
    });
  }

  function handleDeleteCard(id: string) {
    const card = summary?.cards.find((c) => c.id === id);
    setDeleteDialog({
      open: true,
      title: "Eliminar tarjeta de crédito",
      description:
        "¿Seguro que deseas eliminar esta tarjeta de crédito? Dejará de aparecer en tus deudas y cupos.",
      highlightLabel: card?.nombre ?? "Tarjeta de crédito",
      highlightValue: card
        ? `Deuda: $ ${formatWithThousandsDots(card.gastoAcumulado)}`
        : undefined,
      confirmLabel: "Sí, eliminar tarjeta",
      onConfirm: async () => {
        setSummary((prev) =>
          prev
            ? { ...prev, cards: prev.cards.filter((c) => c.id !== id) }
            : prev,
        );
        await fetch(`/api/cards/${id}`, { method: "DELETE" });
        showToast("deleted", "Tarjeta de crédito eliminada");
        await loadData();
      },
    });
  }

  function handleDeletePocket(id: string) {
    const pocket = summary?.pockets.find((p) => p.id === id);
    setDeleteDialog({
      open: true,
      title: "Eliminar bolsillo",
      description:
        "¿Seguro que deseas eliminar este bolsillo de ahorro o negocio?",
      highlightLabel: pocket?.nombre ?? "Bolsillo",
      highlightValue: pocket
        ? `$ ${formatWithThousandsDots(pocket.saldoActual)}`
        : undefined,
      confirmLabel: "Sí, eliminar bolsillo",
      onConfirm: async () => {
        setSummary((prev) =>
          prev
            ? { ...prev, pockets: prev.pockets.filter((p) => p.id !== id) }
            : prev,
        );
        await fetch(`/api/pockets/${id}`, { method: "DELETE" });
        showToast("deleted", "Bolsillo eliminado");
        await loadData();
      },
    });
  }

  function openNewMovementModal(
    modalTab: MovementModalTab = "gasto",
    preset?: {
      gastoMedio?: "cuenta" | "tarjeta" | "efectivo";
      ingresoMedio?: "cuenta" | "efectivo";
      transferenciaModo?: "cuentas" | "cuenta_bolsillo" | "efectivo_cuenta";
      categoria?: string;
    },
  ) {
    setFormError(null);
    const today = getTodayISO();
    const todayDay = Number(today.slice(8, 10)) || 1;
    const firstBankAcc = bankAccountsOnly[0]?.id ?? summary?.accounts[0]?.id ?? "";
    const secondBankAcc =
      bankAccountsOnly.find((a) => a.id !== firstBankAcc)?.id ?? "";
    const firstCard = summary?.cards[0]?.id ?? "";

    let tipo: MovementType = "gasto";
    if (modalTab === "ingreso") tipo = "ingreso";
    else if (modalTab === "transferencia" || modalTab === "retiro")
      tipo = "transferencia";

    let gastoMedio: "cuenta" | "tarjeta" | "efectivo" =
      preset?.gastoMedio ?? "cuenta";
    const ingresoMedio: "cuenta" | "efectivo" = preset?.ingresoMedio ?? "cuenta";
    const transferenciaModo: "cuentas" | "cuenta_bolsillo" | "efectivo_cuenta" =
      preset?.transferenciaModo ?? "cuentas";

    let defaultSource = firstBankAcc ? `acc:${firstBankAcc}` : "";

    if (modalTab === "cuotas") {
      gastoMedio = "tarjeta";
      defaultSource = firstCard ? `card:${firstCard}` : "";
    } else if (modalTab === "suscripcion") {
      gastoMedio = preset?.gastoMedio ?? (firstCard ? "tarjeta" : "cuenta");
      defaultSource =
        gastoMedio === "tarjeta" && firstCard
          ? `card:${firstCard}`
          : gastoMedio === "efectivo" && cashAccount
            ? `acc:${cashAccount.id}`
            : firstBankAcc
              ? `acc:${firstBankAcc}`
              : "";
    } else if (modalTab === "gasto") {
      if (!preset?.gastoMedio) {
        gastoMedio = firstBankAcc ? "cuenta" : firstCard ? "tarjeta" : "efectivo";
      }
      if (gastoMedio === "efectivo") {
        defaultSource = cashAccount ? `acc:${cashAccount.id}` : "";
      } else if (gastoMedio === "tarjeta") {
        defaultSource = firstCard ? `card:${firstCard}` : "";
      } else {
        defaultSource = firstBankAcc ? `acc:${firstBankAcc}` : "";
      }
    } else if (modalTab === "ingreso") {
      defaultSource =
        ingresoMedio === "efectivo" && cashAccount
          ? `acc:${cashAccount.id}`
          : firstBankAcc
            ? `acc:${firstBankAcc}`
            : "";
    } else if (modalTab === "transferencia" || modalTab === "retiro") {
      if (transferenciaModo === "efectivo_cuenta") {
        defaultSource = cashAccount ? `acc:${cashAccount.id}` : "";
      } else {
        defaultSource = firstBankAcc ? `acc:${firstBankAcc}` : "";
      }
    }

    const defaultCuentaDestino =
      modalTab === "transferencia" || modalTab === "retiro"
        ? transferenciaModo === "efectivo_cuenta"
          ? firstBankAcc
          : transferenciaModo === "cuentas"
            ? secondBankAcc
            : ""
        : "";

    const clean: MovementFormState = {
      modalTab: modalTab === "retiro" ? "transferencia" : modalTab,
      tipo,
      gastoMedio,
      ingresoMedio,
      transferenciaModo,
      bolsilloDireccion: "a_bolsillo",
      monto: "",
      fecha: today,
      sourceTarget: defaultSource,
      cuentaDestinoId: defaultCuentaDestino,
      bolsilloId: "ninguno",
      categoria:
        preset?.categoria ??
        (modalTab === "ingreso"
          ? "salario"
          : modalTab === "transferencia" || modalTab === "retiro"
            ? "transferencia"
            : "restaurante"),
      cuotasTarjeta: modalTab === "cuotas" ? 12 : 1,
      cuotasPagadasTarjeta: 0,
      tasaEATarjeta: 0,
      esAvance: false,
      esPropia: true,
      amigoAsignado: "",
      suscripcionPeriodicidad: "mensual",
      suscripcionDiaCobro: todayDay,
      yaIncluidoEnDeudaInicial: false,
      nota: "",
      textoOriginal: "",
      esGastoFijo: modalTab === "suscripcion",
    };
    setInitialTxForm(clean);
    setTxForm(clean);
    setTxModalOpen(true);
  }

  function openEditMovementModal(tx: Transaction) {
    setFormError(null);
    const isCashOrigin = Boolean(
      cashAccount && tx.cuentaId === cashAccount.id,
    );
    const pocketObj = tx.bolsilloId
      ? summary?.pockets.find((p) => p.id === tx.bolsilloId)
      : null;

    let gastoMedio: "cuenta" | "tarjeta" | "efectivo" = "cuenta";
    if (tx.tarjetaId) gastoMedio = "tarjeta";
    else if (isCashOrigin) gastoMedio = "efectivo";

    const ingresoMedio: "cuenta" | "efectivo" = isCashOrigin
      ? "efectivo"
      : "cuenta";

    let transferenciaModo: "cuentas" | "cuenta_bolsillo" | "efectivo_cuenta" =
      "cuentas";
    let bolsilloDireccion: "a_bolsillo" | "desde_bolsillo" = "a_bolsillo";
    if (tx.tipo === "transferencia") {
      if (tx.bolsilloId && tx.cuentaId && !tx.cuentaDestinoId) {
        transferenciaModo = "cuenta_bolsillo";
        bolsilloDireccion = "a_bolsillo";
      } else if (tx.bolsilloId && !tx.cuentaId && tx.cuentaDestinoId) {
        transferenciaModo = "cuenta_bolsillo";
        bolsilloDireccion = "desde_bolsillo";
      } else if (isCashOrigin) {
        transferenciaModo = "efectivo_cuenta";
      }
    }

    const sourceTarget =
      tx.tipo === "gasto"
        ? tx.tarjetaId
          ? `card:${tx.tarjetaId}`
          : tx.bolsilloId && pocketObj
            ? `acc:${pocketObj.cuentaId}`
            : tx.cuentaId
              ? `acc:${tx.cuentaId}`
              : ""
        : tx.tipo === "transferencia" &&
            transferenciaModo === "cuenta_bolsillo" &&
            bolsilloDireccion === "desde_bolsillo"
          ? `acc:${tx.cuentaDestinoId ?? ""}`
          : tx.cuentaId
            ? `acc:${tx.cuentaId}`
            : "";

    const editState: MovementFormState = {
      id: tx.id,
      modalTab:
        tx.tipo === "ingreso" || tx.tipo === "transferencia"
          ? tx.tipo
          : "gasto",
      tipo: tx.tipo === "retiro" ? "gasto" : tx.tipo,
      gastoMedio,
      ingresoMedio,
      transferenciaModo,
      bolsilloDireccion,
      monto: tx.monto,
      fecha: tx.fecha,
      sourceTarget,
      cuentaDestinoId: tx.cuentaDestinoId ?? "",
      bolsilloId: tx.bolsilloId ?? "ninguno",
      categoria: tx.categoria,
      cuotasTarjeta: 1,
      cuotasPagadasTarjeta: 0,
      tasaEATarjeta: 0,
      esAvance: tx.categoria === "avances",
      esPropia: true,
      amigoAsignado: "",
      suscripcionPeriodicidad: "mensual",
      suscripcionDiaCobro: Number(tx.fecha.slice(8, 10)) || 1,
      yaIncluidoEnDeudaInicial: Boolean(tx.yaIncluidoEnDeudaInicial),
      nota: tx.nota ?? "",
      textoOriginal: tx.textoOriginal ?? "",
      esGastoFijo: false,
    };
    setInitialTxForm(editState);
    setTxForm(editState);
    setTxModalOpen(true);
  }

  async function handleSaveTransaction(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    const isVariableBill =
      !txForm.id &&
      (txForm.modalTab === "suscripcion" ||
        (txForm.tipo === "gasto" && Boolean(txForm.esGastoFijo))) &&
      (!txForm.monto || Number(txForm.monto) <= 0);

    if (isVariableBill) {
      if (!txForm.nota.trim()) {
        setFormError(
          "Por favor escribe el nombre del servicio o factura (ej. EPM, Agua, Luz, Internet).",
        );
        return;
      }
    } else {
      if (!txForm.monto || txForm.monto <= 0) return;
    }

    setSaving(true);
    setFormError(null);
    showToast(
      "saving",
      txForm.id
        ? "Guardando cambios en movimiento..."
        : "Registrando movimiento...",
    );

    // =========================================================================
    // CASO 1: REGISTRAR COMPRA A CUOTAS, AVANCE O COMPRA PARA AMIGO DESDE NUEVO MOVIMIENTO
    // =========================================================================
    const isCardPurchaseAtCuotasOrFriend =
      !txForm.id &&
      txForm.tipo === "gasto" &&
      txForm.gastoMedio === "tarjeta" &&
      !txForm.esGastoFijo &&
      (txForm.modalTab === "cuotas" ||
        Number(txForm.cuotasTarjeta || 1) > 1 ||
        !txForm.esPropia ||
        txForm.esAvance);

    if (isCardPurchaseAtCuotasOrFriend) {
      let tarjetaId = txForm.sourceTarget.startsWith("card:")
        ? txForm.sourceTarget.slice(5)
        : "";
      if (!tarjetaId && summary?.cards.length) {
        tarjetaId = summary.cards[0].id;
      }
      if (!tarjetaId) {
        setFormError("Debes seleccionar una tarjeta de crédito para la compra a cuotas.");
        setSaving(false);
        return;
      }

      if (!txForm.esPropia && !txForm.amigoAsignado.trim()) {
        setFormError("Por favor ingresa o selecciona a cuál amigo se le asigna la compra.");
        setSaving(false);
        return;
      }

      const isAvance =
        txForm.esAvance ||
        txForm.categoria === "avances" ||
        txForm.nota.toLowerCase().includes("avance");
      const selectedCard = summary?.cards.find((c) => c.id === tarjetaId);
      const comisionAvance = isAvance ? (selectedCard?.costoAvance ?? null) : null;
      const advanceDepositAccId =
        txForm.cuentaDestinoId || selectedCard?.cuentaAsociadaId || "";

      if (isAvance && !txForm.yaIncluidoEnDeudaInicial && !advanceDepositAccId) {
        setFormError(
          "Selecciona la cuenta bancaria donde se deposita el avance (o enlaza una cuenta a esta tarjeta).",
        );
        setSaving(false);
        return;
      }

      const descLabel =
        txForm.nota.trim() ||
        (isAvance ? "Avance en efectivo" : "Compra a cuotas");

      try {
        // 1. Guardar en Compras a Cuotas (calcula amortización y tabla de intereses)
        const instRes = await fetch("/api/installments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            descripcion: descLabel,
            tarjetaId,
            montoTotal: Number(txForm.monto),
            cuotas: Number(txForm.cuotasTarjeta || 1),
            cuotasPagadas: Number(txForm.cuotasPagadasTarjeta || 0),
            tasaEfectivaAnual: Number(txForm.tasaEATarjeta || 0),
            fechaCompra: txForm.fecha,
            esAvance: isAvance,
            costoAvance: comisionAvance,
            cuotaManual: null,
          }),
        });

        if (!instRes.ok) {
          const err = await instRes.json().catch(() => null);
          const errMsg = err?.error ?? "No se pudo registrar la compra a cuotas";
          setFormError(errMsg);
          showToast("error", errMsg);
          setSaving(false);
          return;
        }

        const instData = (await instRes.json().catch(() => null)) as {
          installment?: { id?: string };
        } | null;
        const createdInstallmentId = instData?.installment?.id ?? null;

        // 2. Si es para un amigo, registrar de inmediato en Compras para Amigos ENLAZADA a la compra
        if (!txForm.esPropia && txForm.amigoAsignado.trim()) {
          await fetch("/api/receivables", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              amigo: txForm.amigoAsignado.trim(),
              concepto:
                txForm.nota.trim() ||
                (isAvance ? "Avance en efectivo" : "Compra con tarjeta"),
              montoCobrar: Number(txForm.monto),
              cuotasAcordadas: Number(txForm.cuotasTarjeta || 1),
              tasaEfectivaAnual: Number(txForm.tasaEATarjeta || 0),
              fechaPrestamo: txForm.fecha,
              compraAsociadaId: createdInstallmentId,
              nota: `${isAvance ? "Avance" : "Compra"} enlazada a ${selectedCard?.nombre ?? "tarjeta"}`,
            }),
          });
        }

        // 3. Guardar el cargo en la tarjeta de crédito (descuenta cupo disponible y suma a la deuda)
        await fetch("/api/transactions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tipo: "gasto",
            monto: Number(txForm.monto),
            fecha: txForm.fecha,
            tarjetaId,
            cuentaId: null,
            bolsilloId: null,
            cuentaDestinoId: null,
            categoria: isAvance ? "avances" : txForm.categoria || "otros",
            nota: descLabel,
            textoOriginal: txForm.textoOriginal.trim() || null,
            yaIncluidoEnDeudaInicial: txForm.yaIncluidoEnDeudaInicial,
          }),
        });

        // 4. Si es un avance nuevo: sumar comisión de avance a la deuda de la tarjeta (si aplica)
        //    y depositar automáticamente el monto del avance en la cuenta bancaria enlazada
        if (isAvance && !txForm.yaIncluidoEnDeudaInicial) {
          if (comisionAvance && comisionAvance > 0) {
            await fetch("/api/transactions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                tipo: "gasto",
                monto: comisionAvance,
                fecha: txForm.fecha,
                tarjetaId,
                cuentaId: null,
                bolsilloId: null,
                cuentaDestinoId: null,
                categoria: "comision_avance",
                nota: `Comisión avance ${selectedCard?.nombre ?? "tarjeta"}: ${descLabel}`,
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
                monto: Number(txForm.monto),
                fecha: txForm.fecha,
                cuentaId: advanceDepositAccId,
                tarjetaId: null,
                bolsilloId: null,
                cuentaDestinoId: null,
                categoria: "avance_tarjeta",
                nota: `Depósito avance ${selectedCard?.nombre ?? "tarjeta"}: ${descLabel}`,
                textoOriginal: null,
              }),
            });
          }
        }

        setTxModalOpen(false);
        setSaving(false);
        const depositAccName = bankAccountsOnly.find(
          (a) => a.id === advanceDepositAccId,
        )?.nombre;
        showToast(
          "saved",
          isAvance && !txForm.yaIncluidoEnDeudaInicial && depositAccName
            ? `¡Avance registrado! Cupo descontado y +$ ${formatWithThousandsDots(Number(txForm.monto))} sumados a ${depositAccName}.`
            : !txForm.esPropia
              ? `¡Compra registrada en tarjeta y asignada a ${txForm.amigoAsignado.trim()}!`
              : "¡Compra a cuotas registrada con éxito!",
        );
        await loadData();
        return;
      } catch {
        setFormError("Error de conexión al registrar la compra a cuotas");
        showToast("error", "Error de conexión");
        setSaving(false);
        return;
      }
    }

    // =========================================================================
    // CASO 2: REGISTRAR FACTURA O GASTO FIJO DESDE NUEVO MOVIMIENTO
    // =========================================================================
    const isSubscription =
      !txForm.id &&
      (txForm.modalTab === "suscripcion" ||
        (txForm.tipo === "gasto" && Boolean(txForm.esGastoFijo)));

    if (isSubscription) {
      let tarjetaId: string | null = null;
      let cuentaId: string | null = null;
      let bolsilloId: string | null = null;

      if (txForm.gastoMedio === "tarjeta") {
        tarjetaId = txForm.sourceTarget.replace(/^card:/, "") || null;
      } else if (txForm.gastoMedio === "efectivo") {
        cuentaId = cashAccount?.id ?? null;
      } else {
        if (txForm.bolsilloId && txForm.bolsilloId !== "ninguno") {
          bolsilloId = txForm.bolsilloId;
        } else {
          cuentaId = txForm.sourceTarget.replace(/^acc:/, "") || null;
        }
      }

      if (!tarjetaId && !cuentaId && !bolsilloId) {
        setFormError("Selecciona la cuenta, bolsillo o tarjeta para la factura fija.");
        setSaving(false);
        return;
      }

      const isCardSubscription = txForm.gastoMedio === "tarjeta";
      const isVariable = !isCardSubscription && (!txForm.monto || Number(txForm.monto) <= 0);
      const billAmount = isVariable ? 0 : Number(txForm.monto || 0);

      if (isCardSubscription && billAmount <= 0) {
        setFormError("Ingresa el valor de la suscripción para sumarlo a tu tarjeta de crédito.");
        setSaving(false);
        return;
      }

      // Validar saldo si se paga desde cuenta bancaria, bolsillo o efectivo
      if (!isCardSubscription && !isVariable && billAmount > 0) {
        if (txForm.gastoMedio === "efectivo") {
          if (cashAccount && cashAccount.saldoActual < billAmount) {
            setFormError(
              `Tu efectivo en mano ($ ${formatWithThousandsDots(cashAccount.saldoActual)}) no alcanza para este gasto.`,
            );
            setSaving(false);
            return;
          }
        } else if (bolsilloId) {
          const pkt = (summary?.pockets ?? []).find((p) => p.id === bolsilloId);
          if (pkt && pkt.saldoActual < billAmount) {
            setFormError(
              `El bolsillo "${pkt.nombre}" tiene $ ${formatWithThousandsDots(pkt.saldoActual)}, que es menor al gasto.`,
            );
            setSaving(false);
            return;
          }
        } else if (cuentaId) {
          const acc = bankAccountsOnly.find((a) => a.id === cuentaId);
          if (acc && acc.saldoActual < billAmount) {
            setFormError(
              `El saldo libre de ${acc.nombre} ($ ${formatWithThousandsDots(acc.saldoActual)}) no alcanza para este gasto.`,
            );
            setSaving(false);
            return;
          }
        }
      }

      const paymentMonth = txForm.fecha.slice(0, 7);
      const diaFechaGasto = Number(txForm.fecha.slice(8, 10)) || 1;

      // En tarjeta de crédito el día de cobro SIEMPRE es el día en que se realizó el gasto.
      // En cuenta bancaria / efectivo se usa el día de vencimiento ingresado por el usuario.
      let diaCobroFinal = diaFechaGasto;
      if (!isCardSubscription) {
        const manualDueDay = Number(txForm.suscripcionDiaCobro);
        if (!manualDueDay || manualDueDay < 1 || manualDueDay > 31) {
          setFormError("Ingresa un día de vencimiento válido entre 1 y 31.");
          setSaving(false);
          return;
        }
        diaCobroFinal = manualDueDay;
      }

      const selectedCardForSub = tarjetaId
        ? summary?.cards.find((c) => c.id === tarjetaId)
        : null;
      const extractoInfo = selectedCardForSub
        ? getExtractoMonthInfo(txForm.fecha, selectedCardForSub.diaCorte)
        : null;

      try {
        // 1. Guardar en Facturas y Gastos Fijos / Suscripciones (subscriptions)
        const subRes = await fetch("/api/subscriptions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre:
              txForm.nota.trim() ||
              (isCardSubscription ? "Suscripción Tarjeta" : "Gasto Fijo"),
            valor: billAmount,
            esVariable: isVariable,
            periodicidad: txForm.suscripcionPeriodicidad,
            diaCobro: diaCobroFinal,
            tarjetaId: tarjetaId || null,
            cuentaId: cuentaId || null,
            bolsilloId: bolsilloId || null,
            categoria: txForm.categoria || "otros",
            tipoGasto: "servicios",
            activa: true,
            ultimoMesPagado: isVariable ? null : paymentMonth,
            ultimoPagoFecha: isVariable ? null : txForm.fecha,
            ultimoPagoMonto: isVariable ? null : billAmount,
          }),
        });

        if (!subRes.ok) {
          const err = await subRes.json().catch(() => null);
          const errMsg = err?.error ?? "No se pudo registrar la factura";
          setFormError(errMsg);
          showToast("error", errMsg);
          setSaving(false);
          return;
        }

        const subCreated = await subRes.json();

        // 2. Si no es variable (tenía monto > 0), guardar también en Movimientos
        // En tarjeta de crédito esto suma automáticamente a la deuda, resta del cupo disponible
        // y queda registrado en el acumulado del extracto del mes correspondiente.
        if (!isVariable) {
          const txNotaFinal = isCardSubscription
            ? `Suscripción: ${txForm.nota.trim() || "Cargo recurrente"}${
                extractoInfo ? ` (Extracto ${extractoInfo.shortLabel})` : ""
              }`
            : `Pago factura: ${txForm.nota.trim() || "Gasto fijo"}`;

          const txRes = await fetch("/api/transactions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              tipo: "gasto",
              monto: billAmount,
              fecha: txForm.fecha,
              tarjetaId,
              cuentaId,
              bolsilloId,
              cuentaDestinoId: null,
              categoria: txForm.categoria || "otros",
              nota: txNotaFinal,
              textoOriginal: txForm.textoOriginal.trim() || null,
              yaIncluidoEnDeudaInicial: txForm.yaIncluidoEnDeudaInicial,
            }),
          });

          if (txRes.ok && subCreated?.subscription?.id) {
            const txCreated = await txRes.json();
            if (txCreated?.transaction?.id) {
              await fetch(`/api/subscriptions/${subCreated.subscription.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ultimoPagoTxId: txCreated.transaction.id }),
              });
            }
          }
        }

        setTxModalOpen(false);
        setSaving(false);
        if (isCardSubscription) {
          showToast(
            "saved",
            `¡Suscripción ${txForm.suscripcionPeriodicidad} registrada (cobro día ${diaCobroFinal}${
              extractoInfo ? ` · Extracto ${extractoInfo.shortLabel}` : ""
            })!`,
          );
        } else if (isVariable) {
          showToast(
            "saved",
            `¡Factura variable guardada con vencimiento el día ${diaCobroFinal} de cada mes!`,
          );
        } else {
          showToast(
            "saved",
            `¡Gasto fijo registrado con vencimiento el día ${diaCobroFinal} de cada mes!`,
          );
        }
        await loadData();
        return;
      } catch {
        setFormError("Error de conexión al registrar la factura");
        showToast("error", "Error de conexión");
        setSaving(false);
        return;
      }
    }

    // =========================================================================
    // CASO 3: GASTO NORMAL, INGRESO O TRANSFERENCIA
    // =========================================================================
    let cuentaId: string | null = null;
    let cuentaDestinoId: string | null = null;
    let tarjetaId: string | null = null;
    let bolsilloId: string | null = null;
    const montoNum = Number(txForm.monto || 0);

    if (txForm.tipo === "gasto") {
      if (txForm.gastoMedio === "tarjeta") {
        tarjetaId = txForm.sourceTarget.replace(/^card:/, "") || null;
      } else if (txForm.gastoMedio === "efectivo") {
        if (!cashAccount) {
          setFormError("No se encontró tu cuenta de Efectivo en mano.");
          setSaving(false);
          return;
        }
        cuentaId = cashAccount.id;
      } else {
        // Cuenta bancaria o bolsillo de esa cuenta
        const selectedAccId = txForm.sourceTarget.replace(/^acc:/, "") || "";
        const selectedAcc = summary?.accounts.find((a) => a.id === selectedAccId);
        const usingPocket = Boolean(
          txForm.bolsilloId && txForm.bolsilloId !== "ninguno",
        );

        if (usingPocket) {
          const chosenPocket = summary?.pockets.find(
            (p) => p.id === txForm.bolsilloId,
          );
          if (!txForm.id && chosenPocket && chosenPocket.saldoActual < montoNum) {
            setFormError(
              `El bolsillo ${chosenPocket.nombre} solo tiene $ ${formatWithThousandsDots(chosenPocket.saldoActual)}, no alcanza para este gasto.`,
            );
            setSaving(false);
            return;
          }
          bolsilloId = txForm.bolsilloId;
          cuentaId = null;
        } else {
          if (!txForm.id && selectedAcc && selectedAcc.saldoActual < montoNum) {
            const pockAlcanza = summary?.pockets.find(
              (p) => p.cuentaId === selectedAcc.id && p.saldoActual >= montoNum,
            );
            setFormError(
              pockAlcanza
                ? `Saldo insuficiente en ${selectedAcc.nombre}. Te sugerimos pagarlo desde tu bolsillo "${pockAlcanza.nombre}".`
                : `Ni ${selectedAcc.nombre} ni sus bolsillos alcanzan para este gasto. Selecciona otra cuenta bancaria.`,
            );
            setSaving(false);
            return;
          }
          cuentaId = selectedAccId || null;
          bolsilloId = null;
        }
      }
    } else if (txForm.tipo === "ingreso") {
      if (txForm.ingresoMedio === "efectivo") {
        if (!cashAccount) {
          setFormError("No se encontró tu cuenta de Efectivo en mano.");
          setSaving(false);
          return;
        }
        cuentaId = cashAccount.id;
        bolsilloId = null;
      } else {
        cuentaId = txForm.sourceTarget.replace(/^acc:/, "") || null;
        bolsilloId =
          txForm.bolsilloId && txForm.bolsilloId !== "ninguno"
            ? txForm.bolsilloId
            : null;
      }
    } else if (txForm.tipo === "transferencia") {
      if (txForm.transferenciaModo === "cuenta_bolsillo") {
        const bankId = txForm.sourceTarget.replace(/^acc:/, "") || null;
        const pockId =
          txForm.bolsilloId && txForm.bolsilloId !== "ninguno"
            ? txForm.bolsilloId
            : null;
        if (!bankId || !pockId) {
          setFormError("Selecciona la cuenta bancaria y el bolsillo para transferir.");
          setSaving(false);
          return;
        }
        if (txForm.bolsilloDireccion === "a_bolsillo") {
          cuentaId = bankId;
          bolsilloId = pockId;
          cuentaDestinoId = null;
        } else {
          cuentaId = null;
          bolsilloId = pockId;
          cuentaDestinoId = bankId;
        }
      } else if (txForm.transferenciaModo === "efectivo_cuenta") {
        if (!cashAccount) {
          setFormError("No se encontró tu cuenta de Efectivo en mano.");
          setSaving(false);
          return;
        }
        cuentaId = cashAccount.id;
        cuentaDestinoId = txForm.cuentaDestinoId || null;
        bolsilloId = null;
      } else {
        cuentaId = txForm.sourceTarget.replace(/^acc:/, "") || null;
        cuentaDestinoId = txForm.cuentaDestinoId || null;
        bolsilloId = null;
      }
    }

    const payload = {
      tipo: txForm.tipo,
      monto: montoNum,
      fecha: txForm.fecha,
      cuentaId,
      cuentaDestinoId,
      tarjetaId,
      bolsilloId,
      categoria: txForm.categoria,
      nota: txForm.nota.trim() || null,
      textoOriginal: txForm.textoOriginal.trim() || null,
      yaIncluidoEnDeudaInicial: txForm.yaIncluidoEnDeudaInicial,
    };

    try {
      const url = txForm.id
        ? `/api/transactions/${txForm.id}`
        : "/api/transactions";
      const method = txForm.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        const errMsg = err?.error ?? "No se pudo guardar el movimiento";
        setFormError(errMsg);
        showToast("error", errMsg);
        return;
      }

      setTxModalOpen(false);
      setSaving(false);
      showToast(
        txForm.id ? "editing" : "saved",
        txForm.id
          ? "¡Movimiento actualizado!"
          : "¡Movimiento registrado con éxito!",
      );
      await loadData();
    } catch {
      setFormError("Error de conexión al guardar el movimiento");
      showToast("error", "Error de conexión al guardar el movimiento");
    } finally {
      setSaving(false);
    }
  }

  function handleDeleteTransaction(id: string) {
    const tx = transactions.find((t) => t.id === id);
    const tipoTexto =
      tx?.tipo === "ingreso"
        ? "Ingreso"
        : tx?.tipo === "transferencia"
          ? "Transferencia"
          : tx?.tipo === "retiro"
            ? "Retiro"
            : "Gasto";
    setDeleteDialog({
      open: true,
      title: "Eliminar movimiento",
      description:
        "El saldo se revertirá automáticamente en tu cuenta bancaria, bolsillo o tarjeta de crédito (incluyendo cupo, pago mínimo, facturas o cuotas vinculadas).",
      highlightLabel: tx
        ? `${tipoTexto}: ${tx.nota?.trim() || tx.categoria} (${tx.fecha})`
        : "Movimiento seleccionado",
      highlightValue: tx
        ? `$ ${formatWithThousandsDots(tx.monto)}`
        : undefined,
      confirmLabel: "Sí, eliminar y revertir",
      onConfirm: async () => {
        setTransactions((prev) => prev.filter((item) => item.id !== id));
        const res = await fetch(`/api/transactions/${id}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          showToast("error", "No se pudo eliminar el movimiento");
          await loadData();
          return;
        }
        showToast("deleted", "Movimiento eliminado y saldo revertido con éxito");
        await loadData();
      },
    });
  }

  async function handleSaveEntity(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    if (entityTab === "pocket" && !pocketForm.cuentaId) {
      setFormError(
        "Un bolsillo debe estar asociado obligatoriamente a una cuenta bancaria.",
      );
      return;
    }

    if (
      entityTab === "card" &&
      !cardForm.id &&
      bankAccountsOnly.length > 0 &&
      !cardForm.cuentaAsociadaId
    ) {
      setFormError(
        "Selecciona la cuenta bancaria a la que se enlaza esta tarjeta (para depositar avances).",
      );
      return;
    }

    setSaving(true);
    setFormError(null);
    showToast(
      "saving",
      isEditingEntity
        ? "Guardando cambios en producto..."
        : "Creando producto...",
    );

    try {
      if (entityTab === "account") {
        const url = accountForm.id
          ? `/api/accounts/${accountForm.id}`
          : "/api/accounts";
        const method = accountForm.id ? "PATCH" : "POST";
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre: accountForm.nombre.trim(),
            tipo: accountForm.tipo,
            saldoInicial: Number(accountForm.saldoInicial || 0),
            fechaInicial: accountForm.fechaInicial,
            esBajoMonto: Boolean(accountForm.esBajoMonto),
            tope4x1000Mensual: accountForm.esBajoMonto
              ? Number(accountForm.tope4x1000Mensual || TOPE_BAJO_MONTO_4X1000_DEFAULT)
              : null,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          setFormError(err?.error ?? "Error al guardar la cuenta");
          return;
        }
      } else if (entityTab === "card") {
        const url = cardForm.id ? `/api/cards/${cardForm.id}` : "/api/cards";
        const method = cardForm.id ? "PATCH" : "POST";
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre: cardForm.nombre.trim(),
            cupo: Number(cardForm.cupo || 0),
            deudaInicial: Number(cardForm.deudaInicial || 0),
            pagoMinimoMes:
              cardForm.pagoMinimoMes && Number(cardForm.pagoMinimoMes) > 0
                ? Number(cardForm.pagoMinimoMes)
                : null,
            diaCorte: Number(cardForm.diaCorte || 15),
            diaPago: Number(cardForm.diaPago || 5),
            costoAvance:
              cardForm.costoAvance && Number(cardForm.costoAvance) > 0
                ? Number(cardForm.costoAvance)
                : null,
            ultimos4Digitos: cardForm.ultimos4Digitos
              ? String(cardForm.ultimos4Digitos).padStart(4, "0")
              : null,
            cuentaAsociadaId: cardForm.cuentaAsociadaId || null,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          setFormError(err?.error ?? "Error al guardar la tarjeta");
          return;
        }
      } else {
        const url = pocketForm.id
          ? `/api/pockets/${pocketForm.id}`
          : "/api/pockets";
        const method = pocketForm.id ? "PATCH" : "POST";
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre: pocketForm.nombre.trim(),
            cuentaId: pocketForm.cuentaId,
            tipo: pocketForm.tipo,
            saldoInicial: Number(pocketForm.saldoInicial || 0),
            meta: pocketForm.meta ? Number(pocketForm.meta) : null,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          setFormError(err?.error ?? "Error al guardar el bolsillo");
          return;
        }
      }

      setEntityModalOpen(false);
      showToast(
        isEditingEntity ? "editing" : "saved",
        isEditingEntity
          ? "¡Producto actualizado con éxito!"
          : "¡Producto creado con éxito!",
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  const filteredTransactions = React.useMemo(() => {
    return transactions.filter((tx) => {
      if (filterType !== "todos") {
        if (filterType === "retiro") {
          if (tx.tipo !== "retiro" && tx.categoria !== "retiro_efectivo")
            return false;
        } else if (tx.tipo !== filterType) {
          return false;
        }
      }
      if (filterCategory !== "todas" && tx.categoria !== filterCategory)
        return false;
      if (filterAccountOrCard !== "todos") {
        if (filterAccountOrCard.startsWith("acc:")) {
          const accId = filterAccountOrCard.slice(4);
          if (tx.cuentaId !== accId && tx.cuentaDestinoId !== accId)
            return false;
        } else if (filterAccountOrCard.startsWith("card:")) {
          const cardId = filterAccountOrCard.slice(5);
          if (tx.tarjetaId !== cardId) return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNote = tx.nota?.toLowerCase().includes(q);
        const matchCat = tx.categoria.toLowerCase().includes(q);
        const matchRaw = tx.textoOriginal?.toLowerCase().includes(q);
        if (!matchNote && !matchCat && !matchRaw) return false;
      }
      return true;
    });
  }, [
    transactions,
    filterType,
    filterCategory,
    filterAccountOrCard,
    searchQuery,
  ]);

  const isEditingEntity =
    (entityTab === "account" && Boolean(accountForm.id)) ||
    (entityTab === "card" && Boolean(cardForm.id)) ||
    (entityTab === "pocket" && Boolean(pocketForm.id));

  const accountsCount = summary?.accounts.length ?? 0;
  const cardsCount = summary?.cards.length ?? 0;
  const pocketsCount = summary?.pockets.length ?? 0;

  // Pagos fijos y suscripciones dentro de los próximos 7 días (o vencidos sin confirmar)
  // Permanecen en Inicio hasta que se paguen o se confirme el valor cobrado.
  const pendingMonthlyBills = React.useMemo(() => {
    return monthlyBills
      .filter((b) => b.activa && b.mostrarEnInicio)
      .sort(
        (a, b) =>
          (a.diasParaVencerInicio ?? 99) - (b.diasParaVencerInicio ?? 99),
      );
  }, [monthlyBills]);

  // Cuotas de amigos por cobrar en Inicio: SOLO aparecen cuando ya pasó la fecha de corte de su tarjeta
  const pendingFriendsThisMonth = React.useMemo(() => {
    if (!receivablesSummary?.items) return [];
    return receivablesSummary.items.filter(
      (rec) => !rec.saldada && rec.saldoPendiente > 0 && Boolean(rec.listoParaCobrarEnInicio),
    );
  }, [receivablesSummary]);

  // Amigos cuyas compras corresponden a la tarjeta que se está pagando (y cuyo corte ya pasó)
  const friendsOnPayingCard = React.useMemo(() => {
    if (!payCardForm.tarjetaId || !receivablesSummary?.items) return [];
    return receivablesSummary.items.filter((rec) => {
      if (rec.saldoPendiente <= 0 || rec.saldada) return false;
      if (rec.tarjetaId !== payCardForm.tarjetaId) return false;
      return Boolean(rec.listoParaCobrarEnInicio);
    });
  }, [payCardForm.tarjetaId, receivablesSummary]);

  // NAVEGACIÓN PRINCIPAL: 5 PILARES COHESIVOS (OPCIÓN A)
  const navItems = [
    {
      id: "resumen" as AppViewId,
      label: "Inicio",
      shortLabel: "Inicio",
      description: "Dashboard diario, facturas y cobros pendientes",
      icon: <LayoutDashboard className="h-4 w-4" />,
      activeCheck: (view: AppViewId) => view === "resumen",
    },
    {
      id: "tarjetas" as AppViewId,
      label: "Mis Deudas y Tarjetas",
      shortLabel: "Deudas",
      description: "Tarjetas de crédito, compras a cuotas y facturas fijas",
      badge: pendingMonthlyBills.length > 0 ? pendingMonthlyBills.length : undefined,
      icon: <CreditCard className="h-4 w-4" />,
      activeCheck: (view: AppViewId) =>
        view === "tarjetas" || view === "cuotas" || view === "facturas",
    },
    {
      id: "amigos" as AppViewId,
      label: "Cobros a Amigos",
      shortLabel: "Amigos",
      description: "Compras para amigos, cuotas mensuales y abonos",
      badge:
        pendingFriendsThisMonth.length > 0
          ? pendingFriendsThisMonth.length
          : undefined,
      icon: <HandCoins className="h-4 w-4" />,
      activeCheck: (view: AppViewId) => view === "amigos",
    },
    {
      id: "cuentas" as AppViewId,
      label: "Mis Cuentas y Bolsillos",
      shortLabel: "Cuentas",
      description: "Cuentas bancarias de ahorros y apartados de ahorro",
      badge: accountsCount + pocketsCount,
      icon: <Landmark className="h-4 w-4" />,
      activeCheck: (view: AppViewId) =>
        view === "cuentas" || view === "bolsillos",
    },
    {
      id: "movimientos" as AppViewId,
      label: "Movimientos & Analítica",
      shortLabel: "Movimientos",
      description: "Historial completo, filtros y reporte mensual",
      badge: transactions.length,
      icon: <ReceiptText className="h-4 w-4" />,
      activeCheck: (view: AppViewId) =>
        view === "movimientos" || view === "analitica",
    },
  ];

  const currentNav =
    navItems.find((item) => item.activeCheck(activeView)) ?? navItems[0];

  function selectView(view: AppViewId) {
    setActiveView(view);
    setMobileMenuOpen(false);
    if (view === "cuentas") setProductCategoryTab("cuentas");
    else if (view === "bolsillos") setProductCategoryTab("bolsillos");
    else if (view === "tarjetas") setProductCategoryTab("tarjetas");
    else if (view === "resumen") setProductCategoryTab("todas");
  }

  const showProductsSection =
    activeView === "resumen" ||
    activeView === "cuentas" ||
    activeView === "bolsillos" ||
    activeView === "tarjetas";

  return (
    <div className="flex min-h-screen bg-background">
      {/* =====================================================================
          MENÚ LATERAL EN ESCRITORIO (COLAPSABLE / DESPLEGABLE)
         ===================================================================== */}
      <aside
        className={cn(
          "sticky top-0 z-30 hidden h-screen shrink-0 flex-col justify-between border-r border-border/80 bg-card/90 p-3.5 backdrop-blur-xl transition-all duration-200 lg:flex",
          sidebarCollapsed ? "w-20" : "w-68",
        )}
      >
        <div className="space-y-5">
          {/* Logo + Botón de colapsar */}
          <div className="flex items-center justify-between gap-2 px-1.5 pt-1">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/20">
                <Wallet className="h-5 w-5" />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-foreground">
                      Mis Gastos
                    </span>
                    <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {summary?.storageMode === "firestore" ? "Cloud" : "Local"}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    Bóveda financiera
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
              title={
                sidebarCollapsed ? "Expandir menú lateral" : "Contraer menú"
              }
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Botón rápido de Nuevo Movimiento */}
          <div className="px-1">
            <Button
              onClick={() => openNewMovementModal("gasto")}
              className={cn(
                "w-full rounded-2xl",
                sidebarCollapsed && "px-0 justify-center",
              )}
              title="Registrar nuevo movimiento"
            >
              <Plus className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed && <span>Nuevo movimiento</span>}
            </Button>
          </div>

          {/* Lista de Opciones del Menú Lateral */}
          <nav className="space-y-1">
            {!sidebarCollapsed && (
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Menú Principal
              </p>
            )}

            {sidebarCollapsed ? (
              // Cuando está contraído: mostramos los iconos directos
              navItems.map((item) => {
                const isActive = item.activeCheck(activeView);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectView(item.id)}
                    title={item.label}
                    className={cn(
                      "relative flex w-full items-center justify-center rounded-2xl py-2.5 text-xs font-semibold transition-all cursor-pointer",
                      isActive
                        ? "bg-emerald-500/15 text-emerald-600 shadow-xs dark:text-emerald-400"
                        : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "shrink-0",
                        isActive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-muted-foreground",
                      )}
                    >
                      {item.icon}
                    </span>
                    {item.badge !== undefined && (
                      <span className="absolute top-1 right-2 h-2 w-2 rounded-full bg-emerald-500" />
                    )}
                  </button>
                );
              })
            ) : (
              // Cuando está expandido: los 5 pilares claros y organizados
              navItems.map((item) => {
                const isActive = item.activeCheck(activeView);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectView(item.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer",
                      isActive
                        ? "bg-emerald-500/15 text-emerald-600 shadow-xs dark:text-emerald-400 font-bold"
                        : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          "shrink-0",
                          isActive
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground",
                        )}
                      >
                        {item.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate">{item.label}</p>
                        <p className="truncate text-[10px] font-normal text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {item.badge !== undefined && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold",
                          isActive
                            ? "bg-emerald-600 text-white"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </nav>
        </div>

        {/* Acciones rápidas de creación abajo en el Sidebar */}
        <div className="space-y-2 border-t border-border/80 pt-3">
          {!sidebarCollapsed && (
            <div className="grid grid-cols-3 gap-1.5 pb-1">
              <button
                type="button"
                onClick={() => openNewEntityModal("account")}
                className="flex flex-col items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-2 text-[10px] font-semibold text-foreground transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/10 cursor-pointer"
              >
                <Landmark className="h-3.5 w-3.5 text-emerald-500" />
                <span>+ Cuenta</span>
              </button>
              <button
                type="button"
                onClick={() => openNewEntityModal("pocket")}
                className="flex flex-col items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-2 text-[10px] font-semibold text-foreground transition-colors hover:border-indigo-500/40 hover:bg-indigo-500/10 cursor-pointer"
              >
                <PiggyBank className="h-3.5 w-3.5 text-indigo-500" />
                <span>+ Bolsillo</span>
              </button>
              <button
                type="button"
                onClick={() => openNewEntityModal("card")}
                className="flex flex-col items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-2 text-[10px] font-semibold text-foreground transition-colors hover:border-amber-500/40 hover:bg-amber-500/10 cursor-pointer"
              >
                <CreditCard className="h-3.5 w-3.5 text-amber-500" />
                <span>+ Tarjeta</span>
              </button>
            </div>
          )}

          <div
            className={cn(
              "flex items-center justify-between px-1",
              sidebarCollapsed && "justify-center",
            )}
          >
            {!sidebarCollapsed && (
              <span className="text-[11px] font-medium text-muted-foreground">
                Sesión activa
              </span>
            )}
            <LogoutButton />
          </div>
        </div>
      </aside>

      {/* =====================================================================
          MENÚ LATERAL DESPLEGABLE PARA CELULAR (DRAWER CON ANIMACIÓN)
         ===================================================================== */}
      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden transition-all duration-200",
          mobileMenuOpen
            ? "pointer-events-auto visible"
            : "pointer-events-none invisible",
        )}
      >
        {/* Fondo oscuro difuminado */}
        <div
          onClick={() => setMobileMenuOpen(false)}
          className={cn(
            "fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-200",
            mobileMenuOpen ? "opacity-100" : "opacity-0",
          )}
        />

        {/* Panel lateral deslizante */}
        <aside
          className={cn(
            "relative z-10 flex h-full w-76 max-w-[85vw] flex-col justify-between border-r border-border bg-card p-4 shadow-2xl transition-transform duration-220 ease-out",
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="space-y-4 overflow-y-auto pr-1">
            <div className="flex items-center justify-between border-b border-border/80 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
                  <Wallet className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">
                    Mis Gastos
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Menú de navegación
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="Cerrar menú"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Botones rápidos en celular */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openNewEntityModal("account");
                }}
                className="flex flex-col items-center gap-1 rounded-xl border border-border bg-muted/40 p-2 text-[11px] font-semibold text-foreground cursor-pointer"
              >
                <Landmark className="h-4 w-4 text-emerald-500" />
                <span>+ Cuenta</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openNewEntityModal("pocket");
                }}
                className="flex flex-col items-center gap-1 rounded-xl border border-border bg-muted/40 p-2 text-[11px] font-semibold text-foreground cursor-pointer"
              >
                <PiggyBank className="h-4 w-4 text-indigo-500" />
                <span>+ Bolsillo</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openNewEntityModal("card");
                }}
                className="flex flex-col items-center gap-1 rounded-xl border border-border bg-muted/40 p-2 text-[11px] font-semibold text-foreground cursor-pointer"
              >
                <CreditCard className="h-4 w-4 text-amber-500" />
                <span>+ Tarjeta</span>
              </button>
            </div>

            <nav className="space-y-1">
              <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Secciones de la App
              </p>

              {navItems.map((item) => {
                const isActive = item.activeCheck(activeView);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectView(item.id)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left text-xs font-semibold transition-all cursor-pointer",
                      isActive
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold"
                        : "text-foreground hover:bg-muted",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          isActive
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground",
                        )}
                      >
                        {item.icon}
                      </span>
                      <div>
                        <p>{item.label}</p>
                        <p className="text-[10px] font-normal text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    {item.badge !== undefined && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold",
                          isActive
                            ? "bg-emerald-600 text-white"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center justify-between border-t border-border/80 pt-3">
            <span className="text-xs text-muted-foreground">
              Bloquear bóveda
            </span>
            <LogoutButton />
          </div>
        </aside>
      </div>

      {/* =====================================================================
          CONTENEDOR PRINCIPAL DE LA VISTA SELECCIONADA
         ===================================================================== */}
      <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-8">
        {/* Cabecera superior adaptada a Celular y Escritorio */}
        <header className="sticky top-0 z-20 border-b border-border/80 bg-card/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3 py-3 sm:px-6 sm:py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              {/* Botón Hamburguesa para abrir el Menú Lateral en Celular */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-xs transition-colors hover:bg-muted lg:hidden cursor-pointer"
                aria-label="Abrir menú lateral"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-base font-bold tracking-tight text-foreground sm:text-lg">
                    {currentNav.label}
                  </h1>
                  <span className="hidden items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 sm:inline-flex dark:text-emerald-400">
                    <Database className="h-3 w-3" />
                    {summary?.storageMode === "firestore"
                      ? "Firestore"
                      : "Respaldo Local"}
                  </span>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {currentNav.description}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => openNewEntityModal("account")}
                className="hidden md:inline-flex"
              >
                <Landmark className="h-3.5 w-3.5 text-emerald-500" />
                + Cuenta Ahorros
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openNewEntityModal("pocket")}
                className="hidden md:inline-flex"
              >
                <PiggyBank className="h-3.5 w-3.5 text-indigo-500" />
                + Bolsillo
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openNewEntityModal("card")}
                className="hidden md:inline-flex"
              >
                <CreditCard className="h-3.5 w-3.5 text-amber-500" />
                + Tarjeta Crédito
              </Button>
              {summary && summary.cards.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openPayCardModal(summary.cards[0])}
                  className="rounded-xl border-amber-500/40 bg-amber-500/10 px-2.5 sm:px-3 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300 font-semibold"
                >
                  <Banknote className="h-4 w-4 text-amber-500 shrink-0" />
                  <span className="hidden sm:inline">Abonar a tarjeta</span>
                  <span className="sm:hidden">Abonar</span>
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => openNewMovementModal("gasto")}
                className="rounded-xl px-2.5 sm:px-3"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Nuevo movimiento</span>
                <span className="sm:hidden">Nuevo</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl space-y-5 sm:space-y-6 px-3 py-4 sm:px-6 sm:py-6">
          {/* KPIs Principales: Solo se muestran en "Inicio y Resumen" */}
          {activeView === "resumen" && (
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => selectView("cuentas")}
                className="relative overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 p-5 text-left text-white shadow-xl transition-transform hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-500/20 blur-2xl" />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-emerald-300/90">
                    Saldo en Cuentas ({accountsCount})
                  </span>
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="mt-3 font-mono text-2xl font-bold tracking-tight">
                  ${" "}
                  {formatWithThousandsDots(
                    summary?.totals.saldoTotalCuentas ?? 0,
                  )}
                </p>
                {cashAccount && (
                  <p className="mt-1 text-[11px] text-emerald-200/80">
                    Bancos: ${" "}
                    {formatWithThousandsDots(
                      Math.max(
                        0,
                        (summary?.totals.saldoTotalCuentas ?? 0) -
                          cashAccount.saldoActual,
                      ),
                    )}{" "}
                    · Efectivo: ${" "}
                    {formatWithThousandsDots(cashAccount.saldoActual)}
                  </p>
                )}
                <p className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-emerald-300">
                  Ver mis cuentas y efectivo →
                </p>
              </button>

              <button
                type="button"
                onClick={() => selectView("bolsillos")}
                className="rounded-3xl border border-border bg-card p-5 text-left shadow-xs transition-transform hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    En Bolsillos ({pocketsCount})
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                    <PiggyBank className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-foreground">
                  ${" "}
                  {formatWithThousandsDots(
                    summary?.totals.saldoTotalBolsillos ?? 0,
                  )}
                </p>
                <p className="mt-3 border-t border-border/70 pt-2.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  Ver bolsillos vinculados →
                </p>
              </button>

              <div className="rounded-3xl border border-border bg-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Ingresos del mes
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <TrendingUp className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-foreground">
                  + $ {formatWithThousandsDots(summary?.totals.ingresosMes ?? 0)}
                </p>
                <button
                  type="button"
                  onClick={() => openNewMovementModal("ingreso")}
                  className="mt-3 inline-flex w-full items-center gap-1 border-t border-border/70 pt-2.5 text-xs font-semibold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 cursor-pointer"
                >
                  + Registrar ingreso
                </button>
              </div>

              <div className="rounded-3xl border border-border bg-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Gastos del mes
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                    <TrendingDown className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-foreground">
                  - $ {formatWithThousandsDots(summary?.totals.gastosMes ?? 0)}
                </p>
                <button
                  type="button"
                  onClick={() => openNewMovementModal("gasto")}
                  className="mt-3 inline-flex w-full items-center gap-1 border-t border-border/70 pt-2.5 text-xs font-semibold text-rose-600 hover:text-rose-500 dark:text-rose-400 cursor-pointer"
                >
                  + Registrar gasto
                </button>
              </div>
            </section>
          )}

          {/* TARJETA DE CONTROL DE EFECTIVO EN MANO EN INICIO */}
          {activeView === "resumen" && cashAccount && (
            <section className="flex flex-col gap-3 rounded-3xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                  <Banknote className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                      Efectivo en mano
                    </span>
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                      Lo que deberías tener
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-xl font-bold text-foreground">
                    $ {formatWithThousandsDots(cashAccount.saldoActual)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Se actualiza con tus gastos en efectivo, retiros, ingresos en efectivo y depósitos a bancos.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl border-rose-500/30 bg-card text-xs text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                  onClick={() =>
                    openNewMovementModal("gasto", { gastoMedio: "efectivo" })
                  }
                >
                  <TrendingDown className="h-3.5 w-3.5" />
                  Gastar efectivo
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl border-emerald-500/30 bg-card text-xs text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
                  onClick={() =>
                    openNewMovementModal("ingreso", {
                      ingresoMedio: "efectivo",
                    })
                  }
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  Recibir efectivo
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl border-indigo-500/30 bg-card text-xs text-indigo-600 hover:bg-indigo-500/10 dark:text-indigo-400"
                  onClick={() =>
                    openNewMovementModal("transferencia", {
                      transferenciaModo: "efectivo_cuenta",
                    })
                  }
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Consignar a banco
                </Button>
              </div>
            </section>
          )}

          {/* =========================================================================
              BARRA DE SUB-PESTAÑAS PARA SECCIÓN "MIS DEUDAS Y TARJETAS"
             ========================================================================= */}
          {["tarjetas", "cuotas", "facturas"].includes(activeView) && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-muted/60 p-1.5 border border-border/60">
              <button
                type="button"
                onClick={() => selectView("tarjetas")}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer",
                  activeView === "tarjetas"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <CreditCard className="h-4 w-4 text-amber-500" />
                <span>Tarjetas de Crédito ({cardsCount})</span>
              </button>
              <button
                type="button"
                onClick={() => selectView("cuotas")}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer",
                  activeView === "cuotas"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Calculator className="h-4 w-4 text-indigo-500" />
                <span>Compras a Cuotas</span>
              </button>
              <button
                type="button"
                onClick={() => selectView("facturas")}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer",
                  activeView === "facturas"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <CalendarClock className="h-4 w-4 text-emerald-500" />
                <span>Facturas y Gastos Fijos</span>
                {pendingMonthlyBills.length > 0 && (
                  <span className="rounded-full bg-rose-500/15 px-1.5 py-0.2 font-mono text-[10px] font-bold text-rose-600 dark:text-rose-400">
                    {pendingMonthlyBills.length}
                  </span>
                )}
              </button>
              {summary && summary.cards.length > 0 && (
                <button
                  type="button"
                  onClick={() => openPayCardModal(summary.cards[0])}
                  className="ml-auto flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-500 cursor-pointer"
                >
                  <Banknote className="h-4 w-4" />
                  <span>Abonar a Tarjeta</span>
                </button>
              )}
            </div>
          )}

          {/* =========================================================================
              BARRA DE SUB-PESTAÑAS PARA SECCIÓN "MOVIMIENTOS & ANALÍTICA"
             ========================================================================= */}
          {["movimientos", "analitica"].includes(activeView) && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-muted/60 p-1.5 border border-border/60">
              <button
                type="button"
                onClick={() => selectView("movimientos")}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer",
                  activeView === "movimientos"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <ReceiptText className="h-4 w-4 text-emerald-500" />
                <span>Historial de Movimientos ({transactions.length})</span>
              </button>
              <button
                type="button"
                onClick={() => selectView("analitica")}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer",
                  activeView === "analitica"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <BarChart3 className="h-4 w-4 text-indigo-500" />
                <span>Gráficos y Analítica</span>
              </button>
            </div>
          )}

          {/* =========================================================================
              WIDGETS DE ACCIÓN EN INICIO: FACTURAS POR PAGAR Y CUOTAS DE AMIGOS
             ========================================================================= */}
          {activeView === "resumen" && (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* WIDGET 1: FACTURAS Y GASTOS FIJOS POR PAGAR ESTE MES */}
              <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-border/70 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <ReceiptText className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-foreground">
                          Próximos Pagos y Suscripciones
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          {pendingMonthlyBills.length > 0
                            ? `${pendingMonthlyBills.length} ${pendingMonthlyBills.length === 1 ? "pago o suscripción" : "pagos y suscripciones"} por confirmar (ventana 7 días)`
                            : "Sin vencimientos en los próximos 7 días"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectView("facturas")}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 cursor-pointer"
                    >
                      Ver todas ({monthlyBills.length}) →
                    </button>
                  </div>

                  <div className="mt-3.5 space-y-2.5">
                    {pendingMonthlyBills.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-emerald-500/30 bg-emerald-500/5 p-6 text-center">
                        <Sparkles className="mx-auto h-6 w-6 text-emerald-500" />
                        <p className="mt-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          ¡Al día! No tienes pagos próximos esta semana
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Tus pagos fijos y suscripciones aparecerán aquí 7 días antes de vencer hasta que los confirmes.
                        </p>
                      </div>
                    ) : (
                      <>
                        {pendingMonthlyBills.some(
                          (b) => b.estadoInicio === "confirmar_cobro",
                        ) && (
                          <div className="mb-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                            <ReceiptText className="h-4 w-4 text-amber-500 shrink-0" />
                            <p className="text-[11px] leading-tight">
                              <strong>Confirmación pendiente:</strong> Llegó la fecha de cobro en tarjeta. Confirma si el valor cobrado es correcto antes de registrarlo.
                            </p>
                          </div>
                        )}
                        {pendingMonthlyBills.map((b) => {
                          const diff = b.diasParaVencerInicio ?? 0;
                          const isOverdue = b.estadoInicio === "vencida";
                          const isConfirmCard =
                            b.estadoInicio === "confirmar_cobro";
                          const isToday = b.estadoInicio === "vence_hoy";

                          const statusBadge = isOverdue ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400 border border-rose-500/25">
                              Vencida ({Math.abs(diff)}{" "}
                              {Math.abs(diff) === 1 ? "día" : "días"})
                            </span>
                          ) : isConfirmCard ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300 border border-purple-500/25">
                              {diff < 0
                                ? `Por confirmar (${Math.abs(diff)}d)`
                                : "Se cobra hoy · Confirmar"}
                            </span>
                          ) : isToday ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300 border border-amber-500/30">
                              ¡Vence hoy!
                            </span>
                          ) : diff === 1 ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300 border border-amber-500/25">
                              Vence mañana
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300 border border-sky-500/20">
                              En {diff} días
                            </span>
                          );

                          return (
                            <div
                              key={b.id}
                              className={cn(
                                "flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-2xl border p-3 text-xs",
                                isOverdue
                                  ? "border-rose-500/35 bg-rose-500/[0.04]"
                                  : isConfirmCard || isToday || diff === 1
                                    ? "border-amber-500/35 bg-amber-500/[0.04]"
                                    : "border-border/80 bg-muted/20 hover:border-emerald-500/40",
                              )}
                            >
                              <div className="min-w-0 sm:pr-2">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <p className="font-bold text-foreground break-words sm:truncate">
                                    {b.nombre}
                                  </p>
                                  {statusBadge}
                                  {b.tarjetaId && (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-1.5 py-0.2 text-[10px] font-semibold text-sky-600 dark:text-sky-400 border border-sky-500/20">
                                      <CreditCard className="h-3 w-3" />
                                      Tarjeta
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                  {b.tarjetaId
                                    ? `Cobro día ${b.diaCobro} (${b.mesObjetivoInicio}) · ${b.medioPagoNombre}`
                                    : `Vence día ${b.diaCobro} (${b.mesObjetivoInicio}) · ${b.medioPagoNombre}`}
                                </p>
                              </div>
                              <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 border-t border-border/50 pt-2 sm:border-0 sm:pt-0">
                                {b.valor > 0 && !b.esVariable ? (
                                  <span className="font-mono font-bold text-foreground">
                                    $ {formatWithThousandsDots(b.valor)}
                                  </span>
                                ) : (
                                  <span className="rounded-lg bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                    Valor variable
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openBillPayFromHome(b)}
                                  className={cn(
                                    "rounded-xl px-3 py-1.5 text-[11px] font-bold text-white transition-colors shadow-xs cursor-pointer",
                                    b.tarjetaId
                                      ? "bg-sky-600 hover:bg-sky-500"
                                      : "bg-emerald-600 hover:bg-emerald-500",
                                  )}
                                >
                                  {b.tarjetaId ? "Confirmar valor" : "Pagar"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>
              </section>

              {/* WIDGET 2: CUOTAS DE AMIGOS POR COBRAR ESTE MES */}
              <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-border/70 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                        <HandCoins className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-foreground">
                          Cuotas de Amigos por Cobrar
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          {pendingFriendsThisMonth.length > 0
                            ? `${pendingFriendsThisMonth.length} ${pendingFriendsThisMonth.length === 1 ? "amigo con cuota pendiente" : "amigos con cuotas pendientes"}`
                            : "¡Al día! Nadie debe cuotas este mes"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectView("amigos")}
                      className="text-xs font-semibold text-teal-600 hover:text-teal-500 dark:text-teal-400 cursor-pointer"
                    >
                      Ver amigos →
                    </button>
                  </div>

                  <div className="mt-3.5 space-y-2.5">
                    {pendingFriendsThisMonth.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-teal-500/30 bg-teal-500/5 p-6 text-center">
                        <Users className="mx-auto h-6 w-6 text-teal-500" />
                        <p className="mt-2 text-xs font-bold text-teal-700 dark:text-teal-300">
                          ¡Al día! No tienes cuotas pendientes por cobrar
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Las compras nuevas de amigos aparecerán aquí solo después de que pase la fecha de corte de su tarjeta.
                        </p>
                      </div>
                    ) : (
                      pendingFriendsThisMonth.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-border/80 bg-muted/20 p-3 text-xs transition-all hover:border-teal-500/40"
                        >
                          <div className="min-w-0 sm:pr-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-foreground break-words sm:truncate">{item.amigo}</span>
                              {item.tarjetaNombre && (
                                <span className="rounded-md bg-amber-500/10 px-1.5 py-0.2 text-[9px] font-semibold text-amber-700 dark:text-amber-300">
                                  {item.tarjetaNombre}
                                </span>
                              )}
                              {item.fechaCorteCicloActivo && (
                                <span className="rounded-md bg-teal-500/10 px-1.5 py-0.2 text-[9px] font-semibold text-teal-700 dark:text-teal-300">
                                  Corte {item.fechaCorteCicloActivo}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {item.concepto} · Saldo total: ${" "}
                              {formatWithThousandsDots(item.saldoPendiente)}
                            </p>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 border-t border-border/50 pt-2 sm:border-0 sm:pt-0">
                            <div className="text-left sm:text-right">
                              <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                                $ {formatWithThousandsDots(item.cuotaSugeridaAmigo)}
                              </span>
                              <span className="block text-[9px] text-muted-foreground">
                                Cuota {item.cuotaActualNumero}/{item.cuotasAcordadas} ·{" "}
                                {item.cuotasPagadas ?? 0} pagas · Faltan{" "}
                                {item.cuotasPendientes ??
                                  Math.max(
                                    0,
                                    item.cuotasAcordadas - (item.cuotasPagadas ?? 0),
                                  )}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                openFriendAbonoFromHome({
                                  id: item.id,
                                  amigo: item.amigo,
                                  concepto: item.concepto,
                                  cuotaMes: item.cuotaSugeridaAmigo,
                                  saldoPendiente: item.saldoPendiente,
                                })
                              }
                              className="rounded-xl bg-teal-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-teal-500 transition-colors shadow-xs cursor-pointer"
                            >
                              Abonar
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* =====================================================================
              VISTA DE CARDS VISUALES: CUENTAS DE AHORROS, TARJETAS Y BOLSILLOS
             ===================================================================== */}
          {showProductsSection && (
            <section className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs">
          <div className="flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <FolderKanban className="h-3 w-3" />
                Portafolio Financiero
              </span>
              <h2 className="mt-1.5 text-lg font-bold tracking-tight text-foreground">
                Categorías: Cuentas Bancarias, Tarjetas y Bolsillos
              </h2>
              <p className="text-xs text-muted-foreground">
                Cada bolsillo está asociado directamente a una cuenta bancaria.
                Explora por categoría o administra tus tarjetas visuales.
              </p>
            </div>

            {/* Botones rápidos para crear cada categoría */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => openNewEntityModal("account")}
              >
                <Landmark className="h-3.5 w-3.5 text-emerald-500" />+ Cuenta
                Bancaria
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openNewEntityModal("card")}
              >
                <CreditCard className="h-3.5 w-3.5 text-amber-500" />+ Tarjeta
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!accountsCount) {
                    openNewEntityModal("account");
                  } else {
                    openNewEntityModal("pocket");
                  }
                }}
                title={
                  !accountsCount
                    ? "Primero crea una cuenta bancaria para asociar el bolsillo"
                    : "Crear nuevo bolsillo asociado a una cuenta"
                }
              >
                <PiggyBank className="h-3.5 w-3.5 text-indigo-500" />+ Bolsillo
              </Button>
            </div>
          </div>

          {/* Selector de Categorías con contador */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {(
              [
                {
                  id: "todas",
                  label: "Vista General",
                  count: accountsCount + cardsCount + pocketsCount,
                  icon: <Layers className="h-3.5 w-3.5" />,
                },
                {
                  id: "cuentas",
                  label: "Cuentas Bancarias",
                  count: accountsCount,
                  icon: <Landmark className="h-3.5 w-3.5" />,
                },
                {
                  id: "tarjetas",
                  label: "Tarjetas de Crédito",
                  count: cardsCount,
                  icon: <CreditCard className="h-3.5 w-3.5" />,
                },
                {
                  id: "bolsillos",
                  label: "Bolsillos (Asociados a Cuenta)",
                  count: pocketsCount,
                  icon: <PiggyBank className="h-3.5 w-3.5" />,
                },
              ] as const
            ).map((cat) => {
              const active = productCategoryTab === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setProductCategoryTab(cat.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
                    active
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 shadow-xs dark:text-emerald-400"
                      : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px]",
                      active
                        ? "bg-emerald-500 text-white"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 space-y-8">
            {/* 1. CATEGORÍA: CUENTAS BANCARIAS (Con sus bolsillos asociados) */}
            {(productCategoryTab === "todas" ||
              productCategoryTab === "cuentas") && (
              <div className="overflow-hidden rounded-3xl border border-border bg-card/40 shadow-xs transition-all">
                <div
                  onClick={() => toggleProductSection("cuentas")}
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    >
                      <ChevronRight
                        className={cn(
                          "h-4 w-4 transition-transform duration-200",
                          expandedProductSections.cuentas && "rotate-90",
                        )}
                      />
                    </button>
                    <div className="flex items-center gap-2">
                      <Landmark className="h-4 w-4 text-emerald-500" />
                      <h3 className="text-sm font-bold text-foreground">
                        Cuentas Bancarias y Billeteras
                      </h3>
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        {accountsCount}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openNewEntityModal("account");
                      }}
                      className="rounded-xl border border-border bg-card px-2.5 py-1 text-xs font-semibold text-emerald-600 hover:bg-muted dark:text-emerald-400 cursor-pointer"
                    >
                      + Agregar cuenta
                    </button>
                  </div>
                </div>

                {expandedProductSections.cuentas && (
                  <div className="border-t border-border/60 p-4 pt-3">
                    {!accountsCount ? (
                      <div className="rounded-3xl border border-dashed border-border bg-muted/20 p-8 text-center">
                        <Landmark className="mx-auto h-8 w-8 text-muted-foreground/50" />
                        <p className="mt-2.5 text-sm font-semibold text-foreground">
                          No tienes cuentas bancarias registradas
                        </p>
                        <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
                          Crea primero tu cuenta bancaria o billetera (ej.
                          Bancolombia, Nequi, Davivienda). Luego podrás asociarle
                          bolsillos de ahorro o de negocio.
                        </p>
                        <Button
                          size="sm"
                          onClick={() => openNewEntityModal("account")}
                          className="mt-4"
                        >
                          + Crear mi primera cuenta bancaria
                        </Button>
                      </div>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {summary?.accounts.map((acc) => {
                          const linkedPockets =
                            summary.pockets.filter((p) => p.cuentaId === acc.id) ??
                            [];
                          return (
                            <div
                              key={acc.id}
                              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-card via-card to-emerald-500/5 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md"
                            >
                              {/* Cabecera de la tarjeta de cuenta bancaria */}
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 shadow-inner dark:text-emerald-400">
                                      {acc.tipo === "banco" ? (
                                        <Landmark className="h-5 w-5" />
                                      ) : acc.tipo === "billetera" ? (
                                        <Wallet className="h-5 w-5" />
                                      ) : (
                                        <Banknote className="h-5 w-5" />
                                      )}
                                    </div>
                                    <div>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="inline-block rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                          {acc.tipo === "banco"
                                            ? "Cuenta Bancaria"
                                            : acc.tipo === "billetera"
                                              ? "Billetera Digital"
                                              : "Efectivo"}
                                        </span>
                                        {acc.esBajoMonto && (
                                          <span className="inline-block rounded-md bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                                            Bajo Monto · 4x1000
                                          </span>
                                        )}
                                      </div>
                                      <h4 className="mt-0.5 text-base font-bold text-foreground">
                                        {acc.nombre}
                                      </h4>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openEditAccountModal(acc)}
                                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                                      title="Editar cuenta"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleDeleteAccount(acc.id)
                                      }
                                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                                      title="Eliminar cuenta"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Saldo Disponible en la Cuenta */}
                                <div className="mt-5 rounded-2xl bg-muted/50 p-3.5">
                                  <span className="text-[11px] font-medium text-muted-foreground">
                                    Saldo disponible en cuenta
                                  </span>
                                  <p className="mt-0.5 font-mono text-2xl font-bold tracking-tight text-foreground">
                                    $ {formatWithThousandsDots(acc.saldoActual)}
                                  </p>
                                  <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                                    <span>
                                      Base inicial: ${" "}
                                      {formatWithThousandsDots(acc.saldoInicial)}
                                    </span>
                                    <span>Desde {acc.fechaInicial}</span>
                                  </div>
                                </div>

                                {/* Control de Tope Mensual 4x1000 (Cuentas de Bajo Monto) */}
                                {acc.esBajoMonto && acc.tope4x1000Efectivo > 0 && (() => {
                                  const used4x1000Pct = Math.min(
                                    100,
                                    Math.round(
                                      (acc.salidasMesActual / acc.tope4x1000Efectivo) * 100,
                                    ),
                                  );
                                  const isExceeded = acc.excedente4x1000Mes > 0;
                                  const isNearLimit = !isExceeded && used4x1000Pct >= 80;
                                  return (
                                    <div
                                      className={cn(
                                        "mt-3 rounded-2xl border p-3 text-xs",
                                        isExceeded
                                          ? "border-rose-500/30 bg-rose-500/10"
                                          : isNearLimit
                                            ? "border-amber-500/30 bg-amber-500/10"
                                            : "border-border/70 bg-muted/30",
                                      )}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-bold text-foreground">
                                          Tope 4x1000 del mes (65 UVT)
                                        </span>
                                        <span className="text-[10px] font-medium text-muted-foreground">
                                          Reinicia el día 1
                                        </span>
                                      </div>

                                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                        <div
                                          className={cn(
                                            "h-full rounded-full",
                                            isExceeded
                                              ? "bg-rose-500"
                                              : isNearLimit
                                                ? "bg-amber-500"
                                                : "bg-emerald-500",
                                          )}
                                          style={{ width: `${used4x1000Pct}%` }}
                                        />
                                      </div>

                                      <div className="mt-1.5 flex items-center justify-between text-[11px]">
                                        <span className="text-muted-foreground">
                                          Salidas mes:{" "}
                                          <strong className="font-mono text-foreground">
                                            $ {formatWithThousandsDots(acc.salidasMesActual)}
                                          </strong>
                                        </span>
                                        <span className="font-mono text-[10px] text-muted-foreground">
                                          Tope: $ {formatWithThousandsDots(acc.tope4x1000Efectivo)}
                                        </span>
                                      </div>

                                      {isExceeded ? (
                                        <p className="mt-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                          ⚠️ Tope superado por $ {formatWithThousandsDots(acc.excedente4x1000Mes)} · 4x1000 aprox: $ {formatWithThousandsDots(acc.impuesto4x1000EstimadoMes)}
                                        </p>
                                      ) : (
                                        <p
                                          className={cn(
                                            "mt-1.5 text-[11px] font-semibold",
                                            isNearLimit
                                              ? "text-amber-700 dark:text-amber-300"
                                              : "text-emerald-700 dark:text-emerald-400",
                                          )}
                                        >
                                          Te quedan $ {formatWithThousandsDots(acc.disponibleSin4x1000)} libres de 4x1000 este mes
                                        </p>
                                      )}
                                    </div>
                                  );
                                })()}
                              </div>

                              {/* Bolsillos asociados a esta cuenta bancaria */}
                              <div className="mt-4 border-t border-border/70 pt-3.5">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="inline-flex items-center gap-1.5 font-semibold text-muted-foreground">
                                    <PiggyBank className="h-3.5 w-3.5 text-indigo-500" />
                                    Bolsillos en esta cuenta ({linkedPockets.length})
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openNewEntityModal("pocket", acc.id)
                                    }
                                    className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 cursor-pointer"
                                  >
                                    + Crear bolsillo aquí
                                  </button>
                                </div>

                                {linkedPockets.length > 0 ? (
                                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                                    {linkedPockets.map((p) => (
                                      <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => openEditPocketModal(p)}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-700 transition-colors hover:bg-indigo-500/20 dark:text-indigo-300 cursor-pointer"
                                        title="Clic para editar este bolsillo"
                                      >
                                        <span>{p.nombre}:</span>
                                        <span className="font-mono font-bold">
                                          $ {formatWithThousandsDots(p.saldoActual)}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="mt-1.5 text-[11px] text-muted-foreground/80">
                                    Sin bolsillos asociados aún.
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 2. CATEGORÍA: TARJETAS DE CRÉDITO (Diseño visual de tarjeta física con chip y barra de cupo) */}
            {(productCategoryTab === "todas" ||
              productCategoryTab === "tarjetas") && (
              <div className="overflow-hidden rounded-3xl border border-border bg-card/40 shadow-xs transition-all">
                <div
                  onClick={() => toggleProductSection("tarjetas")}
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    >
                      <ChevronRight
                        className={cn(
                          "h-4 w-4 transition-transform duration-200",
                          expandedProductSections.tarjetas && "rotate-90",
                        )}
                      />
                    </button>
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-amber-500" />
                      <h3 className="text-sm font-bold text-foreground">
                        Tarjetas de Crédito
                      </h3>
                      <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                        {cardsCount}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openNewEntityModal("card");
                      }}
                      className="rounded-xl border border-border bg-card px-2.5 py-1 text-xs font-semibold text-amber-600 hover:bg-muted dark:text-amber-400 cursor-pointer"
                    >
                      + Agregar tarjeta
                    </button>
                  </div>
                </div>

                {expandedProductSections.tarjetas && (
                  <div className="border-t border-border/60 p-4 pt-3">
                    {!cardsCount ? (
                      <div className="rounded-3xl border border-dashed border-border bg-muted/20 p-8 text-center">
                        <CreditCard className="mx-auto h-8 w-8 text-muted-foreground/50" />
                        <p className="mt-2.5 text-sm font-semibold text-foreground">
                          No tienes tarjetas de crédito registradas
                        </p>
                        <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
                          Agrega las tarjetas que manejes con su cupo aprobado, día
                          de corte y día límite de pago para visualizarlas como
                          tarjetas interactivas.
                        </p>
                        <Button
                          size="sm"
                          onClick={() => openNewEntityModal("card")}
                          className="mt-4"
                        >
                          + Agregar mi primera tarjeta
                        </Button>
                      </div>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {summary?.cards.map((card, index) => {
                          const usedPct =
                            card.cupo > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (card.gastoAcumulado / card.cupo) * 100,
                                  ),
                                )
                              : 0;
                          const gradient =
                            CARD_GRADIENTS[index % CARD_GRADIENTS.length];

                          return (
                            <div
                              key={card.id}
                              className={cn(
                                "relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br p-5 text-white shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl",
                                gradient,
                              )}
                            >
                              {/* Brillo decorativo */}
                              <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-white/10 blur-2xl" />

                              {/* Parte superior: Chip + Nombre + Acciones */}
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2.5">
                                    {/* Chip metálico simulado */}
                                    <div className="flex h-8 w-11 items-center justify-center rounded-lg border border-amber-300/40 bg-gradient-to-br from-amber-200/80 to-amber-500/80 shadow-inner">
                                      <div className="h-4 w-6 rounded-xs border border-amber-900/30" />
                                    </div>
                                    <Wifi className="h-4 w-4 rotate-90 text-white/60" />
                                  </div>

                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openEditCardModal(card)}
                                      className="rounded-lg bg-white/10 p-1.5 text-white/80 backdrop-blur-xs transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
                                      title="Editar tarjeta"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteCard(card.id)}
                                      className="rounded-lg bg-white/10 p-1.5 text-white/80 backdrop-blur-xs transition-colors hover:bg-rose-500/40 hover:text-white cursor-pointer"
                                      title="Eliminar tarjeta"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <div className="mt-4">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-semibold uppercase tracking-widest text-white/60">
                                      Tarjeta de Crédito
                                    </span>
                                    {card.ultimos4Digitos && (
                                      <span className="font-mono text-xs tracking-widest text-white/80">
                                        •••• {card.ultimos4Digitos}
                                      </span>
                                    )}
                                  </div>
                                  <h4 className="mt-0.5 truncate text-lg font-bold tracking-wide text-white">
                                    {card.nombre}
                                  </h4>
                                </div>
                              </div>

                              {/* Parte central: Deuda / Uso, Pago Mínimo y Barra de Cupo */}
                              <div className="mt-5 space-y-2">
                                <div className="flex items-baseline justify-between">
                                  <div>
                                    <span className="text-[11px] text-white/70">
                                      Saldo / Deuda total que debes
                                    </span>
                                    <p className="font-mono text-xl font-bold text-white">
                                      $ {formatWithThousandsDots(card.gastoAcumulado)}
                                    </p>
                                  </div>
                                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                                    {usedPct}% usado
                                  </span>
                                </div>

                                {card.pagoMinimoMes && card.pagoMinimoMes > 0 ? (
                                  <div className="flex items-center justify-between rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs">
                                    <span className="text-amber-200">
                                      Pago mínimo pendiente:
                                    </span>
                                    <span className="font-mono font-bold text-amber-200">
                                      $ {formatWithThousandsDots(card.pagoMinimoMes)}
                                    </span>
                                  </div>
                                ) : card.pagoMinimoMes === 0 ? (
                                  <div className="flex items-center justify-between rounded-xl bg-emerald-400/20 px-3 py-1.5 text-xs">
                                    <span className="text-emerald-200">
                                      Pago mínimo del mes:
                                    </span>
                                    <span className="font-mono font-bold text-emerald-200">
                                      ¡Al día ($ 0)!
                                    </span>
                                  </div>
                                ) : null}

                                {card.consumosCicloActual > 0 && (
                                  <div className="flex items-center justify-between rounded-xl bg-sky-400/20 px-3 py-1.5 text-[11px]">
                                    <span className="text-sky-100">
                                      Extracto{" "}
                                      {formatYearMonthLabel(
                                        card.proximoExtractoMes,
                                        true,
                                      )}{" "}
                                      (corte {card.diaCorte}):
                                    </span>
                                    <span className="font-mono font-bold text-sky-100">
                                      + ${" "}
                                      {formatWithThousandsDots(
                                        card.consumosCicloActual,
                                      )}
                                    </span>
                                  </div>
                                )}

                                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                                  <div
                                    className={cn(
                                      "h-full rounded-full transition-all",
                                      usedPct > 80
                                        ? "bg-rose-400"
                                        : usedPct > 50
                                          ? "bg-amber-400"
                                          : "bg-emerald-400",
                                    )}
                                    style={{ width: `${usedPct}%` }}
                                  />
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-white/75">
                                  <span>
                                    Disponible: ${" "}
                                    {formatWithThousandsDots(card.cupoDisponible)}
                                  </span>
                                  <span>
                                    Cupo: $ {formatWithThousandsDots(card.cupo)}
                                  </span>
                                </div>
                              </div>

                              {/* Pie de tarjeta: Día de corte, Día de pago y Botón Pagar Tarjeta */}
                              <div className="mt-4 space-y-2.5 border-t border-white/15 pt-3">
                                <div className="flex items-center justify-between text-xs text-white/85">
                                  <span className="inline-flex items-center gap-1.5">
                                    <CalendarClock className="h-3.5 w-3.5 text-amber-300" />
                                    Corte: <strong>Día {card.diaCorte}</strong>
                                  </span>
                                  <span>
                                    Pago límite: <strong>Día {card.diaPago}</strong>
                                  </span>
                                </div>

                                <div className="flex items-center justify-between rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] text-white/90">
                                  <span className="inline-flex items-center gap-1.5 truncate">
                                    <Landmark className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                                    {card.cuentaAsociadaNombre ? (
                                      <span className="truncate">
                                        Cuenta avances:{" "}
                                        <strong>{card.cuentaAsociadaNombre}</strong>
                                      </span>
                                    ) : (
                                      <span className="text-amber-200">
                                        Sin cuenta bancaria enlazada
                                      </span>
                                    )}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => openEditCardModal(card)}
                                    className="shrink-0 font-semibold text-emerald-300 hover:underline cursor-pointer ml-2"
                                  >
                                    {card.cuentaAsociadaNombre ? "Cambiar" : "Enlazar"}
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openPayCardModal(card)}
                                    className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2 text-xs font-bold text-white shadow-md shadow-emerald-950/30 transition-colors hover:bg-emerald-400 cursor-pointer"
                                  >
                                    <Banknote className="h-3.5 w-3.5" />
                                    Abonar / Pagar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openAdjustStatementModal(card)}
                                    className="flex items-center justify-center gap-1.5 rounded-xl bg-white/15 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-amber-500/80 cursor-pointer"
                                  >
                                    <ReceiptText className="h-3.5 w-3.5 text-amber-300" />
                                    Ajustar extracto
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 3. CATEGORÍA: BOLSILLOS (Siempre asociados a una cuenta bancaria) */}
            {(productCategoryTab === "todas" ||
              productCategoryTab === "bolsillos") && (
              <div className="overflow-hidden rounded-3xl border border-border bg-card/40 shadow-xs transition-all">
                <div
                  onClick={() => toggleProductSection("bolsillos")}
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                    >
                      <ChevronRight
                        className={cn(
                          "h-4 w-4 transition-transform duration-200",
                          expandedProductSections.bolsillos && "rotate-90",
                        )}
                      />
                    </button>
                    <div className="flex items-center gap-2">
                      <PiggyBank className="h-4 w-4 text-indigo-500" />
                      <h3 className="text-sm font-bold text-foreground">
                        Bolsillos de Ahorro y Negocio
                      </h3>
                      <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                        {pocketsCount}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!accountsCount) {
                          openNewEntityModal("account");
                        } else {
                          openNewEntityModal("pocket");
                        }
                      }}
                      className="rounded-xl border border-border bg-card px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-muted dark:text-indigo-400 cursor-pointer"
                    >
                      + Agregar bolsillo
                    </button>
                  </div>
                </div>

                {expandedProductSections.bolsillos && (
                  <div className="border-t border-border/60 p-4 pt-3">
                    {!pocketsCount ? (
                      <div className="rounded-3xl border border-dashed border-border bg-muted/20 p-8 text-center">
                        <PiggyBank className="mx-auto h-8 w-8 text-muted-foreground/50" />
                        <p className="mt-2.5 text-sm font-semibold text-foreground">
                          Aún no tienes bolsillos creados
                        </p>
                        <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
                          Los bolsillos están asociados a una cuenta bancaria para
                          separar tus ahorros o el dinero del negocio sin mezclarlo
                          con tu saldo diario.
                        </p>
                        <Button
                          size="sm"
                          onClick={() => {
                            if (!accountsCount) {
                              openNewEntityModal("account");
                            } else {
                              openNewEntityModal("pocket");
                            }
                          }}
                          className="mt-4"
                        >
                          {accountsCount
                            ? "+ Crear bolsillo asociado a cuenta"
                            : "+ Crea primero una cuenta bancaria"}
                        </Button>
                      </div>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {summary?.pockets.map((pocket) => {
                          const progress =
                            pocket.meta && pocket.meta > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (pocket.saldoActual / pocket.meta) * 100,
                                  ),
                                )
                              : null;
                          const isBusiness = pocket.tipo === "negocio";

                          return (
                            <div
                              key={pocket.id}
                              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-card via-card to-indigo-500/5 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-md"
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-3">
                                    <div
                                      className={cn(
                                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-inner",
                                        isBusiness
                                          ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
                                          : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                                      )}
                                    >
                                      {isBusiness ? (
                                        <Briefcase className="h-5 w-5" />
                                      ) : (
                                        <PiggyBank className="h-5 w-5" />
                                      )}
                                    </div>
                                    <div>
                                      <span
                                        className={cn(
                                          "inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                                          isBusiness
                                            ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                                            : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                                        )}
                                      >
                                        Bolsillo {pocket.tipo}
                                      </span>
                                      <h4 className="mt-0.5 text-base font-bold text-foreground">
                                        {pocket.nombre}
                                      </h4>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openEditPocketModal(pocket)}
                                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                                      title="Editar bolsillo"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleDeletePocket(pocket.id)
                                      }
                                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                                      title="Eliminar bolsillo"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Insignia obligatoria de Cuenta Bancaria Asociada */}
                                <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                                  <Link2 className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">
                                    Cuenta:{" "}
                                    <strong>
                                      {pocket.cuentaNombre ?? "Cuenta bancaria"}
                                    </strong>
                                  </span>
                                </div>

                                <div className="mt-4 rounded-2xl bg-muted/50 p-3.5">
                                  <span className="text-[11px] font-medium text-muted-foreground">
                                    Saldo acumulado en bolsillo
                                  </span>
                                  <p className="mt-0.5 font-mono text-2xl font-bold tracking-tight text-foreground">
                                    $ {formatWithThousandsDots(pocket.saldoActual)}
                                  </p>

                                  {progress !== null && (
                                    <div className="mt-3 space-y-1.5">
                                      <div className="flex justify-between text-[11px] text-muted-foreground">
                                        <span>Progreso hacia la meta</span>
                                        <span className="font-semibold text-foreground">
                                          {progress}%
                                        </span>
                                      </div>
                                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                        <div
                                          className="h-full rounded-full bg-emerald-500 transition-all"
                                          style={{ width: `${progress}%` }}
                                        />
                                      </div>
                                      <p className="text-[11px] text-muted-foreground">
                                        Meta: ${" "}
                                        {formatWithThousandsDots(pocket.meta ?? 0)}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
          )}

          {/* VISTA: FACTURAS Y GASTOS FIJOS (Arriendo, Plan Móvil, Internet, Servicios) */}
          {activeView === "facturas" && (
            <BillsSection
              balances={summary}
              onDataChange={loadData}
              onOpenNewMovement={() => openNewMovementModal("suscripcion")}
            />
          )}

          {/* VISTA: FASE 3 — PAGO MENSUAL POR TARJETA, COMPRAS A CUOTAS Y SUSCRIPCIONES */}
          {activeView === "cuotas" && (
            <Phase3Section
              balances={summary}
              onDataChange={loadData}
              onRequestNewCard={() => openNewEntityModal("card")}
            />
          )}

          {/* VISTA: FASE 4 — CUENTAS POR COBRAR A AMIGOS Y ABONOS */}
          {activeView === "amigos" && (
            <Phase4Section
              balances={summary}
              onDataChange={loadData}
              onRequestNewAccount={() => openNewEntityModal("account")}
            />
          )}

          {/* VISTA: FASE 5 — RESUMEN MENSUAL CON GRÁFICOS, AJUSTE DE SALDO, EXPORTAR CSV Y APP INSTALABLE */}
          {activeView === "analitica" && (
            <Phase5Section
              balances={summary}
              transactions={transactions}
              onDataChange={loadData}
              onRequestNewAccount={() => openNewEntityModal("account")}
            />
          )}

          {/* VISTA: HISTORIAL Y FILTROS DE MOVIMIENTOS (Se muestra en "movimientos" o últimos 5 en "resumen") */}
          {(activeView === "movimientos" || activeView === "resumen") && (
            <section className="rounded-3xl border border-border bg-card p-5 shadow-xs">
              {activeView === "resumen" && (
                <div className="mb-4 flex items-center justify-between border-b border-border/70 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-foreground">
                      Últimos Movimientos Registrados
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Vista rápida de tus movimientos recientes
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectView("movimientos")}
                    className="text-xs font-semibold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 cursor-pointer"
                  >
                    Ver todo el historial →
                  </button>
                </div>
              )}
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-muted/70 p-1">
                {(
                  [
                    { id: "todos", label: "Todos" },
                    { id: "gasto", label: "Gastos" },
                    { id: "ingreso", label: "Ingresos" },
                    { id: "transferencia", label: "Transferencias" },
                    { id: "retiro", label: "Retiros" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterType(tab.id)}
                    className={cn(
                      "rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                      filterType === tab.id
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openNewMovementModal("transferencia")}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-indigo-500" />
                  Transferencia
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    openNewMovementModal("gasto", { gastoMedio: "efectivo" })
                  }
                >
                  <Banknote className="h-3.5 w-3.5 text-amber-500" />
                  Gasto en Efectivo
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nota o notificación..."
                  className="pl-9"
                />
              </div>

              <SearchableSelect
                options={filterSourceOptions}
                value={filterAccountOrCard}
                onChange={setFilterAccountOrCard}
                placeholder="Filtrar por cuenta o tarjeta..."
                searchPlaceholder="Buscar cuenta o tarjeta..."
              />

              <SearchableSelect
                options={allFilterCategoryOptions}
                value={filterCategory}
                onChange={setFilterCategory}
                placeholder="Filtrar por categoría o comercio..."
                searchPlaceholder="Buscar D1, Ara, Gasolina, Simona..."
              />
            </div>
          </div>

          <div className="mt-6 divide-y divide-border/70">
            {loading ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                Cargando movimientos y calculando saldos...
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <Filter className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-foreground">
                  No hay movimientos registrados
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Agrega tus cuentas o tarjetas arriba y registra tus
                  movimientos.
                </p>
              </div>
            ) : (
              filteredTransactions.map((tx) => {
                const cat = allCategoryOptions.find(
                  (c) => c.value === tx.categoria,
                );
                const originAcc = summary?.accounts.find(
                  (a) => a.id === tx.cuentaId,
                );
                const destAcc = summary?.accounts.find(
                  (a) => a.id === tx.cuentaDestinoId,
                );
                const card = summary?.cards.find((c) => c.id === tx.tarjetaId);
                const pocket = summary?.pockets.find(
                  (p) => p.id === tx.bolsilloId,
                );

                return (
                  <div
                    key={tx.id}
                    className="group flex flex-col justify-between gap-3 py-4 transition-colors first:pt-2 last:pb-1 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={cn(
                          "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                          tx.tipo === "ingreso" &&
                            "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                          tx.tipo === "gasto" &&
                            "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                          tx.tipo === "transferencia" &&
                            "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
                          tx.tipo === "retiro" &&
                            "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                        )}
                      >
                        {tx.tipo === "ingreso" && (
                          <ArrowDownLeft className="h-5 w-5" />
                        )}
                        {tx.tipo === "gasto" && (
                          <ArrowUpRight className="h-5 w-5" />
                        )}
                        {tx.tipo === "transferencia" && (
                          <ArrowLeftRight className="h-5 w-5" />
                        )}
                        {tx.tipo === "retiro" && (
                          <Banknote className="h-5 w-5" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-foreground">
                            {tx.nota || cat?.label || tx.categoria}
                          </p>
                          <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {tx.tipo}
                          </span>
                          {pocket && (
                            <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                              Bolsillo: {pocket.nombre}
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                          <span>{cat?.label ?? tx.categoria}</span>
                          <span>•</span>
                          {tx.tipo === "transferencia" ||
                          tx.tipo === "retiro" ? (
                            <span className="font-medium text-foreground/80">
                              {originAcc?.nombre ?? "Origen"} →{" "}
                              {destAcc?.nombre ?? "Efectivo"}
                            </span>
                          ) : (
                            <span className="font-medium text-foreground/80">
                              {card
                                ? `Tarjeta ${card.nombre}`
                                : (originAcc?.nombre ?? "Cuenta")}
                            </span>
                          )}
                          <span>•</span>
                          <span>{tx.fecha}</span>
                        </div>

                        {tx.textoOriginal && (
                          <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground/75">
                            SMS/Correo: “{tx.textoOriginal}”
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <span
                        className={cn(
                          "font-mono text-base font-bold",
                          tx.tipo === "ingreso"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : tx.tipo === "gasto"
                              ? "text-foreground"
                              : "text-indigo-600 dark:text-indigo-400",
                        )}
                      >
                        {tx.tipo === "ingreso"
                          ? "+"
                          : tx.tipo === "gasto"
                            ? "-"
                            : "⇄"}{" "}
                        $ {formatWithThousandsDots(tx.monto)}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditMovementModal(tx)}
                          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                          title="Editar movimiento"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteTransaction(tx.id)}
                          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                          title="Eliminar movimiento"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
          )}
        </main>

        {/* =====================================================================
            BARRA DE NAVEGACIÓN INFERIOR EN CELULAR + BOTÓN DE MENÚ DESPLEGABLE
           ===================================================================== */}
        <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-border/80 bg-card/95 px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
          {navItems.map((tab) => {
            const active = tab.activeCheck(activeView);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectView(tab.id)}
                className={cn(
                  "relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold transition-colors cursor-pointer",
                  active
                    ? "text-emerald-600 dark:text-emerald-400 font-bold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.icon}
                <span className="max-w-full truncate">{tab.shortLabel}</span>
                {tab.badge !== undefined && (
                  <span className="absolute top-0.5 right-2 h-2 w-2 rounded-full bg-emerald-500" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <Menu className="h-4 w-4" />
            <span className="max-w-full truncate">Menú</span>
          </button>
        </nav>
      </div>

      {/* MODAL 1: Crear / Editar Movimiento (Gasto, Ingreso, Transferir) */}
      {(() => {
        const activeMovementFlow: "gasto" | "ingreso" | "transferencia" =
          txForm.modalTab === "ingreso"
            ? "ingreso"
            : txForm.modalTab === "transferencia" || txForm.modalTab === "retiro"
              ? "transferencia"
              : "gasto";

        const isEditing = Boolean(txForm.id);

        return (
          <Modal
            open={txModalOpen}
            onClose={() => setTxModalOpen(false)}
            isDirty={isTxFormDirty}
            size="lg"
            icon={
              activeMovementFlow === "ingreso" ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="h-5 w-5" />
                </div>
              ) : activeMovementFlow === "transferencia" ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                  <ArrowLeftRight className="h-5 w-5" />
                </div>
              ) : txForm.esGastoFijo ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <ReceiptText className="h-5 w-5" />
                </div>
              ) : txForm.sourceTarget.startsWith("card:") && Number(txForm.cuotasTarjeta || 1) > 1 ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Calculator className="h-5 w-5" />
                </div>
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  <TrendingDown className="h-5 w-5" />
                </div>
              )
            }
            title={
              isEditing
                ? "Editar movimiento"
                : activeMovementFlow === "ingreso"
                  ? "Registrar Ingreso de Dinero"
                  : activeMovementFlow === "transferencia"
                    ? txForm.transferenciaModo === "cuenta_bolsillo"
                      ? "Transferir Cuenta ↔ Bolsillo"
                      : txForm.transferenciaModo === "efectivo_cuenta"
                        ? "Depositar Efectivo a Cuenta"
                        : "Transferir entre Cuentas"
                    : txForm.esGastoFijo
                      ? "Nueva Factura o Gasto Fijo Mensual"
                      : txForm.gastoMedio === "tarjeta" && Number(txForm.cuotasTarjeta || 1) > 1
                        ? "Nueva Compra a Cuotas con Tarjeta"
                        : txForm.gastoMedio === "efectivo"
                          ? "Registrar Gasto en Efectivo"
                          : "Registrar Nuevo Gasto"
            }
            description={
              isEditing
                ? "Modifica los detalles del movimiento seleccionado."
                : activeMovementFlow === "ingreso"
                  ? "Registra entradas de dinero en tus cuentas bancarias o en efectivo."
                  : activeMovementFlow === "transferencia"
                    ? "Mueve tu dinero entre cuentas, hacia/desde bolsillos o deposita efectivo."
                    : "Elige el medio de pago, ingresa el monto y clasifica tu gasto."
            }
          >
            <form onSubmit={handleSaveTransaction} className="space-y-4">
              {/* Selector de tipo principal (3 botones claros y directos) */}
              {!isEditing && (
                <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-muted/60 p-1.5 border border-border/60">
                  <button
                    type="button"
                    onClick={() => {
                      const firstBank = bankAccountsOnly[0]?.id ?? "";
                      setTxForm((prev) => ({
                        ...prev,
                        modalTab: "gasto",
                        tipo: "gasto",
                        gastoMedio: prev.gastoMedio || "cuenta",
                        sourceTarget:
                          prev.gastoMedio === "tarjeta"
                            ? summary?.cards[0]?.id
                              ? `card:${summary.cards[0].id}`
                              : ""
                            : prev.gastoMedio === "efectivo"
                              ? cashAccount
                                ? `acc:${cashAccount.id}`
                                : ""
                              : firstBank
                                ? `acc:${firstBank}`
                                : "",
                        bolsilloId: "ninguno",
                        categoria:
                          prev.categoria === "salario" ||
                          prev.categoria === "honorarios" ||
                          prev.categoria === "transferencia" ||
                          prev.categoria === "retiro"
                            ? "restaurante"
                            : prev.categoria,
                      }));
                    }}
                    className={cn(
                      "flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 rounded-xl py-2.5 px-2 text-xs transition-all cursor-pointer font-semibold",
                      activeMovementFlow === "gasto"
                        ? "bg-rose-600 text-white shadow-md shadow-rose-600/25"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
                    )}
                  >
                    <TrendingDown className="h-4 w-4 shrink-0" />
                    <span>Gasto (-)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const firstBank = bankAccountsOnly[0]?.id ?? "";
                      setTxForm((prev) => ({
                        ...prev,
                        modalTab: "ingreso",
                        tipo: "ingreso",
                        ingresoMedio: "cuenta",
                        sourceTarget: firstBank ? `acc:${firstBank}` : "",
                        categoria: "salario",
                        bolsilloId: "ninguno",
                      }));
                    }}
                    className={cn(
                      "flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 rounded-xl py-2.5 px-2 text-xs transition-all cursor-pointer font-semibold",
                      activeMovementFlow === "ingreso"
                        ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/25"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
                    )}
                  >
                    <TrendingUp className="h-4 w-4 shrink-0" />
                    <span>Ingreso (+)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const firstBank = bankAccountsOnly[0]?.id ?? "";
                      const secondBank =
                        bankAccountsOnly.find((a) => a.id !== firstBank)?.id ?? "";
                      setTxForm((prev) => ({
                        ...prev,
                        modalTab: "transferencia",
                        tipo: "transferencia",
                        transferenciaModo: "cuentas",
                        bolsilloDireccion: "a_bolsillo",
                        sourceTarget: firstBank ? `acc:${firstBank}` : "",
                        cuentaDestinoId: secondBank,
                        bolsilloId: "ninguno",
                        categoria: "transferencia",
                      }));
                    }}
                    className={cn(
                      "flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 rounded-xl py-2.5 px-2 text-xs transition-all cursor-pointer font-semibold",
                      activeMovementFlow === "transferencia"
                        ? "bg-sky-600 text-white shadow-md shadow-sky-600/25"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
                    )}
                  >
                    <ArrowLeftRight className="h-4 w-4 shrink-0" />
                    <span>Transferir</span>
                  </button>
                </div>
              )}

              {/* PASO 1 DE GASTO: Elegir Cuenta bancaria, Tarjeta de crédito o Efectivo ANTES del monto */}
              {activeMovementFlow === "gasto" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    1. ¿Cómo realizaste este gasto? *
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-muted/50 p-1 border border-border/60">
                    <button
                      type="button"
                      onClick={() => {
                        const firstBank = bankAccountsOnly[0]?.id ?? "";
                        setTxForm((prev) => ({
                          ...prev,
                          gastoMedio: "cuenta",
                          sourceTarget:
                            prev.sourceTarget.startsWith("acc:") &&
                            bankAccountsOnly.some(
                              (a) => `acc:${a.id}` === prev.sourceTarget,
                            )
                              ? prev.sourceTarget
                              : firstBank
                                ? `acc:${firstBank}`
                                : "",
                          bolsilloId: "ninguno",
                          cuotasTarjeta: 1,
                          tasaEATarjeta: 0,
                          esPropia: true,
                        }));
                      }}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-semibold transition-all cursor-pointer",
                        txForm.gastoMedio === "cuenta"
                          ? "bg-card text-emerald-600 dark:text-emerald-400 shadow-xs font-bold border border-emerald-500/30"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Landmark className="h-3.5 w-3.5 shrink-0" />
                      <span>Cuenta</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const firstCard = summary?.cards[0]?.id ?? "";
                        setTxForm((prev) => ({
                          ...prev,
                          gastoMedio: "tarjeta",
                          sourceTarget:
                            prev.sourceTarget.startsWith("card:")
                              ? prev.sourceTarget
                              : firstCard
                                ? `card:${firstCard}`
                                : "",
                          bolsilloId: "ninguno",
                        }));
                      }}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-semibold transition-all cursor-pointer",
                        txForm.gastoMedio === "tarjeta"
                          ? "bg-card text-amber-600 dark:text-amber-400 shadow-xs font-bold border border-amber-500/30"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <CreditCard className="h-3.5 w-3.5 shrink-0" />
                      <span>Tarjeta</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTxForm((prev) => ({
                          ...prev,
                          gastoMedio: "efectivo",
                          sourceTarget: cashAccount ? `acc:${cashAccount.id}` : "",
                          bolsilloId: "ninguno",
                          cuotasTarjeta: 1,
                          tasaEATarjeta: 0,
                          esPropia: true,
                          categoria:
                            prev.categoria === "retiro_efectivo"
                              ? "restaurante"
                              : prev.categoria,
                        }));
                      }}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-semibold transition-all cursor-pointer",
                        txForm.gastoMedio === "efectivo"
                          ? "bg-card text-teal-600 dark:text-teal-400 shadow-xs font-bold border border-teal-500/30"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Banknote className="h-3.5 w-3.5 shrink-0" />
                      <span>Efectivo</span>
                    </button>
                  </div>
                </div>
              )}

              {/* PASO 1 DE INGRESO: Elegir Cuenta bancaria o Efectivo */}
              {activeMovementFlow === "ingreso" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    1. ¿Dónde recibiste el dinero? *
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-muted/50 p-1 border border-border/60">
                    <button
                      type="button"
                      onClick={() => {
                        const firstBank = bankAccountsOnly[0]?.id ?? "";
                        setTxForm((prev) => ({
                          ...prev,
                          ingresoMedio: "cuenta",
                          sourceTarget: firstBank ? `acc:${firstBank}` : "",
                          bolsilloId: "ninguno",
                        }));
                      }}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-semibold transition-all cursor-pointer",
                        txForm.ingresoMedio === "cuenta"
                          ? "bg-card text-emerald-600 dark:text-emerald-400 shadow-xs font-bold border border-emerald-500/30"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Landmark className="h-3.5 w-3.5 shrink-0" />
                      <span>Cuenta bancaria</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTxForm((prev) => ({
                          ...prev,
                          ingresoMedio: "efectivo",
                          sourceTarget: cashAccount ? `acc:${cashAccount.id}` : "",
                          bolsilloId: "ninguno",
                        }));
                      }}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-semibold transition-all cursor-pointer",
                        txForm.ingresoMedio === "efectivo"
                          ? "bg-card text-teal-600 dark:text-teal-400 shadow-xs font-bold border border-teal-500/30"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Banknote className="h-3.5 w-3.5 shrink-0" />
                      <span>Efectivo en mano</span>
                    </button>
                  </div>
                </div>
              )}

              {/* PASO 1 DE TRANSFERENCIA: Entre Cuentas, Cuenta ↔ Bolsillo o Efectivo → Cuenta */}
              {activeMovementFlow === "transferencia" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    1. Tipo de transferencia *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 rounded-xl bg-muted/60 p-1 border border-border/50">
                    <button
                      type="button"
                      onClick={() => {
                        const firstBank = bankAccountsOnly[0]?.id ?? "";
                        const secondBank =
                          bankAccountsOnly.find((a) => a.id !== firstBank)?.id ?? "";
                        setTxForm((prev) => ({
                          ...prev,
                          transferenciaModo: "cuentas",
                          sourceTarget: firstBank ? `acc:${firstBank}` : "",
                          cuentaDestinoId: secondBank,
                          bolsilloId: "ninguno",
                        }));
                      }}
                      className={cn(
                        "rounded-lg py-1.5 px-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1",
                        txForm.transferenciaModo === "cuentas"
                          ? "bg-card text-foreground shadow-xs font-bold"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                      <span>Entre Cuentas</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const firstBank = bankAccountsOnly[0]?.id ?? "";
                        const firstPock =
                          summary?.pockets.find((p) => p.cuentaId === firstBank)?.id ??
                          summary?.pockets[0]?.id ??
                          "ninguno";
                        const ownerBank =
                          summary?.pockets.find((p) => p.id === firstPock)?.cuentaId ??
                          firstBank;
                        setTxForm((prev) => ({
                          ...prev,
                          transferenciaModo: "cuenta_bolsillo",
                          bolsilloDireccion: "a_bolsillo",
                          sourceTarget: ownerBank ? `acc:${ownerBank}` : "",
                          bolsilloId: firstPock,
                          cuentaDestinoId: "",
                        }));
                      }}
                      className={cn(
                        "rounded-lg py-1.5 px-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1",
                        txForm.transferenciaModo === "cuenta_bolsillo"
                          ? "bg-card text-foreground shadow-xs font-bold"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <PiggyBank className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                      <span>Cuenta ↔ Bolsillo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const firstBank = bankAccountsOnly[0]?.id ?? "";
                        setTxForm((prev) => ({
                          ...prev,
                          transferenciaModo: "efectivo_cuenta",
                          sourceTarget: cashAccount ? `acc:${cashAccount.id}` : "",
                          cuentaDestinoId: firstBank,
                          bolsilloId: "ninguno",
                        }));
                      }}
                      className={cn(
                        "rounded-lg py-1.5 px-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1",
                        txForm.transferenciaModo === "efectivo_cuenta"
                          ? "bg-card text-foreground shadow-xs font-bold"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Banknote className="h-3.5 w-3.5 text-teal-500 shrink-0" />
                      <span>Efectivo → Cuenta</span>
                    </button>
                  </div>
                </div>
              )}

              {/* PASO 2: Monto y Fecha (Justo después de elegir el medio) */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>
                      {activeMovementFlow === "ingreso"
                        ? "2. Monto del ingreso *"
                        : activeMovementFlow === "transferencia"
                          ? "2. Monto a transferir *"
                          : txForm.esGastoFijo
                            ? "2. Valor de la factura (Opcional si es variable)"
                            : "2. Monto del gasto *"}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-normal">COP ($)</span>
                  </label>
                  <CurrencyInput
                    value={txForm.monto}
                    onChange={(val) =>
                      setTxForm((prev) => {
                        const nextMonto = Number(val || 0);
                        // Si tenía un bolsillo seleccionado en gasto pero el nuevo monto supera su saldo, lo limpia
                        let nextBolsillo = prev.bolsilloId;
                        if (
                          prev.tipo === "gasto" &&
                          prev.gastoMedio === "cuenta" &&
                          nextBolsillo &&
                          nextBolsillo !== "ninguno" &&
                          nextMonto > 0
                        ) {
                          const p = summary?.pockets.find(
                            (pk) => pk.id === nextBolsillo,
                          );
                          if (p && p.saldoActual < nextMonto) {
                            nextBolsillo = "ninguno";
                          }
                        }
                        return { ...prev, monto: val, bolsilloId: nextBolsillo };
                      })
                    }
                    placeholder={txForm.esGastoFijo ? "0 (dejar en 0 o vacío si varía cada mes)" : "150.000"}
                    required={!txForm.esGastoFijo}
                  />
                  {txForm.esGastoFijo && (!txForm.monto || Number(txForm.monto) === 0) && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                      💡 Factura variable: Quedará pendiente en Inicio para pagar cuando llegue el cobro.
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    {txForm.esGastoFijo ? "Fecha (define día de cobro)" : "Fecha"}
                  </label>
                  <DatePicker
                    value={txForm.fecha}
                    onChange={(val) =>
                      setTxForm((prev) => ({
                        ...prev,
                        fecha: val,
                        suscripcionDiaCobro: Number(val.slice(8, 10)) || prev.suscripcionDiaCobro,
                      }))
                    }
                  />
                </div>
              </div>

              {/* Aviso en tiempo real de tope 4x1000 para cuentas de Bajo Monto */}
              {activeMovementFlow !== "ingreso" &&
                ((activeMovementFlow === "gasto" && txForm.gastoMedio === "cuenta") ||
                  (activeMovementFlow === "transferencia" &&
                    txForm.transferenciaModo === "cuentas")) &&
                txForm.sourceTarget.startsWith("acc:") &&
                (() => {
                  const accId = txForm.sourceTarget.slice(4);
                  const acc = summary?.accounts.find((a) => a.id === accId);
                  if (!acc || !acc.esBajoMonto || acc.tope4x1000Efectivo <= 0) {
                    return null;
                  }
                  const montoNum = Number(txForm.monto || 0);
                  const nuevoAcumulado = acc.salidasMesActual + montoNum;
                  if (nuevoAcumulado > acc.tope4x1000Efectivo) {
                    const excedenteMov = Math.min(
                      montoNum,
                      nuevoAcumulado - acc.tope4x1000Efectivo,
                    );
                    const gmfAprox = Math.round(excedenteMov * 0.004);
                    return (
                      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
                        <p className="font-bold">
                          ⚠️ Alerta 4x1000 en {acc.nombre} (Bajo Monto)
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed">
                          Te quedan{" "}
                          <strong>
                            $ {formatWithThousandsDots(acc.disponibleSin4x1000)}
                          </strong>{" "}
                          libres este mes. Con este movimiento superarás el tope de{" "}
                          <strong>
                            $ {formatWithThousandsDots(acc.tope4x1000Efectivo)}
                          </strong>{" "}
                          {gmfAprox > 0
                            ? `y se generaría aprox. $ ${formatWithThousandsDots(gmfAprox)} de 4x1000.`
                            : "(ya superaste el tope del mes)."}
                        </p>
                      </div>
                    );
                  }
                  return (
                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
                      <span>
                        <strong>{acc.nombre} (Bajo Monto):</strong>{" "}
                        {montoNum > 0
                          ? `Quedarán $ ${formatWithThousandsDots(acc.tope4x1000Efectivo - nuevoAcumulado)} libres de 4x1000`
                          : `Tienes $ ${formatWithThousandsDots(acc.disponibleSin4x1000)} libres de 4x1000 este mes`}
                      </span>
                      <span className="shrink-0 text-[10px] opacity-75">
                        Reinicia el 1
                      </span>
                    </div>
                  );
                })()}

              {/* ============================================================= */}
              {/* FLUJO 1: GASTO (Cuenta + Bolsillo, Tarjeta de Crédito o Efectivo) */}
              {/* ============================================================= */}
              {activeMovementFlow === "gasto" && (() => {
                const montoNum = Number(txForm.monto || 0);
                const selectedBankId = txForm.sourceTarget.replace(/^acc:/, "");
                const selectedBankAcc = bankAccountsOnly.find(
                  (a) => a.id === selectedBankId,
                );
                const selectedCardId = txForm.sourceTarget.replace(/^card:/, "");
                const selectedCardObj = (summary?.cards ?? []).find(
                  (c) => c.id === selectedCardId,
                );
                const cardExtractoInfo = selectedCardObj
                  ? getExtractoMonthInfo(txForm.fecha, selectedCardObj.diaCorte)
                  : null;
                const pocketsOfAccount = (summary?.pockets ?? []).filter(
                  (p) => p.cuentaId === selectedBankId,
                );
                const hasPockets = pocketsOfAccount.length > 0;
                const usingPocket = Boolean(
                  txForm.bolsilloId && txForm.bolsilloId !== "ninguno",
                );
                const affordablePockets = pocketsOfAccount.filter(
                  (p) => p.saldoActual >= montoNum,
                );
                const accountInsufficient =
                  !isEditing &&
                  txForm.gastoMedio === "cuenta" &&
                  !usingPocket &&
                  montoNum > 0 &&
                  selectedBankAcc !== undefined &&
                  selectedBankAcc.saldoActual < montoNum;

                const gastoPocketOptions: SelectOption[] = [
                  {
                    value: "ninguno",
                    label: "Usar saldo libre de la cuenta",
                    description: selectedBankAcc
                      ? `Disponible: $ ${formatWithThousandsDots(selectedBankAcc.saldoActual)}`
                      : "Descontar directo de la cuenta",
                    icon: <Landmark className="h-4 w-4" />,
                  },
                  ...pocketsOfAccount.map((p) => {
                    const cantAfford = montoNum > 0 && p.saldoActual < montoNum;
                    return {
                      value: p.id,
                      label: p.nombre,
                      description: cantAfford
                        ? `Saldo insuficiente ($ ${formatWithThousandsDots(p.saldoActual)})`
                        : `Disponible: $ ${formatWithThousandsDots(p.saldoActual)}`,
                      badge: cantAfford ? "Insuficiente" : "Bolsillo",
                      icon: <PiggyBank className="h-4 w-4" />,
                      disabled: cantAfford,
                    };
                  }),
                ];

                const gastoCategoryOptions =
                  txForm.gastoMedio === "efectivo"
                    ? allCategoryOptions.filter((c) => c.value !== "retiro_efectivo")
                    : allCategoryOptions;

                return (
                <div className="space-y-3.5">
                  {/* Origen según medio elegido */}
                  {txForm.gastoMedio === "cuenta" && (
                    <div className="space-y-2.5">
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-foreground">
                            3. Cuenta bancaria *
                          </label>
                          <SearchableSelect
                            options={bankAccountSelectOptions}
                            value={selectedBankId}
                            onChange={(val) =>
                              setTxForm((prev) => ({
                                ...prev,
                                sourceTarget: `acc:${val}`,
                                bolsilloId: "ninguno",
                              }))
                            }
                            placeholder="Selecciona cuenta bancaria..."
                            searchPlaceholder="Buscar Davivienda, Nequi..."
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-foreground">
                            Bolsillo de esta cuenta
                          </label>
                          {!hasPockets ? (
                            <div className="flex h-10 w-full items-center rounded-xl border border-dashed border-border/80 bg-muted/40 px-3 text-xs text-muted-foreground">
                              Esta cuenta no tiene bolsillos disponibles
                            </div>
                          ) : (
                            <SearchableSelect
                              options={gastoPocketOptions}
                              value={txForm.bolsilloId}
                              onChange={(val) =>
                                setTxForm((prev) => ({ ...prev, bolsilloId: val }))
                              }
                              placeholder="Usar saldo libre de la cuenta"
                              searchPlaceholder="Buscar bolsillo..."
                            />
                          )}
                        </div>
                      </div>

                      {/* Validación inteligente de saldo de cuenta vs bolsillos */}
                      {accountInsufficient && selectedBankAcc && (
                        affordablePockets.length > 0 ? (
                          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                            <p className="leading-relaxed">
                              ⚠️ El saldo libre de <strong>{selectedBankAcc.nombre}</strong> (
                              <strong>$ {formatWithThousandsDots(selectedBankAcc.saldoActual)}</strong>
                              ) es menor que el gasto. Te sugerimos pagarlo desde tu bolsillo{" "}
                              <strong>{affordablePockets[0].nombre}</strong> (
                              <strong>$ {formatWithThousandsDots(affordablePockets[0].saldoActual)}</strong>{" "}
                              disponibles).
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setTxForm((prev) => ({
                                  ...prev,
                                  bolsilloId: affordablePockets[0].id,
                                }))
                              }
                              className="rounded-xl bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-500 cursor-pointer"
                            >
                              Pagar desde bolsillo &ldquo;{affordablePockets[0].nombre}&rdquo;
                            </button>
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
                            ⛔ Ni <strong>{selectedBankAcc.nombre}</strong> (
                            <strong>$ {formatWithThousandsDots(selectedBankAcc.saldoActual)}</strong>
                            ) ni sus bolsillos tienen saldo suficiente para este gasto.{" "}
                            <strong>Selecciona otra cuenta bancaria.</strong>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {txForm.gastoMedio === "tarjeta" && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        3. Tarjeta de crédito *
                      </label>
                      <SearchableSelect
                        options={cardOnlyOptions}
                        value={txForm.sourceTarget}
                        onChange={(val) =>
                          setTxForm((prev) => ({
                            ...prev,
                            sourceTarget: val,
                          }))
                        }
                        placeholder="Selecciona tarjeta de crédito..."
                        searchPlaceholder="Buscar Davivienda, Rappi..."
                      />
                    </div>
                  )}

                  {txForm.gastoMedio === "efectivo" && (
                    <div className="rounded-2xl border border-teal-500/30 bg-teal-500/10 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-teal-800 dark:text-teal-200 flex items-center gap-1.5">
                          <Banknote className="h-4 w-4 text-teal-500" />
                          Efectivo en mano disponible
                        </span>
                        <span className="font-mono text-sm font-bold text-foreground">
                          $ {formatWithThousandsDots(cashAccount?.saldoActual ?? 0)}
                        </span>
                      </div>
                      {montoNum > 0 && cashAccount && montoNum > cashAccount.saldoActual ? (
                        <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          ⚠️ Este gasto supera tu efectivo registrado por $ {formatWithThousandsDots(montoNum - cashAccount.saldoActual)}. Recuerda registrar si recibiste o retiraste más efectivo.
                        </p>
                      ) : (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Se descontará directamente de tu efectivo para que siempre sepas en qué se gastó.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Categoría (13 categorías ordenadas alfabéticamente A → Z) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-foreground">
                        4. Categoría (A–Z) *
                      </label>
                      <button
                        type="button"
                        onClick={() => setCategoryModalOpen(true)}
                        className="text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400 cursor-pointer"
                      >
                        + Personalizar
                      </button>
                    </div>
                    <SearchableSelect
                      options={gastoCategoryOptions}
                      value={txForm.categoria}
                      onChange={(val) =>
                        setTxForm((prev) => ({ ...prev, categoria: val }))
                      }
                      searchPlaceholder="Buscar Ara, D1, Dollarcity, Exito, Gasolina..."
                    />
                    {txForm.categoria === "retiro_efectivo" &&
                      txForm.gastoMedio === "cuenta" && (
                        <p className="rounded-xl border border-teal-500/25 bg-teal-500/10 px-3 py-1.5 text-[11px] font-medium text-teal-700 dark:text-teal-300">
                          💵 Al guardar, se descontará de tu cuenta bancaria y <strong>se sumará automáticamente a tu Efectivo en mano</strong>.
                        </p>
                      )}
                  </div>

                  {/* Panel de Opciones de Tarjeta de Crédito si el medio es tarjeta (oculto si está marcado como suscripción) */}
                  {txForm.gastoMedio === "tarjeta" ? (
                    !txForm.esGastoFijo ? (
                      <div className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3.5 dark:bg-amber-500/10">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4 text-amber-500" />
                            <span className="text-xs font-bold text-foreground">
                              Opciones de Tarjeta de Crédito
                            </span>
                          </div>
                          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                            {Number(txForm.cuotasTarjeta || 1) === 1
                              ? "1 cuota (De contado · Sin intereses)"
                              : `${txForm.cuotasTarjeta} cuotas (Con amortización)`}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-foreground">
                              ¿A cuántas cuotas?
                            </label>
                            <NumberInput
                              value={txForm.cuotasTarjeta}
                              onChange={(val) =>
                                setTxForm((prev) => ({ ...prev, cuotasTarjeta: val }))
                              }
                              maxDigits={3}
                              placeholder="1"
                              suffix="cuotas"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-foreground">
                              Cuotas ya pagas
                            </label>
                            <NumberInput
                              value={txForm.cuotasPagadasTarjeta}
                              onChange={(val) =>
                                setTxForm((prev) => ({
                                  ...prev,
                                  cuotasPagadasTarjeta: val,
                                }))
                              }
                              maxDigits={3}
                              placeholder="0"
                              suffix="pagas"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-foreground">
                              Tasa EA
                            </label>
                            <NumberInput
                              value={txForm.tasaEATarjeta}
                              onChange={(val) =>
                                setTxForm((prev) => ({ ...prev, tasaEATarjeta: val }))
                              }
                              allowDecimals
                              maxDigits={5}
                              placeholder="28.32"
                              suffix="% EA"
                            />
                          </div>
                        </div>

                        {/* Switch: ¿Es propia o para un amigo? */}
                        <div className="flex items-center justify-between rounded-xl border border-border/80 bg-background/80 p-2.5">
                          <div>
                            <span className="text-xs font-bold text-foreground">
                              {txForm.esPropia
                                ? "Compra propia (Mía)"
                                : "Compra para un Amigo (Cobro)"}
                            </span>
                            <p className="text-[11px] text-muted-foreground">
                              {txForm.esPropia
                                ? "Se suma a tus cuotas y gastos personales."
                                : "Crea automáticamente la cuenta por cobrar al amigo."}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setTxForm((prev) => ({
                                ...prev,
                                esPropia: !prev.esPropia,
                              }))
                            }
                            className={cn(
                              "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus:outline-none",
                              txForm.esPropia ? "bg-emerald-500" : "bg-teal-500",
                            )}
                            role="switch"
                            aria-checked={txForm.esPropia}
                          >
                            <span
                              className={cn(
                                "inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform duration-200",
                                txForm.esPropia ? "translate-x-6" : "translate-x-1",
                              )}
                            />
                          </button>
                        </div>

                        {/* Asignación de amigo si no es propia */}
                        {!txForm.esPropia && (
                          <div className="space-y-1 rounded-xl border border-teal-500/30 bg-teal-500/10 p-2.5">
                            <label className="text-xs font-semibold text-foreground">
                              ¿A cuál amigo se le asigna esta compra? *
                            </label>
                            <SearchableSelect
                              options={friendOptions}
                              value={txForm.amigoAsignado}
                              onChange={(val) =>
                                setTxForm((prev) => ({ ...prev, amigoAsignado: val }))
                              }
                              allowCustomValue
                              placeholder="Elige o escribe el nombre del amigo..."
                              searchPlaceholder="Buscar o escribir amigo..."
                            />
                          </div>
                        )}

                        <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-border/60">
                          <label className="flex items-start gap-2 text-xs cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={txForm.yaIncluidoEnDeudaInicial}
                              onChange={(e) =>
                                setTxForm((prev) => ({
                                  ...prev,
                                  yaIncluidoEnDeudaInicial: e.target.checked,
                                }))
                              }
                              className="mt-0.5 h-4 w-4 rounded accent-emerald-600"
                            />
                            <span className="text-muted-foreground leading-tight">
                              <strong className="text-foreground">Ya en extracto / deuda inicial:</strong> no descontar cupo disponible de nuevo.
                            </span>
                          </label>

                          <label className="flex items-start gap-2 text-xs cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={txForm.esAvance}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setTxForm((prev) => ({
                                  ...prev,
                                  esAvance: checked,
                                  cuentaDestinoId: checked
                                    ? prev.cuentaDestinoId ||
                                      selectedCardObj?.cuentaAsociadaId ||
                                      bankAccountsOnly[0]?.id ||
                                      ""
                                    : prev.cuentaDestinoId,
                                }));
                              }}
                              className="mt-0.5 h-4 w-4 rounded accent-amber-600"
                            />
                            <span className="text-muted-foreground leading-tight">
                              <strong className="text-foreground">Avance en efectivo:</strong> suma el dinero a tu cuenta bancaria y aplica comisión si tiene.
                            </span>
                          </label>
                        </div>

                        {txForm.esAvance && !txForm.yaIncluidoEnDeudaInicial && (
                          <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs">
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-foreground">
                                Cuenta bancaria donde se deposita el avance *
                              </label>
                              <SearchableSelect
                                options={bankAccountSelectOptions}
                                value={
                                  txForm.cuentaDestinoId ||
                                  selectedCardObj?.cuentaAsociadaId ||
                                  ""
                                }
                                onChange={(val) =>
                                  setTxForm((prev) => ({
                                    ...prev,
                                    cuentaDestinoId: val,
                                  }))
                                }
                                placeholder="Selecciona la cuenta bancaria..."
                                searchPlaceholder="Buscar Davivienda, Nequi..."
                              />
                            </div>
                            <p className="text-[11px] text-emerald-800 dark:text-emerald-200">
                              💵 Al guardar, se <strong>descuenta del cupo de {selectedCardObj?.nombre ?? "la tarjeta"}</strong>
                              {selectedCardObj?.costoAvance
                                ? ` (+ $ ${formatWithThousandsDots(selectedCardObj.costoAvance)} comisión avance)`
                                : ""}{" "}
                              y se <strong>suma automáticamente al saldo de la cuenta bancaria elegida</strong>.
                            </p>
                          </div>
                        )}
                      </div>
                    ) : null
                  ) : (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                      Pago con plata propia (Cuenta bancaria, Bolsillo o Efectivo): se descuenta directo de tu saldo disponible, <strong>sin cuotas ni intereses</strong>.
                    </div>
                  )}

                  {/* Toggle para convertir en Gasto Fijo / Factura Mensual o Suscripción en Tarjeta */}
                  {!isEditing && (
                    <div
                      className={cn(
                        "rounded-2xl border p-3 transition-colors",
                        txForm.esGastoFijo
                          ? "border-indigo-500/40 bg-indigo-500/5 dark:bg-indigo-500/10"
                          : "border-border/70 bg-muted/20",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <ReceiptText
                              className={cn(
                                "h-4 w-4",
                                txForm.esGastoFijo
                                  ? "text-indigo-500"
                                  : "text-muted-foreground",
                              )}
                            />
                            {txForm.gastoMedio === "tarjeta"
                              ? "¿Es una suscripción recurrente en esta tarjeta?"
                              : "¿Es un gasto fijo o factura mensual?"}
                          </span>
                          <p className="text-[11px] text-muted-foreground">
                            {txForm.gastoMedio === "tarjeta"
                              ? "Netflix, Spotify, iCloud, ChatGPT, Amazon Prime..."
                              : "Arriendo, plan móvil Claro, internet fibra, energía, agua..."}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setTxForm((prev) => {
                              const nextVal = !prev.esGastoFijo;
                              return {
                                ...prev,
                                esGastoFijo: nextVal,
                                ...(nextVal && prev.gastoMedio === "tarjeta"
                                  ? {
                                      cuotasTarjeta: 1,
                                      cuotasPagadasTarjeta: 0,
                                      esPropia: true,
                                    }
                                  : {}),
                              };
                            })
                          }
                          className={cn(
                            "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus:outline-none",
                            txForm.esGastoFijo ? "bg-indigo-600" : "bg-muted-foreground/30",
                          )}
                          role="switch"
                          aria-checked={Boolean(txForm.esGastoFijo)}
                        >
                          <span
                            className={cn(
                              "inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform duration-200",
                              txForm.esGastoFijo ? "translate-x-6" : "translate-x-1",
                            )}
                          />
                        </button>
                      </div>

                      {txForm.esGastoFijo && (
                        <div className="mt-3 pt-3 border-t border-indigo-500/20 space-y-2.5">
                          {txForm.gastoMedio === "tarjeta" ? (
                            /* TARJETA DE CRÉDITO: solo pregunta Mensual o Anual; día de cobro = fecha del gasto */
                            <>
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-foreground">
                                  Periodicidad de la suscripción *
                                </label>
                                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-background p-1 border border-border/60">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setTxForm((prev) => ({
                                        ...prev,
                                        suscripcionPeriodicidad: "mensual",
                                      }))
                                    }
                                    className={cn(
                                      "rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer",
                                      txForm.suscripcionPeriodicidad === "mensual"
                                        ? "bg-indigo-600 text-white shadow-xs"
                                        : "text-muted-foreground",
                                    )}
                                  >
                                    Mensual
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setTxForm((prev) => ({
                                        ...prev,
                                        suscripcionPeriodicidad: "anual",
                                      }))
                                    }
                                    className={cn(
                                      "rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer",
                                      txForm.suscripcionPeriodicidad === "anual"
                                        ? "bg-indigo-600 text-white shadow-xs"
                                        : "text-muted-foreground",
                                    )}
                                  >
                                    Anual
                                  </button>
                                </div>
                              </div>

                              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-900 dark:text-amber-200 space-y-1">
                                <p>
                                  📅 <strong>Día de cobro automático:</strong> día{" "}
                                  <strong>{Number(txForm.fecha.slice(8, 10)) || 1}</strong>{" "}
                                  ({txForm.suscripcionPeriodicidad === "anual" ? "de cada año" : "de cada mes"}, según la fecha en que se realizó el gasto).
                                </p>
                                {selectedCardObj && cardExtractoInfo && (
                                  <p>
                                    💳 <strong>Impacto en {selectedCardObj.nombre}:</strong> se suma a la deuda, se resta del cupo disponible y queda registrada para el{" "}
                                    <strong>extracto de {cardExtractoInfo.label}</strong> (corte día {selectedCardObj.diaCorte}).
                                  </p>
                                )}
                              </div>

                              <label className="flex items-start gap-2 text-xs cursor-pointer select-none pt-1">
                                <input
                                  type="checkbox"
                                  checked={txForm.yaIncluidoEnDeudaInicial}
                                  onChange={(e) =>
                                    setTxForm((prev) => ({
                                      ...prev,
                                      yaIncluidoEnDeudaInicial: e.target.checked,
                                    }))
                                  }
                                  className="mt-0.5 h-4 w-4 rounded accent-emerald-600"
                                />
                                <span className="text-muted-foreground leading-tight">
                                  <strong className="text-foreground">Ya en extracto / deuda inicial:</strong> marcar solo si este cargo ya estaba incluido en tu saldo anterior.
                                </span>
                              </label>
                            </>
                          ) : (
                            /* CUENTA BANCARIA O EFECTIVO: pregunta Periodicidad + Día de vencimiento editable */
                            <>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-[11px] font-semibold text-foreground">
                                    Periodicidad
                                  </label>
                                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-background p-1 border border-border/60">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setTxForm((prev) => ({
                                          ...prev,
                                          suscripcionPeriodicidad: "mensual",
                                        }))
                                      }
                                      className={cn(
                                        "rounded-lg py-1 text-xs font-semibold transition-all cursor-pointer",
                                        txForm.suscripcionPeriodicidad === "mensual"
                                          ? "bg-indigo-600 text-white shadow-xs"
                                          : "text-muted-foreground",
                                      )}
                                    >
                                      Mensual
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setTxForm((prev) => ({
                                          ...prev,
                                          suscripcionPeriodicidad: "anual",
                                        }))
                                      }
                                      className={cn(
                                        "rounded-lg py-1 text-xs font-semibold transition-all cursor-pointer",
                                        txForm.suscripcionPeriodicidad === "anual"
                                          ? "bg-indigo-600 text-white shadow-xs"
                                          : "text-muted-foreground",
                                      )}
                                    >
                                      Anual
                                    </button>
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <label className="text-[11px] font-semibold text-foreground">
                                    Día de vencimiento (1-31) *
                                  </label>
                                  <NumberInput
                                    value={txForm.suscripcionDiaCobro}
                                    onChange={(val) =>
                                      setTxForm((prev) => ({
                                        ...prev,
                                        suscripcionDiaCobro: val,
                                      }))
                                    }
                                    maxDigits={2}
                                    placeholder="Ej. 15"
                                    suffix="del mes"
                                  />
                                </div>
                              </div>

                              <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                                💡 Se guardará en <strong>Facturas y Gastos Fijos</strong> con fecha límite el <strong>día {txForm.suscripcionDiaCobro || Number(txForm.fecha.slice(8, 10)) || 1}</strong> y te avisará en Inicio 7 días antes de vencer.
                              </p>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Nota o descripción detallada
                    </label>
                    <Input
                      value={txForm.nota}
                      onChange={(e) =>
                        setTxForm((prev) => ({ ...prev, nota: e.target.value }))
                      }
                      placeholder={
                        txForm.esGastoFijo
                          ? "Ej. Arriendo apartamento, Plan Claro 50GB..."
                          : "Ej. Mercado de la semana, Almuerzo con amigos..."
                      }
                    />
                  </div>
                </div>
                );
              })()}

              {/* ============================================================= */}
              {/* FLUJO 2: INGRESO DE DINERO (Cuenta bancaria o Efectivo)       */}
              {/* ============================================================= */}
              {activeMovementFlow === "ingreso" && (
                <div className="space-y-3.5">
                  {txForm.ingresoMedio === "cuenta" ? (
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">
                          3. ¿A qué cuenta bancaria entró? *
                        </label>
                        <SearchableSelect
                          options={bankAccountSelectOptions}
                          value={txForm.sourceTarget.replace(/^acc:/, "")}
                          onChange={(val) =>
                            setTxForm((prev) => ({
                              ...prev,
                              sourceTarget: `acc:${val}`,
                              bolsilloId: "ninguno",
                            }))
                          }
                          placeholder="Selecciona cuenta bancaria..."
                          searchPlaceholder="Buscar Davivienda, Nequi..."
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">
                          Guardar en un Bolsillo (Opcional)
                        </label>
                        <SearchableSelect
                          options={pocketSelectOptions}
                          value={txForm.bolsilloId}
                          onChange={(val) =>
                            setTxForm((prev) => ({ ...prev, bolsilloId: val }))
                          }
                          placeholder="Sin bolsillo (Plata libre en cuenta)"
                          searchPlaceholder="Buscar bolsillo..."
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-teal-500/30 bg-teal-500/10 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-teal-800 dark:text-teal-200 flex items-center gap-1.5">
                          <Banknote className="h-4 w-4 text-teal-500" />
                          Efectivo en mano
                        </span>
                        <span className="font-mono text-sm font-bold text-foreground">
                          Actual: $ {formatWithThousandsDots(cashAccount?.saldoActual ?? 0)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {Number(txForm.monto || 0) > 0
                          ? `Después de este ingreso tendrás $ ${formatWithThousandsDots((cashAccount?.saldoActual ?? 0) + Number(txForm.monto || 0))} en efectivo.`
                          : "El dinero recibido en efectivo se sumará a tu saldo de Efectivo en mano."}
                      </p>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Concepto o Categoría del Ingreso *
                    </label>
                    <SearchableSelect
                      options={INCOME_CATEGORY_OPTIONS}
                      value={txForm.categoria}
                      onChange={(val) =>
                        setTxForm((prev) => ({ ...prev, categoria: val }))
                      }
                      searchPlaceholder="Buscar Salario, Honorarios, Negocio, Cobro a amigo..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Nota o descripción del ingreso
                    </label>
                    <Input
                      value={txForm.nota}
                      onChange={(e) =>
                        setTxForm((prev) => ({ ...prev, nota: e.target.value }))
                      }
                      placeholder="Ej. Quincena, Pago recibido en efectivo, Venta..."
                    />
                  </div>

                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                    El monto se sumará de inmediato a tu{" "}
                    <strong>
                      {txForm.ingresoMedio === "efectivo"
                        ? "Efectivo en mano"
                        : "cuenta bancaria seleccionada"}
                    </strong>
                    .
                  </div>
                </div>
              )}

              {/* ============================================================= */}
              {/* FLUJO 3: TRANSFERIR (Entre Cuentas, Cuenta↔Bolsillo, Efectivo→Cuenta) */}
              {/* ============================================================= */}
              {activeMovementFlow === "transferencia" && (() => {
                const selectedBankId = txForm.sourceTarget.replace(/^acc:/, "");
                const pocketsForTransfer = (summary?.pockets ?? []).filter(
                  (p) => p.cuentaId === selectedBankId,
                );
                const transferPocketOptions: SelectOption[] = pocketsForTransfer.map(
                  (p) => ({
                    value: p.id,
                    label: p.nombre,
                    description: `Saldo actual: $ ${formatWithThousandsDots(p.saldoActual)}`,
                    badge: p.tipo === "ahorro" ? "Ahorro" : "Negocio",
                    icon: <PiggyBank className="h-4 w-4" />,
                  }),
                );

                return (
                <div className="space-y-3.5">
                  {txForm.transferenciaModo === "cuentas" && (
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">
                          3. Cuenta bancaria origen *
                        </label>
                        <SearchableSelect
                          options={bankAccountSelectOptions}
                          value={selectedBankId}
                          onChange={(val) =>
                            setTxForm((prev) => ({
                              ...prev,
                              sourceTarget: `acc:${val}`,
                            }))
                          }
                          placeholder="Selecciona origen..."
                          searchPlaceholder="Buscar cuenta origen..."
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">
                          Cuenta bancaria destino *
                        </label>
                        <SearchableSelect
                          options={bankAccountSelectOptions}
                          value={txForm.cuentaDestinoId}
                          onChange={(val) =>
                            setTxForm((prev) => ({
                              ...prev,
                              cuentaDestinoId: val,
                            }))
                          }
                          placeholder="Selecciona destino..."
                          searchPlaceholder="Buscar cuenta destino..."
                        />
                      </div>
                    </div>
                  )}

                  {txForm.transferenciaModo === "cuenta_bolsillo" && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-1 rounded-xl bg-indigo-500/10 p-1 border border-indigo-500/20">
                        <button
                          type="button"
                          onClick={() =>
                            setTxForm((prev) => ({
                              ...prev,
                              bolsilloDireccion: "a_bolsillo",
                            }))
                          }
                          className={cn(
                            "rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer",
                            txForm.bolsilloDireccion === "a_bolsillo"
                              ? "bg-indigo-600 text-white shadow-xs"
                              : "text-indigo-700 dark:text-indigo-300",
                          )}
                        >
                          Meter: Cuenta → Bolsillo
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setTxForm((prev) => ({
                              ...prev,
                              bolsilloDireccion: "desde_bolsillo",
                            }))
                          }
                          className={cn(
                            "rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer",
                            txForm.bolsilloDireccion === "desde_bolsillo"
                              ? "bg-indigo-600 text-white shadow-xs"
                              : "text-indigo-700 dark:text-indigo-300",
                          )}
                        >
                          Sacar: Bolsillo → Cuenta
                        </button>
                      </div>

                      <div className="grid gap-3.5 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-foreground">
                            Cuenta bancaria *
                          </label>
                          <SearchableSelect
                            options={bankAccountSelectOptions}
                            value={selectedBankId}
                            onChange={(val) => {
                              const firstPock =
                                summary?.pockets.find((p) => p.cuentaId === val)
                                  ?.id ?? "ninguno";
                              setTxForm((prev) => ({
                                ...prev,
                                sourceTarget: `acc:${val}`,
                                bolsilloId: firstPock,
                              }));
                            }}
                            placeholder="Selecciona cuenta..."
                            searchPlaceholder="Buscar cuenta..."
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-foreground">
                            Bolsillo *
                          </label>
                          {transferPocketOptions.length === 0 ? (
                            <div className="flex h-10 w-full items-center rounded-xl border border-dashed border-border/80 bg-muted/40 px-3 text-xs text-muted-foreground">
                              Esta cuenta no tiene bolsillos disponibles
                            </div>
                          ) : (
                            <SearchableSelect
                              options={transferPocketOptions}
                              value={txForm.bolsilloId}
                              onChange={(val) =>
                                setTxForm((prev) => ({
                                  ...prev,
                                  bolsilloId: val,
                                }))
                              }
                              placeholder="Selecciona bolsillo..."
                              searchPlaceholder="Buscar bolsillo..."
                            />
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-3 py-2 text-[11px] text-indigo-700 dark:text-indigo-300">
                        {txForm.bolsilloDireccion === "a_bolsillo"
                          ? "Aparta dinero de tu cuenta hacia tu bolsillo. Como es la misma cuenta, NO genera 4x1000."
                          : "Saca dinero de tu bolsillo y lo devuelve al saldo libre de tu cuenta. NO genera 4x1000."}
                      </div>
                    </div>
                  )}

                  {txForm.transferenciaModo === "efectivo_cuenta" && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-teal-500/30 bg-teal-500/10 p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-teal-800 dark:text-teal-200 flex items-center gap-1.5">
                            <Banknote className="h-4 w-4 text-teal-500" />
                            Origen: Efectivo en mano
                          </span>
                          <span className="font-mono text-sm font-bold text-foreground">
                            $ {formatWithThousandsDots(cashAccount?.saldoActual ?? 0)}
                          </span>
                        </div>
                        {Number(txForm.monto || 0) > (cashAccount?.saldoActual ?? 0) && (
                          <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            ⚠️ El monto a depositar supera tu saldo actual en efectivo.
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">
                          Cuenta bancaria destino (donde consignas) *
                        </label>
                        <SearchableSelect
                          options={bankAccountSelectOptions}
                          value={txForm.cuentaDestinoId}
                          onChange={(val) =>
                            setTxForm((prev) => ({
                              ...prev,
                              cuentaDestinoId: val,
                            }))
                          }
                          placeholder="Selecciona cuenta destino..."
                          searchPlaceholder="Buscar Davivienda, Nequi..."
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Nota o motivo (Opcional)
                    </label>
                    <Input
                      value={txForm.nota}
                      onChange={(e) =>
                        setTxForm((prev) => ({ ...prev, nota: e.target.value }))
                      }
                      placeholder={
                        txForm.transferenciaModo === "cuenta_bolsillo"
                          ? "Ej. Ahorro viaje, Fondo de emergencia..."
                          : txForm.transferenciaModo === "efectivo_cuenta"
                            ? "Ej. Consignación en corresponsal a Nequi..."
                            : "Ej. Paso a Nequi para pagos, Traslado entre cuentas..."
                      }
                    />
                  </div>

                  {txForm.transferenciaModo !== "cuenta_bolsillo" && (
                    <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 px-3 py-2 text-[11px] text-sky-700 dark:text-sky-300">
                      Movimiento entre tu propio dinero: resta del origen y suma al destino automáticamente <strong>sin cuotas ni intereses</strong>.
                    </div>
                  )}
                </div>
                );
              })()}

              {formError && (
                <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-border/80 pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    if (isTxFormDirty) {
                      window.dispatchEvent(
                        new KeyboardEvent("keydown", { key: "Escape" }),
                      );
                    } else {
                      setTxModalOpen(false);
                    }
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={(() => {
                    if (saving) return true;
                    const montoNum = Number(txForm.monto || 0);
                    if (!txForm.esGastoFijo && montoNum <= 0) return true;
                    if (txForm.esGastoFijo && montoNum <= 0 && !txForm.nota.trim())
                      return true;
                    if (
                      !isEditing &&
                      activeMovementFlow === "gasto" &&
                      txForm.gastoMedio === "cuenta" &&
                      montoNum > 0
                    ) {
                      const usingPocket = Boolean(
                        txForm.bolsilloId && txForm.bolsilloId !== "ninguno",
                      );
                      if (usingPocket) {
                        const p = summary?.pockets.find(
                          (pk) => pk.id === txForm.bolsilloId,
                        );
                        if (p && p.saldoActual < montoNum) return true;
                      } else {
                        const accId = txForm.sourceTarget.replace(/^acc:/, "");
                        const acc = bankAccountsOnly.find((a) => a.id === accId);
                        if (acc && acc.saldoActual < montoNum) return true;
                      }
                    }
                    if (
                      activeMovementFlow === "transferencia" &&
                      txForm.transferenciaModo === "cuenta_bolsillo" &&
                      (!txForm.bolsilloId || txForm.bolsilloId === "ninguno")
                    ) {
                      return true;
                    }
                    return false;
                  })()}
                  className={cn(
                    activeMovementFlow === "ingreso"
                      ? "bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                      : activeMovementFlow === "transferencia"
                        ? "bg-sky-600 hover:bg-sky-500 text-white font-semibold"
                        : "bg-rose-600 hover:bg-rose-500 text-white font-semibold",
                  )}
                >
                  {saving
                    ? "Guardando..."
                    : isEditing
                      ? "Guardar cambios"
                      : activeMovementFlow === "ingreso"
                        ? txForm.ingresoMedio === "efectivo"
                          ? "Sumar a Efectivo"
                          : "Registrar ingreso"
                        : activeMovementFlow === "transferencia"
                          ? txForm.transferenciaModo === "cuenta_bolsillo"
                            ? txForm.bolsilloDireccion === "a_bolsillo"
                              ? "Meter a bolsillo"
                              : "Sacar de bolsillo"
                            : txForm.transferenciaModo === "efectivo_cuenta"
                              ? "Depositar efectivo"
                              : "Transferir dinero"
                          : txForm.esGastoFijo
                            ? !txForm.monto || Number(txForm.monto) === 0
                              ? "Guardar factura variable"
                              : "Registrar factura y pago"
                            : !txForm.esPropia && txForm.gastoMedio === "tarjeta"
                              ? "Registrar compra y cobro"
                              : txForm.gastoMedio === "efectivo"
                                ? "Registrar gasto en efectivo"
                                : "Registrar gasto"}
                </Button>
              </div>
            </form>
          </Modal>
        );
      })()}

      {/* MODAL 2: Crear o Editar Cuenta de Ahorros, Bolsillo (eligiendo Cuenta) o Tarjeta de Crédito */}
      <Modal
        open={entityModalOpen}
        onClose={() => setEntityModalOpen(false)}
        isDirty={isEntityFormDirty}
        size="lg"
        icon={
          entityTab === "card" ? (
            <CreditCard className="h-5 w-5 text-amber-500" />
          ) : entityTab === "pocket" ? (
            <PiggyBank className="h-5 w-5 text-teal-500" />
          ) : (
            <Landmark className="h-5 w-5 text-emerald-500" />
          )
        }
        title={
          isEditingEntity
            ? entityTab === "card"
              ? "Editar tarjeta de crédito"
              : entityTab === "account"
                ? "Editar cuenta de ahorros"
                : "Editar bolsillo"
            : entityTab === "account"
              ? "Crear Cuenta de Ahorros / Billetera"
              : entityTab === "pocket"
                ? "Crear Bolsillo asociado a una Cuenta"
                : "Crear Tarjeta de Crédito"
        }
        description={
          entityTab === "account"
            ? "Para cuentas de ahorros o billeteras solo necesitas el nombre y el saldo inicial (sin cupos ni días de corte)."
            : entityTab === "pocket"
              ? "Elige a qué cuenta de ahorros pertenece este bolsillo para separar dinero sin mezclarlo con tu saldo diario."
              : "Solo para tarjetas de crédito: registra cupo aprobado, día de corte, día de pago y últimos 4 dígitos."
        }
      >
        {!isEditingEntity && (
          <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-muted p-1">
            {(
              [
                { id: "account", label: "Cuenta de Ahorros" },
                { id: "pocket", label: "Bolsillo" },
                { id: "card", label: "Tarjeta Crédito" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setFormError(null);
                  setEntityTab(t.id);
                }}
                className={cn(
                  "rounded-xl py-2 text-xs font-semibold transition-all cursor-pointer",
                  entityTab === t.id
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSaveEntity} className="space-y-4">
          {entityTab === "account" && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Nombre de la cuenta de ahorros o billetera
                </label>
                <Input
                  value={accountForm.nombre}
                  onChange={(e) =>
                    setAccountForm((prev) => ({
                      ...prev,
                      nombre: e.target.value,
                    }))
                  }
                  placeholder="Ej. Bancolombia Ahorros, Nequi, Davivienda..."
                  required
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Tipo de cuenta
                  </label>
                  <SearchableSelect
                    options={ACCOUNT_TYPE_OPTIONS}
                    value={accountForm.tipo}
                    onChange={(val) =>
                      setAccountForm((prev) => ({
                        ...prev,
                        tipo: val as "banco" | "billetera" | "efectivo",
                      }))
                    }
                    searchPlaceholder="Buscar tipo..."
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Saldo inicial en la cuenta
                  </label>
                  <CurrencyInput
                    value={accountForm.saldoInicial}
                    onChange={(val) =>
                      setAccountForm((prev) => ({
                        ...prev,
                        saldoInicial: val,
                      }))
                    }
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Fecha de saldo inicial
                </label>
                <DatePicker
                  value={accountForm.fechaInicial}
                  onChange={(val) =>
                    setAccountForm((prev) => ({ ...prev, fechaInicial: val }))
                  }
                />
              </div>

              {/* Opción de Cuenta de Bajo Monto (Tope 4x1000 - 65 UVT mensuales) */}
              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3.5 space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={accountForm.esBajoMonto}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setAccountForm((prev) => ({
                        ...prev,
                        esBajoMonto: checked,
                        tope4x1000Mensual:
                          checked && !prev.tope4x1000Mensual
                            ? TOPE_BAJO_MONTO_4X1000_DEFAULT
                            : prev.tope4x1000Mensual,
                      }));
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-amber-400 text-amber-600 focus:ring-amber-500 cursor-pointer"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-foreground">
                      Es cuenta de Bajo Monto (aplica tope 4x1000)
                    </span>
                    <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
                      Para cuentas como <strong>Nequi, Daviplata o Dale!</strong>. Están exentas del 4x1000 hasta <strong>65 UVT mensuales ($ {formatWithThousandsDots(TOPE_BAJO_MONTO_4X1000_DEFAULT)} en 2026)</strong>. El contador de salidas se reinicia automáticamente el día 1 de cada mes.
                    </p>
                  </div>
                </label>

                {accountForm.esBajoMonto && (
                  <div className="space-y-1.5 pt-2 border-t border-amber-500/20">
                    <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Tope mensual libre de 4x1000</span>
                      <span className="text-[10px] text-muted-foreground font-normal">
                        65 UVT = $ {formatWithThousandsDots(TOPE_BAJO_MONTO_4X1000_DEFAULT)}
                      </span>
                    </label>
                    <CurrencyInput
                      value={accountForm.tope4x1000Mensual}
                      onChange={(val) =>
                        setAccountForm((prev) => ({
                          ...prev,
                          tope4x1000Mensual: val,
                        }))
                      }
                      placeholder="3.404.310"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {entityTab === "card" && (
            <>
              <div className="grid gap-3.5 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-foreground">
                    Nombre de tu tarjeta de crédito
                  </label>
                  <Input
                    value={cardForm.nombre}
                    onChange={(e) =>
                      setCardForm((prev) => ({
                        ...prev,
                        nombre: e.target.value,
                      }))
                    }
                    placeholder="Ej. Nu Mastercard, Visa Signature..."
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Últimos 4 dígitos (opc.)
                  </label>
                  <NumberInput
                    value={cardForm.ultimos4Digitos}
                    onChange={(val) =>
                      setCardForm((prev) => ({
                        ...prev,
                        ultimos4Digitos: val,
                      }))
                    }
                    maxDigits={4}
                    placeholder="4821"
                  />
                </div>
              </div>

              {/* LOS 4 VALORES EXACTOS DEL EXTRACTO BANCARIO (SE CALCULAN AUTOMÁTICAMENTE ENTRE SÍ) */}
              <div className="grid gap-3.5 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    1. Cupo Total de la tarjeta *
                  </label>
                  <CurrencyInput
                    value={cardForm.cupo}
                    onChange={(val) =>
                      setCardForm((prev) => {
                        const cupoNum = Number(val || 0);
                        if (prev.deudaInicial !== "") {
                          return {
                            ...prev,
                            cupo: val,
                            cupoDisponibleInput: Math.max(
                              0,
                              cupoNum - Number(prev.deudaInicial),
                            ),
                          };
                        }
                        if (prev.cupoDisponibleInput !== "") {
                          return {
                            ...prev,
                            cupo: val,
                            deudaInicial: Math.max(
                              0,
                              cupoNum - Number(prev.cupoDisponibleInput),
                            ),
                          };
                        }
                        return { ...prev, cupo: val };
                      })
                    }
                    placeholder="23.200.000"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    2. Cupo Disponible actual
                  </label>
                  <CurrencyInput
                    value={cardForm.cupoDisponibleInput}
                    onChange={(val) =>
                      setCardForm((prev) => {
                        const cupoNum = Number(prev.cupo || 0);
                        const dispNum = Number(val || 0);
                        return {
                          ...prev,
                          cupoDisponibleInput: val,
                          deudaInicial:
                            val === ""
                              ? prev.deudaInicial
                              : cupoNum > 0
                                ? Math.max(0, cupoNum - dispNum)
                                : prev.deudaInicial,
                        };
                      })
                    }
                    placeholder="19.984"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    3. Pago Total / Deuda Total hoy
                  </label>
                  <CurrencyInput
                    value={cardForm.deudaInicial}
                    onChange={(val) =>
                      setCardForm((prev) => {
                        const cupoNum = Number(prev.cupo || 0);
                        const deudaNum = Number(val || 0);
                        return {
                          ...prev,
                          deudaInicial: val,
                          cupoDisponibleInput:
                            val === ""
                              ? prev.cupoDisponibleInput
                              : cupoNum > 0
                                ? Math.max(0, cupoNum - deudaNum)
                                : prev.cupoDisponibleInput,
                        };
                      })
                    }
                    placeholder="23.180.016"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    4. Pago Mínimo de este mes
                  </label>
                  <CurrencyInput
                    value={cardForm.pagoMinimoMes}
                    onChange={(val) =>
                      setCardForm((prev) => ({ ...prev, pagoMinimoMes: val }))
                    }
                    placeholder="4.787.404"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Día de corte (1 - 31)
                  </label>
                  <NumberInput
                    value={cardForm.diaCorte}
                    onChange={(val) =>
                      setCardForm((prev) => ({
                        ...prev,
                        diaCorte: val !== "" && val > 31 ? 31 : val,
                      }))
                    }
                    maxDigits={2}
                    placeholder="15"
                    suffix="del mes"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Día límite de pago (1 - 31)
                  </label>
                  <NumberInput
                    value={cardForm.diaPago}
                    onChange={(val) =>
                      setCardForm((prev) => ({
                        ...prev,
                        diaPago: val !== "" && val > 31 ? 31 : val,
                      }))
                    }
                    maxDigits={2}
                    placeholder="5"
                    suffix="del mes"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Cuenta bancaria asociada (para avances){!cardForm.id ? " *" : ""}
                </label>
                <SearchableSelect
                  options={bankAccountSelectOptions}
                  value={cardForm.cuentaAsociadaId}
                  onChange={(val) =>
                    setCardForm((prev) => ({ ...prev, cuentaAsociadaId: val }))
                  }
                  placeholder="Selecciona la cuenta bancaria vinculada..."
                  searchPlaceholder="Buscar Davivienda, Nequi..."
                />
                <p className="text-[11px] text-muted-foreground">
                  Cuando hagas un avance con esta tarjeta, el dinero se sumará automáticamente a esta cuenta bancaria.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Cobro o comisión por avance (opcional)
                </label>
                <CurrencyInput
                  value={cardForm.costoAvance}
                  onChange={(val) =>
                    setCardForm((prev) => ({ ...prev, costoAvance: val }))
                  }
                  placeholder="Ej: 16.500 (comisión que cobra el banco por hacer avance)"
                />
                <p className="text-[11px] text-muted-foreground">
                  Se sumará automáticamente a la primera cuota cuando registres un avance con esta tarjeta.
                </p>
              </div>
            </>
          )}

          {entityTab === "pocket" && (
            <>
              {!accountsCount ? (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-center">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                    Para crear un bolsillo primero necesitas tener al menos una
                    cuenta bancaria registrada.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setEntityTab("account")}
                    className="mt-3"
                  >
                    Ir a crear cuenta bancaria
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Cuenta bancaria a la que pertenece este bolsillo *
                    </label>
                    <SearchableSelect
                      options={accountSelectOptions}
                      value={pocketForm.cuentaId}
                      onChange={(val) =>
                        setPocketForm((prev) => ({ ...prev, cuentaId: val }))
                      }
                      placeholder="Selecciona la cuenta bancaria..."
                      searchPlaceholder="Buscar cuenta bancaria..."
                    />
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Nombre del bolsillo
                      </label>
                      <Input
                        value={pocketForm.nombre}
                        onChange={(e) =>
                          setPocketForm((prev) => ({
                            ...prev,
                            nombre: e.target.value,
                          }))
                        }
                        placeholder="Ej. Ahorro Viaje, Impuestos..."
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Propósito del bolsillo
                      </label>
                      <SearchableSelect
                        options={POCKET_TYPE_OPTIONS}
                        value={pocketForm.tipo}
                        onChange={(val) =>
                          setPocketForm((prev) => ({
                            ...prev,
                            tipo: val as "ahorro" | "negocio",
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Saldo inicial en el bolsillo
                      </label>
                      <CurrencyInput
                        value={pocketForm.saldoInicial}
                        onChange={(val) =>
                          setPocketForm((prev) => ({
                            ...prev,
                            saldoInicial: val,
                          }))
                        }
                        placeholder="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Meta opcional
                      </label>
                      <CurrencyInput
                        value={pocketForm.meta}
                        onChange={(val) =>
                          setPocketForm((prev) => ({ ...prev, meta: val }))
                        }
                        placeholder="10.000.000"
                      />
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {formError && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (isEntityFormDirty) {
                  window.dispatchEvent(
                    new KeyboardEvent("keydown", { key: "Escape" }),
                  );
                } else {
                  setEntityModalOpen(false);
                }
              }}
            >
              Cancelar
            </Button>
            {(entityTab !== "pocket" || accountsCount > 0) && (
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Guardando..."
                  : isEditingEntity
                    ? "Guardar cambios"
                    : entityTab === "card"
                      ? "Agregar tarjeta"
                      : entityTab === "account"
                        ? "Agregar cuenta"
                        : "Crear bolsillo"}
              </Button>
            )}
          </div>
        </form>
      </Modal>

      {/* MODAL 3: Pagar Tarjeta de Crédito desde una Cuenta de Ahorros */}
      <Modal
        open={payCardModalOpen}
        onClose={() => setPayCardModalOpen(false)}
        isDirty={Boolean(payCardForm.monto)}
        size="md"
        icon={<CreditCard className="h-5 w-5 text-amber-500" />}
        title={`Abonar / Pagar tarjeta: ${payCardForm.tarjetaNombre}`}
        description="El abono saldrá de tu cuenta seleccionada, liberará cupo y se descontará automáticamente de tu pago mínimo pendiente."
      >
        <form onSubmit={handlePayCardSubmit} className="space-y-4">
          {summary && summary.cards.length > 1 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                ¿A qué tarjeta de crédito vas a abonar? *
              </label>
              <SearchableSelect
                options={summary.cards.map((c) => ({
                  value: c.id,
                  label: c.nombre,
                  description: `Deuda: $ ${formatWithThousandsDots(c.gastoAcumulado)} · Mínimo: $ ${formatWithThousandsDots(c.pagoMinimoMes ?? 0)}`,
                  badge: "Tarjeta Crédito",
                  icon: <CreditCard className="h-4 w-4 text-amber-500" />,
                }))}
                value={payCardForm.tarjetaId}
                onChange={(val) => {
                  const chosen = summary.cards.find((c) => c.id === val);
                  if (!chosen) return;
                  const defaultAmt =
                    chosen.pagoMinimoMes && chosen.pagoMinimoMes > 0
                      ? chosen.pagoMinimoMes
                      : chosen.gastoAcumulado > 0
                        ? chosen.gastoAcumulado
                        : "";
                  setPayCardForm((prev) => ({
                    ...prev,
                    tarjetaId: chosen.id,
                    tarjetaNombre: chosen.nombre,
                    deudaActual: chosen.gastoAcumulado,
                    pagoMinimo: chosen.pagoMinimoMes ?? 0,
                    monto: defaultAmt,
                    nota: `Abono / pago cuota ${chosen.nombre}`,
                  }));
                }}
                placeholder="Selecciona la tarjeta de crédito..."
                searchPlaceholder="Buscar tarjeta..."
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl border border-border bg-muted/40 p-3 text-xs">
            <div>
              <span className="text-muted-foreground">Deuda total actual:</span>
              <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                $ {formatWithThousandsDots(payCardForm.deudaActual)}
              </p>
              {payCardForm.deudaActual > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setPayCardForm((prev) => ({
                      ...prev,
                      monto: prev.deudaActual,
                    }))
                  }
                  className="mt-1 text-[11px] font-semibold text-emerald-600 hover:underline cursor-pointer"
                >
                  Usar deuda total
                </button>
              )}
            </div>

            <div>
              <span className="text-muted-foreground">
                Pago mínimo del mes:
              </span>
              <p className="mt-0.5 font-mono text-sm font-bold text-amber-600 dark:text-amber-400">
                $ {formatWithThousandsDots(payCardForm.pagoMinimo)}
              </p>
              {payCardForm.pagoMinimo > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setPayCardForm((prev) => ({
                      ...prev,
                      monto: prev.pagoMinimo,
                    }))
                  }
                  className="mt-1 text-[11px] font-semibold text-amber-600 hover:underline cursor-pointer"
                >
                  Usar pago mínimo
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Cuenta de ahorros desde donde vas a pagar *
            </label>
            <SearchableSelect
              options={accountSelectOptions}
              value={payCardForm.cuentaId}
              onChange={(val) =>
                setPayCardForm((prev) => ({ ...prev, cuentaId: val }))
              }
              placeholder="Selecciona tu cuenta de ahorros..."
              searchPlaceholder="Buscar cuenta..."
            />
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Valor a pagar a la tarjeta
              </label>
              <CurrencyInput
                value={payCardForm.monto}
                onChange={(val) =>
                  setPayCardForm((prev) => ({ ...prev, monto: val }))
                }
                placeholder="250.000"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Fecha del pago
              </label>
              <DatePicker
                value={payCardForm.fecha}
                onChange={(val) =>
                  setPayCardForm((prev) => ({ ...prev, fecha: val }))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Nota (opcional)
            </label>
            <Input
              value={payCardForm.nota}
              onChange={(e) =>
                setPayCardForm((prev) => ({ ...prev, nota: e.target.value }))
              }
              placeholder="Ej. Pago mínimo mes de noviembre..."
            />
          </div>

          {/* Opción de saldar cuotas de amigos correspondientes a esta tarjeta */}
          {friendsOnPayingCard.length > 0 && (
            <div className="rounded-2xl border border-teal-500/30 bg-teal-500/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HandCoins className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  <span className="text-xs font-bold text-foreground">
                    Cuotas de amigos en esta tarjeta ({friendsOnPayingCard.length})
                  </span>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payCardForm.marcarAmigosPagados}
                    onChange={(e) =>
                      setPayCardForm((prev) => ({
                        ...prev,
                        marcarAmigosPagados: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded-sm border-border text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-foreground">
                    Marcar como pagadas
                  </span>
                </label>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Al pagar la tarjeta, las cuotas de este mes de estos amigos se marcarán como cubiertas y desaparecerán de las obligaciones pendientes del inicio:
              </p>
              <div className="space-y-1.5 pt-1">
                {friendsOnPayingCard.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-xl bg-card/80 px-3 py-1.5 text-xs border border-border/60"
                  >
                    <span className="font-semibold text-foreground">
                      {f.amigo}{" "}
                      <span className="font-normal text-muted-foreground">
                        ({f.concepto})
                      </span>
                    </span>
                    <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                      $ {formatWithThousandsDots(f.cuotaSugeridaAmigo)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {formError && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setPayCardModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                !payCardForm.cuentaId ||
                !payCardForm.monto ||
                payCardForm.monto <= 0 ||
                saving
              }
            >
              {saving ? "Procesando pago..." : "Confirmar pago a tarjeta"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Ajustar Tarjeta con Extracto Bancario */}
      <Modal
        open={adjustStatementModalOpen}
        onClose={() => setAdjustStatementModalOpen(false)}
        size="md"
        icon={<ReceiptText className="h-5 w-5 text-amber-500" />}
        title={`Ajustar con Extracto: ${adjustStatementForm.tarjetaNombre}`}
        description="Sincroniza la deuda y cupo disponible directamente con el valor exacto de tu extracto bancario o app."
      >
        <form onSubmit={handleAdjustStatementSubmit} className="space-y-4">
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-center gap-2 font-bold mb-1">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Sincronización Automática 1 a 1
            </div>
            <p className="text-[11px] leading-relaxed">
              Ingresa el saldo total que te cobra el extracto o app de tu banco. El sistema ajustará la deuda actual y el cupo disponible exacto al centavo y conciliará las compras anteriores para que no se te sumen dos veces.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl border border-border bg-muted/40 p-3 text-xs">
            <div>
              <span className="text-muted-foreground">Deuda registrada en la app:</span>
              <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                $ {formatWithThousandsDots(adjustStatementForm.deudaActual)}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Fecha de corte / extracto:</span>
              <DatePicker
                value={adjustStatementForm.fechaCorte}
                onChange={(val) =>
                  setAdjustStatementForm((prev) => ({ ...prev, fechaCorte: val }))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Total facturado según extracto del banco *
            </label>
            <CurrencyInput
              value={adjustStatementForm.deudaExtracto}
              onChange={(val) =>
                setAdjustStatementForm((prev) => ({
                  ...prev,
                  deudaExtracto: val,
                }))
              }
              placeholder="Ej. 453.977"
              required
            />
            <span className="text-[10px] text-muted-foreground">
              El valor total a pagar que te indica el extracto
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Pago mínimo del mes (Opcional)
            </label>
            <CurrencyInput
              value={adjustStatementForm.pagoMinimoMes}
              onChange={(val) =>
                setAdjustStatementForm((prev) => ({
                  ...prev,
                  pagoMinimoMes: val,
                }))
              }
              placeholder="Ej. 120.000"
            />
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setAdjustStatementModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={adjustStatementForm.deudaExtracto === "" || saving}
              className="bg-amber-600 hover:bg-amber-500 text-white font-semibold"
            >
              {saving ? "Sincronizando..." : "Sincronizar extracto"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: Personalizar Categorías y Comercios */}
      <Modal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        isDirty={Boolean(newCategoryForm.nombre.trim())}
        size="lg"
        icon={<Sparkles className="h-5 w-5 text-emerald-500" />}
        title="Personalizar Categorías y Comercios"
        description="Ya tienes listos D1, Ara, Dollarcity, Simona, Gasolina, Éxito, Super Bosque Robledal y Restaurante. Aquí puedes agregar todos los comercios o categorías adicionales que quieras."
      >
        <div className="space-y-5">
          <form onSubmit={handleCreateCustomCategory} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Nombre de la categoría o comercio *
                </label>
                <Input
                  value={newCategoryForm.nombre}
                  onChange={(e) =>
                    setNewCategoryForm((prev) => ({
                      ...prev,
                      nombre: e.target.value,
                    }))
                  }
                  placeholder="Ej. Farmatodo, Peluquería, Peajes..."
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  ¿En qué grupo va?
                </label>
                <SearchableSelect
                  options={CATEGORY_GROUP_OPTIONS}
                  value={newCategoryForm.grupo}
                  onChange={(val) =>
                    setNewCategoryForm((prev) => ({ ...prev, grupo: val }))
                  }
                  searchPlaceholder="Buscar grupo..."
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Descripción corta (opcional)
              </label>
              <Input
                value={newCategoryForm.descripcion}
                onChange={(e) =>
                  setNewCategoryForm((prev) => ({
                    ...prev,
                    descripcion: e.target.value,
                  }))
                }
                placeholder="Ej. Medicamentos y cuidado personal"
              />
            </div>

            {formError && (
              <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="submit"
                disabled={!newCategoryForm.nombre.trim() || saving}
                className="w-full sm:w-auto rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
              >
                <Plus className="h-4 w-4" />
                {saving ? "Guardando..." : "Guardar categoría"}
              </Button>
            </div>
          </form>

          {/* Listado de categorías personalizadas creadas por ti */}
          <div className="space-y-2.5 border-t border-border/80 pt-4">
            <p className="text-xs font-bold text-foreground">
              Tus categorías personalizadas guardadas ({customCategories.length})
            </p>
            {customCategories.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Aún no has creado categorías adicionales. Escribe un nombre arriba y presiona <strong>Guardar categoría</strong>.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {customCategories.map((c) => (
                  <div
                    key={c.id}
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <span>{c.nombre}</span>
                    <span className="rounded-md bg-card/80 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {c.grupo}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCustomCategory(c.id)}
                      className="text-rose-500 hover:text-rose-600 cursor-pointer"
                      title="Eliminar categoría"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-3 rounded-2xl border border-border bg-muted/40 p-3.5 text-xs">
              <p className="font-bold text-foreground">
                Guía rápida: ¿Cómo funcionan las categorías?
              </p>
              <ul className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                <li>
                  • Al presionar <strong>Guardar categoría</strong>, se guarda al instante y queda seleccionada automáticamente en tu gasto.
                </li>
                <li>
                  • Todas tus categorías personalizadas aparecen ordenadas alfabéticamente (A–Z) junto a tus 13 categorías base.
                </li>
                <li>
                  • <strong>Retiro en efectivo:</strong> está dentro de <strong>Gasto (-)</strong> y suma automáticamente a tu <strong>Efectivo en mano</strong>.
                </li>
              </ul>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setFormError(null);
                setCategoryModalOpen(false);
              }}
              className="w-full sm:w-auto rounded-xl"
            >
              Listo, volver
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL 5: Registrar Abono de Amigo desde el Inicio */}
      <Modal
        open={friendAbonoModalOpen}
        onClose={() => setFriendAbonoModalOpen(false)}
        isDirty={Boolean(friendAbonoForm.monto)}
        size="md"
        icon={<HandCoins className="h-5 w-5 text-teal-500" />}
        title={`Abono de ${friendAbonoForm.amigo}`}
        description={`Concepto: ${friendAbonoForm.concepto} · Saldo pendiente: $ ${formatWithThousandsDots(friendAbonoForm.saldoPendiente)}`}
      >
        <form onSubmit={handleFriendAbonoSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Cuenta bancaria donde entró el dinero *
            </label>
            <SearchableSelect
              options={accountSelectOptions}
              value={friendAbonoForm.cuentaId}
              onChange={(val) =>
                setFriendAbonoForm((prev) => ({ ...prev, cuentaId: val }))
              }
              placeholder="Selecciona la cuenta bancaria..."
              searchPlaceholder="Buscar cuenta..."
            />
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Valor del abono *
              </label>
              <CurrencyInput
                value={friendAbonoForm.monto}
                onChange={(val) =>
                  setFriendAbonoForm((prev) => ({ ...prev, monto: val }))
                }
                placeholder="0"
                required
              />
              {friendAbonoForm.cuotaMes > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setFriendAbonoForm((prev) => ({
                      ...prev,
                      monto: prev.cuotaMes,
                    }))
                  }
                  className="text-[11px] font-semibold text-teal-600 hover:underline cursor-pointer"
                >
                  Usar cuota del mes ($ {formatWithThousandsDots(friendAbonoForm.cuotaMes)})
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Fecha del abono
              </label>
              <DatePicker
                value={friendAbonoForm.fecha}
                onChange={(val) =>
                  setFriendAbonoForm((prev) => ({ ...prev, fecha: val }))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Nota (opcional)
            </label>
            <Input
              value={friendAbonoForm.nota}
              onChange={(e) =>
                setFriendAbonoForm((prev) => ({ ...prev, nota: e.target.value }))
              }
              placeholder="Ej. Transferencia Nequi cuota mes..."
            />
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setFriendAbonoModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                !friendAbonoForm.cuentaId ||
                !friendAbonoForm.monto ||
                friendAbonoForm.monto <= 0 ||
                saving
              }
            >
              {saving ? "Registrando..." : "Confirmar abono"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 6: Pagar Factura desde el Inicio */}
      <Modal
        open={billPayModalOpen}
        onClose={() => setBillPayModalOpen(false)}
        size="md"
        icon={
          billPayForm.tarjetaId ? (
            <CreditCard className="h-5 w-5 text-sky-500" />
          ) : (
            <ReceiptText className="h-5 w-5 text-emerald-500" />
          )
        }
        title={
          billPayForm.tarjetaId
            ? `Revisar y cobrar suscripción: ${billPayForm.nombre}`
            : `Pagar factura: ${billPayForm.nombre}`
        }
        description={
          billPayForm.tarjetaId
            ? `Medio de pago: ${billPayForm.medioPagoNombre} · Revisa el monto antes de aplicar`
            : billPayForm.valor && Number(billPayForm.valor) > 0
              ? `Monto a pagar: $ ${formatWithThousandsDots(Number(billPayForm.valor))} · Medio: ${billPayForm.medioPagoNombre}`
              : `Factura con valor variable de servicios públicos · Medio: ${billPayForm.medioPagoNombre}`
        }
      >
        <form onSubmit={handleBillPaySubmit} className="space-y-4">
          {billPayForm.tarjetaId ? (
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-xs text-sky-900 dark:text-sky-200">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="font-bold">
                  Suscripción asociada a: {billPayForm.medioPagoNombre}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                🔔 Revisa el valor a continuación por si la tarifa cambió este mes (ej. subida de precio del plan o fluctuación del dólar). Al confirmar, se registrará el gasto en esta tarjeta de crédito y entrará en tu extracto.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Cuenta bancaria desde donde pagas
              </label>
              <SearchableSelect
                options={accountSelectOptions}
                value={billPayForm.cuentaId}
                onChange={(val) =>
                  setBillPayForm((prev) => ({ ...prev, cuentaId: val }))
                }
                placeholder="Selecciona la cuenta bancaria..."
                searchPlaceholder="Buscar cuenta..."
              />
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Valor a cobrar * <span className="text-rose-500 font-bold">(Obligatorio)</span></span>
                <span className="text-[10px] text-muted-foreground font-normal">COP ($)</span>
              </label>
              <CurrencyInput
                value={billPayForm.valor}
                onChange={(val) =>
                  setBillPayForm((prev) => ({ ...prev, valor: val }))
                }
                placeholder="Ej. 185.000"
                required
              />
              {billPayForm.esVariable && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                  💡 Factura de consumo variable: ingresa el valor exacto del recibo que llegó este mes.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Fecha del pago
              </label>
              <DatePicker
                value={billPayForm.fecha}
                onChange={(val) =>
                  setBillPayForm((prev) => ({ ...prev, fecha: val }))
                }
              />
            </div>
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setBillPayModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || !billPayForm.valor || Number(billPayForm.valor) <= 0}
              className={
                billPayForm.tarjetaId
                  ? "bg-sky-600 hover:bg-sky-500 text-white font-semibold"
                  : "bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
              }
            >
              {saving
                ? "Registrando..."
                : billPayForm.tarjetaId
                  ? "Confirmar cobro en tarjeta"
                  : "Marcar como pagada"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 7: Confirmación estilizada de eliminación */}
      <ConfirmDeleteModal
        open={Boolean(deleteDialog?.open)}
        onClose={() => setDeleteDialog(null)}
        title={deleteDialog?.title ?? "Eliminar elemento"}
        description={
          deleteDialog?.description ?? "¿Seguro que deseas eliminar este elemento?"
        }
        highlightLabel={deleteDialog?.highlightLabel}
        highlightValue={deleteDialog?.highlightValue}
        confirmLabel={deleteDialog?.confirmLabel}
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
    </div>
  );
}
