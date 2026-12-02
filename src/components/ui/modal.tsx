"use client";

import * as React from "react";
import { AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  isDirty?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  icon,
  size = "md",
  isDirty = false,
  children,
  className,
}: ModalProps) {
  const [mounted, setMounted] = React.useState(false);
  const [visible, setVisible] = React.useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setMounted(true);
      setConfirmDiscardOpen(false);
      const timer = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(timer);
    } else {
      setVisible(false);
      setConfirmDiscardOpen(false);
      const timer = setTimeout(() => setMounted(false), 220);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const attemptClose = React.useCallback(() => {
    if (isDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    onClose();
  }, [isDirty, onClose]);

  React.useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (confirmDiscardOpen) {
          setConfirmDiscardOpen(false);
        } else {
          attemptClose();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, confirmDiscardOpen, attemptClose]);

  if (!mounted) return null;

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  }[size];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      {/* Backdrop con desenfoque de cristal ultra-suave */}
      <div
        onClick={attemptClose}
        className={cn(
          "fixed inset-0 bg-slate-950/70 dark:bg-black/80 backdrop-blur-md transition-opacity duration-200",
          visible ? "opacity-100" : "opacity-0",
        )}
      />

      {/* Contenedor del Modal */}
      <div
        className={cn(
          "relative z-10 flex max-h-[92dvh] w-full flex-col rounded-3xl border border-border/80 bg-card/95 backdrop-blur-xl shadow-2xl shadow-slate-950/40 ring-1 ring-white/10 dark:ring-white/5 transition-all duration-220 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden",
          sizeClasses,
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-3 scale-95 opacity-0",
          className,
        )}
      >
        {/* Cabecera estilizada con icono temático opcional */}
        <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-border/60 bg-muted/20 px-4 sm:px-6 py-3.5 sm:py-4">
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-xs">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="modal-title"
                  className="text-base sm:text-lg font-bold tracking-tight text-foreground truncate"
                >
                  {title}
                </h2>
                {isDirty && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/25 px-2.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                    Sin guardar
                  </span>
                )}
              </div>
              {description && (
                <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                  {description}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={attemptClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-all hover:bg-muted hover:text-foreground cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring"
            aria-label="Cerrar modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Contenido scrolleable optimizado (sin scroll horizontal) */}
        <div className="overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-4 sm:py-5 pb-6 scrollbar-thin">
          {children}
        </div>

        {/* Diálogo superpuesto de confirmación cuando hay cambios sin guardar */}
        <div
          className={cn(
            "absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-card/95 p-6 backdrop-blur-sm transition-all duration-180",
            confirmDiscardOpen
              ? "pointer-events-auto scale-100 opacity-100"
              : "pointer-events-none scale-95 opacity-0",
          )}
        >
          <div className="max-w-sm text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              ¿Salir sin guardar los cambios?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Detectamos cambios en el formulario. Si cierras ahora, perderás la
              información que acabas de ingresar.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmDiscardOpen(false)}
                className="flex-1 rounded-xl"
              >
                Seguir editando
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  setConfirmDiscardOpen(false);
                  onClose();
                }}
                className="flex-1 rounded-xl"
              >
                Sí, descartar
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
