"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CurrencyInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "onChange"
  > {
  value: number | "";
  onChange: (value: number | "") => void;
  currencySymbol?: string;
}

export function formatWithThousandsDots(num: number | "" | string): string {
  if (num === "" || num === null || num === undefined) return "";
  const digits = String(num).replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function CurrencyInput({
  value,
  onChange,
  currencySymbol = "$",
  className,
  placeholder = "0",
  ...props
}: CurrencyInputProps) {
  const displayValue = React.useMemo(() => formatWithThousandsDots(value), [value]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const rawDigits = e.target.value.replace(/\D/g, "").slice(0, 15);
    if (!rawDigits) {
      onChange("");
      return;
    }
    const numeric = parseInt(rawDigits, 10);
    onChange(Number.isNaN(numeric) ? "" : numeric);
  }

  function handleClear() {
    onChange("");
  }

  return (
    <div className="relative flex items-center">
      <div className="pointer-events-none absolute left-2 flex items-center justify-center">
        <span className="flex h-6 items-center justify-center rounded-md bg-emerald-500/10 px-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
          {currencySymbol}
        </span>
      </div>
      <input
        type="text"
        inputMode="numeric"
        value={displayValue}
        onChange={handleChange}
        placeholder={placeholder}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
          }
        }}
        className={cn(
          "flex h-10 w-full rounded-xl border border-border/80 bg-muted/20 pl-9 pr-8 py-2 font-mono text-sm font-semibold tracking-tight text-foreground shadow-2xs transition-all duration-150 placeholder:text-muted-foreground/70 hover:border-border hover:bg-muted/35 focus-visible:border-emerald-500 focus-visible:bg-background focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
      {value !== "" && value !== 0 && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-2.5 flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
          aria-label="Limpiar monto"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
