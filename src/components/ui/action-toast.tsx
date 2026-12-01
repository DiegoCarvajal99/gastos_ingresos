"use client";

import * as React from "react";
import { CheckCircle2, Trash2, Edit3, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastActionType = "saving" | "saved" | "editing" | "deleted" | "navigating" | "error";

interface ToastState {
  visible: boolean;
  type: ToastActionType;
  message: string;
}

const ToastContext = React.createContext<{
  showToast: (type: ToastActionType, message?: string) => void;
  hideToast: () => void;
}>({
  showToast: () => {},
  hideToast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = React.useState<ToastState>({
    visible: false,
    type: "saving",
    message: "",
  });

  const timerRef = React.useRef<NodeJS.Timeout | null>(null);

  const showToast = React.useCallback(
    (type: ToastActionType, message?: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);

      let defaultMessage = "Guardando información...";
      if (type === "saved") defaultMessage = "¡Datos guardados con éxito!";
      if (type === "editing") defaultMessage = "¡Cambios actualizados!";
      if (type === "deleted") defaultMessage = "Elemento eliminado correctamente";
      if (type === "navigating") defaultMessage = "Cargando sección...";
      if (type === "error") defaultMessage = "Ocurrió un error inesperado";

      setToast({
        visible: true,
        type,
        message: message || defaultMessage,
      });

      if (type === "navigating") {
        timerRef.current = setTimeout(() => {
          setToast((prev) => ({ ...prev, visible: false }));
        }, 650);
      } else if (type !== "saving") {
        timerRef.current = setTimeout(() => {
          setToast((prev) => ({ ...prev, visible: false }));
        }, 2000);
      }
    },
    [],
  );

  const hideToast = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast((prev) => ({ ...prev, visible: false }));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}

      {/* Overlay y Badge de animación en el centro de la pantalla */}
      <div
        className={cn(
          "pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-300 ease-out",
          toast.visible
            ? "bg-slate-950/20 backdrop-blur-[2px] opacity-100"
            : "bg-transparent backdrop-blur-none opacity-0",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-3 rounded-2xl border px-5 py-3.5 shadow-2xl transition-all duration-300 ease-out",
            toast.visible
              ? "scale-100 translate-y-0 opacity-100"
              : "scale-90 translate-y-3 opacity-0",
            toast.type === "saving" &&
              "border-emerald-500/30 bg-card/95 text-foreground shadow-emerald-500/10",
            toast.type === "saved" &&
              "border-emerald-500/40 bg-emerald-950/90 text-emerald-200 shadow-emerald-500/20",
            toast.type === "editing" &&
              "border-indigo-500/40 bg-indigo-950/90 text-indigo-200 shadow-indigo-500/20",
            toast.type === "deleted" &&
              "border-rose-500/40 bg-rose-950/90 text-rose-200 shadow-rose-500/20",
            toast.type === "navigating" &&
              "border-teal-500/30 bg-card/95 text-foreground shadow-teal-500/10",
            toast.type === "error" &&
              "border-rose-500/50 bg-rose-950/90 text-rose-200",
          )}
        >
          {toast.type === "saving" && (
            <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
          )}
          {toast.type === "navigating" && (
            <Sparkles className="h-5 w-5 animate-pulse text-teal-400" />
          )}
          {toast.type === "saved" && (
            <CheckCircle2 className="h-5 w-5 text-emerald-400 animate-bounce" />
          )}
          {toast.type === "editing" && (
            <Edit3 className="h-5 w-5 text-indigo-400" />
          )}
          {toast.type === "deleted" && (
            <Trash2 className="h-5 w-5 text-rose-400" />
          )}
          {toast.type === "error" && (
            <AlertCircle className="h-5 w-5 text-rose-400" />
          )}

          <span className="text-sm font-semibold tracking-wide">
            {toast.message}
          </span>
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return React.useContext(ToastContext);
}
