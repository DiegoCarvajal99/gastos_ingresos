"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface NumberInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "onChange"
  > {
  value: number | "";
  onChange: (value: number | "") => void;
  /** Permite decimales escritos con coma o punto (28,32 o 28.32). */
  allowDecimals?: boolean;
  /** Máximo de dígitos (sin contar la coma/punto decimal). */
  maxDigits?: number;
  suffix?: string;
}

function formatForDisplay(value: number | "", allowDecimals: boolean): string {
  if (value === "") return "";
  return allowDecimals ? String(value).replace(".", ",") : String(value);
}

function parseText(text: string, allowDecimals: boolean): number | "" {
  if (!text) return "";
  const parsed = allowDecimals
    ? parseFloat(text.replace(",", "."))
    : parseInt(text, 10);
  return Number.isNaN(parsed) ? "" : parsed;
}

export function NumberInput({
  value,
  onChange,
  allowDecimals = false,
  maxDigits = 10,
  suffix,
  className,
  ...props
}: NumberInputProps) {
  // Texto local para que se pueda escribir "28," o "28." sin que se borre la coma.
  const [text, setText] = React.useState(() =>
    formatForDisplay(value, allowDecimals),
  );

  // Si el valor cambia desde afuera (abrir/editar formulario), sincroniza el texto.
  const [prevValue, setPrevValue] = React.useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    if (parseText(text, allowDecimals) !== value) {
      setText(formatForDisplay(value, allowDecimals));
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    let cleaned: string;

    if (allowDecimals) {
      const onlyValid = raw.replace(/[^0-9.,]/g, "");
      const sepIndex = onlyValid.search(/[.,]/);
      if (sepIndex === -1) {
        cleaned = onlyValid.slice(0, maxDigits);
      } else {
        const intPart = onlyValid.slice(0, sepIndex).replace(/[.,]/g, "");
        const sep = onlyValid[sepIndex];
        const decPart = onlyValid.slice(sepIndex + 1).replace(/[.,]/g, "");
        const intTrim = intPart.slice(0, maxDigits);
        const decTrim = decPart.slice(0, Math.max(0, maxDigits - intTrim.length));
        cleaned = `${intTrim}${sep}${decTrim}`;
      }
    } else {
      cleaned = raw.replace(/\D/g, "").slice(0, maxDigits);
    }

    setText(cleaned);
    onChange(parseText(cleaned, allowDecimals));
  }

  return (
    <div className="relative flex items-center">
      <input
        type="text"
        inputMode={allowDecimals ? "decimal" : "numeric"}
        value={text}
        onChange={handleChange}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
          }
        }}
        className={cn(
          "flex h-10 w-full rounded-xl border border-border/80 bg-muted/20 px-3 py-2 font-mono text-sm font-medium text-foreground shadow-2xs transition-all duration-150 placeholder:text-muted-foreground/70 hover:border-border hover:bg-muted/35 focus-visible:border-emerald-500 focus-visible:bg-background focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-50",
          suffix && "pr-14",
          className,
        )}
        {...props}
      />
      {suffix && (
        <span className="pointer-events-none absolute right-2.5 flex items-center rounded-md bg-muted/70 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground border border-border/60">
          {suffix}
        </span>
      )}
    </div>
  );
}
