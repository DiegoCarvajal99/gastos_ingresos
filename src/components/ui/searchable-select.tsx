"use client";

import * as React from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface SearchableSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  allowCustomValue?: boolean;
  disabled?: boolean;
  className?: string;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Seleccionar opción...",
  searchPlaceholder = "Buscar...",
  emptyMessage = "No se encontraron resultados",
  allowCustomValue = false,
  disabled = false,
  className,
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const selectedOption = React.useMemo(
    () =>
      options.find((opt) => opt.value === value) ||
      (allowCustomValue && value
        ? { value, label: value, badge: "Amigo" }
        : undefined),
    [options, value, allowCustomValue],
  );

  const filteredOptions = React.useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(normalized) ||
        opt.description?.toLowerCase().includes(normalized) ||
        opt.badge?.toLowerCase().includes(normalized),
    );
  }, [options, query]);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function handleToggle() {
    if (disabled) return;
    setOpen((prev) => {
      const next = !prev;
      if (next) setQuery("");
      return next;
    });
  }

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        aria-expanded={open}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/20 px-3 py-2 text-left text-sm shadow-2xs transition-all duration-150",
          disabled
            ? "cursor-not-allowed opacity-60 bg-muted/40"
            : "cursor-pointer hover:border-border hover:bg-muted/35 focus-visible:border-emerald-500 focus-visible:bg-background focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15",
          open && "border-emerald-500 bg-background ring-3 ring-emerald-500/15",
        )}
      >
        {selectedOption ? (
          <span className="flex items-center gap-2 truncate">
            {selectedOption.icon && (
              <span className="shrink-0 text-muted-foreground">
                {selectedOption.icon}
              </span>
            )}
            <span className="truncate font-semibold text-foreground text-xs sm:text-sm">
              {selectedOption.label}
            </span>
            {selectedOption.badge && (
              <span className="rounded-md bg-muted/80 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground border border-border/50">
                {selectedOption.badge}
              </span>
            )}
          </span>
        ) : (
          <span className="truncate text-xs sm:text-sm text-muted-foreground">{placeholder}</span>
        )}
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180 text-emerald-500",
          )}
        />
      </button>

      <div
        className={cn(
          "absolute left-0 right-0 z-50 mt-1 origin-top rounded-2xl border border-border/90 bg-card/98 p-1.5 shadow-2xl shadow-slate-950/20 backdrop-blur-xl transition-all duration-180",
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-1 scale-95 opacity-0",
        )}
      >
        <div className="relative flex items-center border-b border-border/60 px-2.5 pb-1.5 pt-1">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setOpen(false);
              }
            }}
            className="w-full bg-transparent px-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-md p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              aria-label="Limpiar búsqueda"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-1 max-h-52 overflow-y-auto py-0.5 scrollbar-thin">
          {allowCustomValue &&
            query.trim() &&
            !options.some(
              (o) => o.label.toLowerCase() === query.trim().toLowerCase(),
            ) && (
              <button
                type="button"
                onClick={() => {
                  onChange(query.trim());
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-left text-xs font-semibold text-emerald-600 hover:bg-emerald-500/15 dark:text-emerald-400 cursor-pointer mb-1"
              >
                <span>+ Usar nuevo: &ldquo;{query.trim()}&rdquo;</span>
              </button>
            )}

          {filteredOptions.length === 0 &&
          (!allowCustomValue || !query.trim()) ? (
            <div className="px-3 py-6 text-center text-xs text-muted-foreground">
              {emptyMessage}
            </div>
          ) : (
            filteredOptions.map((option) => {
              const isSelected = option.value === value;
              const isDisabled = Boolean(option.disabled);
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    if (isDisabled) return;
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs sm:text-sm transition-colors",
                    isDisabled
                      ? "cursor-not-allowed opacity-50 bg-muted/20 text-muted-foreground"
                      : isSelected
                        ? "bg-emerald-500/10 font-semibold text-emerald-600 dark:text-emerald-400 cursor-pointer"
                        : "text-foreground hover:bg-muted/70 cursor-pointer",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {option.icon && (
                      <span
                        className={cn(
                          "shrink-0",
                          isSelected
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground",
                        )}
                      >
                        {option.icon}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="truncate">{option.label}</span>
                        {option.badge && (
                          <span className="rounded-md bg-muted px-1.5 py-0.2 text-[9px] font-semibold text-muted-foreground border border-border/40">
                            {option.badge}
                          </span>
                        )}
                      </div>
                      {option.description && (
                        <p className="truncate text-[11px] text-muted-foreground">
                          {option.description}
                        </p>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
