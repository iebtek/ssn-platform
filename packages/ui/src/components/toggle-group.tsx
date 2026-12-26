"use client"

import * as React from "react"
import { type VariantProps } from "class-variance-authority"
import { Check } from "lucide-react"
import { cn } from "../utils"
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui"

import { toggleVariants } from "./toggle"

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & {
    bentuk?: "segmen" | "kartu"
  }
>({
  size: "default",
  variant: "default",
  bentuk: "segmen",
})

function ToggleGroup({
  className,
  variant,
  size,
  bentuk = "segmen",
  children,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root> &
  VariantProps<typeof toggleVariants> & {
    bentuk?: "segmen" | "kartu"
  }) {
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      data-bentuk={bentuk}
      className={cn(
        bentuk === "kartu"
          ? "grid w-full auto-rows-fr gap-2 sm:flex sm:items-stretch"
          : "flex w-fit max-w-full flex-wrap items-center gap-1 rounded-lg border bg-muted p-[3px]",
        className
      )}
      {...props}
    >
      <ToggleGroupContext.Provider value={{ variant, size, bentuk }}>
        {children}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  )
}

function ToggleGroupItem({
  className,
  children,
  tanpaCentang = false,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item> &
  VariantProps<typeof toggleVariants> & { tanpaCentang?: boolean }) {
  const context = React.useContext(ToggleGroupContext)
  const kartu = context.bentuk === "kartu"

  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      data-variant={context.variant || variant}
      data-size={context.size || size}
      data-bentuk={context.bentuk}
      className={cn(
        toggleVariants({
          variant: "default",
          size: "default",
        }),
        "group/pilihan min-w-0 text-foreground hover:text-foreground focus-visible:z-10 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
        kartu
          ? "h-auto min-h-18 w-full items-start justify-start gap-2 rounded-lg border bg-background px-3 py-2.5 text-left leading-5 whitespace-normal hover:bg-muted/40 data-[state=on]:border-action-primary data-[state=on]:bg-primary/6 data-[state=on]:text-foreground data-[state=on]:shadow-[inset_0_0_0_1px_var(--action-primary)] disabled:opacity-100 sm:flex-1"
          : "h-9 w-auto max-w-full shrink-0 gap-1 rounded-md px-3 text-[13px] leading-tight whitespace-normal data-[state=on]:bg-foreground data-[state=on]:text-background data-[state=on]:hover:bg-foreground disabled:data-[state=on]:opacity-100",
        className
      )}
      {...props}
    >
      {!tanpaCentang && <Check aria-hidden data-tanda-pilihan className={kartu
        ? "invisible mt-0.5 size-4 text-action-primary group-data-[state=on]/pilihan:visible"
        : "hidden size-3 group-data-[state=on]/pilihan:block"} />}
      {kartu ? <span className="grid min-w-0 gap-0.5">{children}</span> : children}
    </ToggleGroupPrimitive.Item>
  )
}

export { ToggleGroup, ToggleGroupItem }
