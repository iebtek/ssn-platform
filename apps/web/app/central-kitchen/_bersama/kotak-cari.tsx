"use client";

import { Search } from "lucide-react";
import type { ComponentProps } from "react";
import { Input } from "../../gaya/b/_ui/input";
import { cn } from "@ssn/ui/utils";

export function KotakCari({ className, classNameInput, ...props }: ComponentProps<typeof Input> & { classNameInput?: string }) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <Search data-ikon-cari aria-hidden className="pointer-events-none absolute inset-s-2.5 top-1/2 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input {...props} className={cn("pl-8", classNameInput)} />
    </div>
  );
}
