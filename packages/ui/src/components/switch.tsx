"use client";

import type { ComponentProps } from "react";
import { cn } from "../utils";

export function Switch({ checked, onCheckedChange, className, ...props }:
  Omit<ComponentProps<"button">, "onClick" | "children"> & {
    checked: boolean; onCheckedChange?: (checked: boolean) => void;
  }) {
  return <button {...props} type="button" role="switch" aria-checked={checked}
    onClick={() => onCheckedChange?.(!checked)}
    className={cn("inline-flex h-8 w-fit items-center rounded-full focus-visible:outline-ring disabled:opacity-50", className)}>
    <span aria-hidden className={cn("inline-flex h-6 w-11 items-center rounded-full border border-input px-0.5",
      checked ? "bg-primary" : "bg-muted-foreground")}>
      <span className={cn("size-5 rounded-full bg-background shadow-sm transition-transform", checked && "translate-x-4")} />
    </span>
  </button>;
}
