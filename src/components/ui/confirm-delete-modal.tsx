"use client";

import * as React from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

export interface ConfirmDeleteModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  description: string;
  highlightLabel?: string;
  highlightValue?: string;
  confirmLabel?: string;
  loading?: boolean;
}

export function ConfirmDeleteModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  highlightLabel,
  highlightValue,
  confirmLabel = "Sí, eliminar",
  loading = false,
}: ConfirmDeleteModalProps) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      size="sm"
      icon={
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500 border border-rose-500/25">
          <Trash2 className="h-4.5 w-4.5" />
        </div>
      }
      title={title}
      description="Esta acción no se puede deshacer."
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-3.5 text-xs leading-relaxed text-foreground/90">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <p>{description}</p>
          </div>

          {highlightLabel && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-card/80 px-3 py-2">
              <span className="truncate font-semibold text-foreground">
                {highlightLabel}
              </span>
              {highlightValue && (
                <span className="shrink-0 font-mono font-bold text-rose-600 dark:text-rose-400">
                  {highlightValue}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-border/80 pt-3.5">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={() => void onConfirm()}
            disabled={loading}
            className="bg-rose-600 hover:bg-rose-500 text-white font-semibold shadow-sm shadow-rose-600/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {loading ? "Eliminando..." : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
