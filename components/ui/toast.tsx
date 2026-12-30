"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { Toast as ToastData, ToastVariant } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const BAR: Record<ToastVariant, string> = { default: "bg-ink", info: "bg-ink", success: "bg-gain", error: "bg-loss" };

export function Toaster({ toasts, onDismiss }: { toasts: ToastData[]; onDismiss: (id: string) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role={toast.variant === "error" ? "alert" : "status"}
            className="pointer-events-auto relative flex w-full max-w-[400px] items-start gap-3 overflow-hidden rounded border border-ink/20 bg-ground py-3.5 pl-5 pr-2 shadow-[0_18px_50px_-20px_rgb(var(--ink)/0.5)]"
          >
            <span className={cn("absolute inset-y-0 left-0 w-1", BAR[toast.variant ?? "default"])} />
            <div className="min-w-0 flex-1 py-0.5">
              <p className="font-medium">{toast.title}</p>
              {toast.description && <p className="mt-0.5 whitespace-pre-line text-[15px] leading-relaxed text-soft">{toast.description}</p>}
            </div>
            <button onClick={() => onDismiss(toast.id)} aria-label="Dismiss" className="flex h-9 w-9 shrink-0 items-center justify-center text-soft hover:text-ink"><X className="h-4 w-4" /></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
