"use client"

import * as React from "react"
import { cn } from "../utils"
import { XIcon } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { Button } from "./button"
import { useDaftarDalamPopup } from "./wadah-popup"

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
        className
      )}
      {...props}
    />
  )
}

const kelasTutupDialog = "absolute top-2 right-2 z-10 grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const ruangTutupDialog = "[&>[data-slot=dialog-header]]:pr-10 [&>[data-slot=dialog-title]]:pr-10"

function fokusAwalDialog(wadah: HTMLElement) {
  const batal = Array.from(wadah.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")).find(
    (tombol) => !tombol.closest('[data-slot="dialog-content"] [data-slot="dialog-content"]') &&
      (tombol.dataset.aksi === "batal" || tombol.textContent?.trim() === "Batal")
  )
  return batal ?? wadah.querySelector<HTMLButtonElement>("[data-tutup-popup]")
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  labelTutup = "Tutup",
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onPointerDownOutside,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
  labelTutup?: string
}) {
  const pemicu = React.useRef<HTMLElement | null>(null)
  const daftar = useDaftarDalamPopup()
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg duration-200 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:max-w-lg",
          showCloseButton && ruangTutupDialog,
          className
        )}
        onOpenAutoFocus={(event) => {
          pemicu.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
          onOpenAutoFocus?.(event)
          const fokus = event.currentTarget instanceof HTMLElement ? fokusAwalDialog(event.currentTarget) : undefined
          if (!event.defaultPrevented && fokus) {
            event.preventDefault()
            fokus.focus()
          }
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event)
          if (!event.defaultPrevented && pemicu.current?.isConnected && pemicu.current !== document.body) {
            event.preventDefault()
            pemicu.current.focus()
          }
        }}
        onEscapeKeyDown={(event) => {
          onEscapeKeyDown?.(event)
          daftar.tahanEscape(event)
        }}
        onPointerDownOutside={(event) => {
          onPointerDownOutside?.(event)
          daftar.tahanKlikLuar(event)
        }}
        {...props}
      >
        {daftar.isi(children)}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            data-tutup-popup
            aria-label={labelTutup}
            className={kelasTutupDialog}
          >
            <XIcon aria-hidden className="size-4" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-none font-semibold", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  fokusAwalDialog,
  kelasTutupDialog,
  ruangTutupDialog,
}
