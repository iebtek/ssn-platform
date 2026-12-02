import type { ReactNode } from "react";
import { cn } from "@ssn/ui/utils";

export function AngkaBilah({ label, nilai, className }: {
  label: string;
  nilai?: ReactNode;
  className?: string;
}) {
  return <p data-angka-bilah className={cn("flex flex-wrap items-center justify-between gap-x-2 md:justify-start", className)}>
    <span className="text-sm md:text-base">{label}</span>
    {nilai != null && <output className="text-right text-xl font-bold tabular-nums md:text-2xl">{nilai}</output>}
  </p>;
}
