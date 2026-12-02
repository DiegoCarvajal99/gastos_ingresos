"use client";

import * as React from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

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

const WEEKDAYS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

export interface DatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

function parseISODateParts(iso: string): { year: number; month: number; day: number } {
  const parts = iso.split("-").map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN) && parts[0] > 1900) {
    return { year: parts[0], month: parts[1] - 1, day: parts[2] };
  }
  return { year: 2026, month: 10, day: 24 };
}

function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatReadableDate(iso: string): string {
  if (!iso) return "";
  const { year, month, day } = parseISODateParts(iso);
  const monthName = MONTH_NAMES[month] ?? "";
  return `${day} de ${monthName}, ${year}`;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Seleccionar fecha...",
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const parsed = React.useMemo(() => parseISODateParts(value), [value]);
  const [viewYear, setViewYear] = React.useState<number>(parsed.year);
  const [viewMonth, setViewMonth] = React.useState<number>(parsed.month);
  const [todayISO, setTodayISO] = React.useState<string>("");
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setTodayISO(toISODate(new Date()));
  }, []);

  React.useEffect(() => {
    if (value) {
      const p = parseISODateParts(value);
      setViewYear(p.year);
      setViewMonth(p.month);
    }
  }, [value]);

  React.useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const calendarDays = React.useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: { dayNumber: number; iso: string; currentMonth: boolean }[] = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, daysInPrevMonth - i);
      cells.push({
        dayNumber: d.getDate(),
        iso: toISODate(d),
        currentMonth: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({
        dayNumber: d.getDate(),
        iso: toISODate(d),
        currentMonth: true,
      });
    }

    const remaining = (7 - (cells.length % 7)) % 7;
    for (let day = 1; day <= remaining; day++) {
      const d = new Date(viewYear, viewMonth + 1, day);
      cells.push({
        dayNumber: d.getDate(),
        iso: toISODate(d),
        currentMonth: false,
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  function selectQuickDate(offsetDays: number) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    onChange(toISODate(d));
    setOpen(false);
  }

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/20 px-3 py-2 text-left text-sm shadow-2xs transition-all duration-150 cursor-pointer hover:border-border hover:bg-muted/35 focus-visible:border-emerald-500 focus-visible:bg-background focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15",
          open && "border-emerald-500 bg-background ring-3 ring-emerald-500/15",
        )}
      >
        <span
          className={cn(
            "truncate font-medium",
            value ? "text-foreground" : "text-muted-foreground font-normal",
          )}
        >
          {value ? formatReadableDate(value) : placeholder}
        </span>
        <CalendarIcon className="h-4 w-4 shrink-0 text-emerald-500" />
      </button>

      <div
        className={cn(
          "absolute right-0 sm:left-0 sm:right-auto z-50 mt-1.5 w-[min(18.5rem,calc(100vw-2.5rem))] origin-top rounded-2xl border border-border bg-card p-3 sm:p-3.5 shadow-xl shadow-slate-900/10 dark:shadow-black/40 transition-all duration-180",
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-1.5 scale-95 opacity-0",
        )}
      >
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={prevMonth}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="text-sm font-semibold text-foreground">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </div>

          <button
            type="button"
            onClick={nextMonth}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-1 grid grid-cols-7 text-center">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((cell) => {
            const isSelected = cell.iso === value;
            const isToday = Boolean(todayISO) && cell.iso === todayISO;
            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => {
                  onChange(cell.iso);
                  setOpen(false);
                }}
                className={cn(
                  "flex h-9 w-full items-center justify-center rounded-xl text-xs font-medium transition-all cursor-pointer",
                  !cell.currentMonth && "text-muted-foreground/40",
                  cell.currentMonth &&
                    !isSelected &&
                    "text-foreground hover:bg-muted",
                  isToday &&
                    !isSelected &&
                    "border border-emerald-500/50 font-semibold text-emerald-600 dark:text-emerald-400",
                  isSelected &&
                    "bg-emerald-600 font-semibold text-white shadow-sm shadow-emerald-600/30",
                )}
              >
                {cell.dayNumber}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/80 pt-2.5">
          <button
            type="button"
            onClick={() => selectQuickDate(0)}
            className="flex-1 rounded-lg bg-muted/70 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => selectQuickDate(-1)}
            className="flex-1 rounded-lg bg-muted/70 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
          >
            Ayer
          </button>
        </div>
      </div>
    </div>
  );
}
