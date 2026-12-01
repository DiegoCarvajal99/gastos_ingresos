import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-10 w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2 text-sm text-foreground shadow-2xs transition-all duration-150 placeholder:text-muted-foreground/70 hover:border-border hover:bg-muted/35 focus-visible:border-emerald-500 focus-visible:bg-background focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
        className,
      )}
      {...props}
    />
  );
}
