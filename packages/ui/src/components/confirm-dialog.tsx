"use client";

import type { ReactNode } from "react";
import { AlertDialog } from "radix-ui";
import { Button } from "./button";

export function ConfirmDialog({
  open,
  theme,
  onOpenChange,
  title,
  children,
  confirmLabel,
  onConfirm,
  restoreFocus,
}: {
  open: boolean;
  theme: string;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  restoreFocus: () => void;
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay data-theme={theme} className="fixed inset-0 z-40 bg-foreground/45" />
        <AlertDialog.Content
          data-theme={theme}
          className="fixed inset-x-0 top-1/2 z-50 mx-auto grid w-[calc(100%-2*var(--gutter))] max-w-md -translate-y-1/2 gap-4 rounded-panel border bg-card p-5 font-sans text-card-foreground shadow-panel"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            restoreFocus();
          }}
        >
          <AlertDialog.Title className="text-lg font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="text-body text-muted-foreground">{children}</AlertDialog.Description>
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialog.Cancel asChild><Button variant="outline">Batal</Button></AlertDialog.Cancel>
            <AlertDialog.Action asChild><Button onClick={onConfirm}>{confirmLabel}</Button></AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
