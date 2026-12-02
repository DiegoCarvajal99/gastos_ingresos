"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function AccesoPage() {
  const router = useRouter();
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const code = digits.join("");

  async function submitCode(finalCode: string) {
    if (finalCode.length !== 6 || loading) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: finalCode }),
      });
      if (res.ok) {
        router.replace("/");
        router.refresh();
        return;
      }
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Código incorrecto. Verifica e intenta de nuevo.");
      setDigits(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch {
      setError("Sin conexión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  function handleDigitChange(index: number, raw: string) {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    // Soporte para pegar o escribir varios dígitos
    if (cleaned.length > 1) {
      const sliced = cleaned.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      sliced.forEach((d, i) => {
        next[i] = d;
      });
      setDigits(next);
      const focusIdx = Math.min(sliced.length, 5);
      inputRefs.current[focusIdx]?.focus();
      if (sliced.length === 6) {
        void submitCode(sliced.join(""));
      }
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    setError(null);

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    const joined = next.join("");
    if (joined.length === 6 && !next.includes("")) {
      void submitCode(joined);
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = "";
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((d, i) => {
      next[i] = d;
    });
    setDigits(next);
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
    if (pasted.length === 6) {
      void submitCode(pasted);
    }
  }

  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-12">
      {/* Efectos ambientales de fondo */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 left-1/3 h-80 w-80 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-3xl border border-border/80 bg-card/90 p-5 sm:p-8 shadow-2xl shadow-slate-900/10 backdrop-blur-xl dark:shadow-black/40">
          {/* Logo e insignia */}
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25">
              <Wallet className="h-7 w-7" />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-card text-emerald-500 shadow-xs">
                <Sparkles className="h-3 w-3" />
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Bóveda Financiera Personal
            </span>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
              Bienvenido a Mis Gastos
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Ingresa tu código de seguridad de 6 dígitos para desbloquear tu
              panel financiero
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitCode(code);
            }}
            className="mt-7 space-y-6"
          >
            {/* Cajas de PIN de 6 dígitos sin spinners */}
            <div className="flex items-center justify-between gap-2 sm:gap-2.5">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="password"
                  inputMode="numeric"
                  autoComplete={idx === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  value={digit}
                  autoFocus={idx === 0}
                  disabled={loading}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  aria-label={`Dígito ${idx + 1}`}
                  className={cn(
                    "h-12 sm:h-14 min-w-0 w-full rounded-2xl border bg-background/80 text-center font-mono text-xl sm:text-2xl font-bold text-foreground shadow-xs transition-all duration-150 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 disabled:opacity-50",
                    digit
                      ? "border-emerald-500/60 bg-emerald-500/5"
                      : "border-border",
                    error && "border-rose-500/70 bg-rose-500/5",
                  )}
                />
              ))}
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-center text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full rounded-2xl font-semibold"
              disabled={code.length !== 6 || loading}
            >
              {loading ? (
                "Verificando acceso..."
              ) : (
                <>
                  Desbloquear panel
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 border-t border-border/60 pt-4 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5 text-emerald-500" />
            <span>Sesión cifrada y protegida contra intentos fallidos</span>
          </div>
        </div>
      </div>
    </main>
  );
}
