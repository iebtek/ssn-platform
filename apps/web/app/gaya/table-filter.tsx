// shadcn/ui examples/tasks/components/data-table-faceted-filter.tsx, shadcn-admin src/components/data-table/faceted-filter.tsx.
"use client";

import { Check, CirclePlus, Settings2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Badge } from "@ssn/ui/components/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@ssn/ui/components/command";
import { Popover, PopoverContent, PopoverTrigger } from "@ssn/ui/components/popover";
import { Button as ProductButton } from "./b/_ui/button";
import {
  Faceted,
  FacetedBadge,
  FacetedClear,
  FacetedContent,
  FacetedEmpty,
  FacetedGroup,
  FacetedInput,
  FacetedItem,
  FacetedItemIndicator,
  FacetedList,
  FacetedTrigger,
} from "./b/_ui/faceted";

type FilterProps = {
  label: string;
  values: string[];
  selected: string[];
  onChange: (next: string[]) => void;
};

export function TaskFilter({ label, values, selected, onChange }: FilterProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 border-dashed" aria-label={"Filter " + label}>
          <CirclePlus />
          {label}
          {selected.length > 0 && (
            <Badge variant="secondary" className="rounded-sm px-1">
              {selected.length}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-50 p-0">
        <Command>
          <CommandInput placeholder={label} />
          <CommandList>
            <CommandEmpty>Tidak ditemukan.</CommandEmpty>
            <CommandGroup>
              {values.map((value) => (
                <CommandItem
                  key={value}
                  value={value}
                  onSelect={() =>
                    onChange(
                      selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value],
                    )
                  }
                >
                  <span
                    className={
                      selected.includes(value)
                        ? "flex size-4 items-center justify-center rounded-sm border bg-primary text-primary-foreground"
                        : "size-4 rounded-sm border border-input"
                    }
                  >
                    {selected.includes(value) && <Check />}
                  </span>
                  {value}
                </CommandItem>
              ))}
            </CommandGroup>
            {selected.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem onSelect={() => onChange([])}>Hapus filter</CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// Kiranism/next-shadcn-dashboard-starter · src/components/data-table/{data-table-faceted-filter,data-table-view-options}.tsx
export function ProductFilter({
  label,
  values,
  selected,
  onChange,
  columns = false,
}: FilterProps & { columns?: boolean }) {
  return (
    <Faceted
      multiple
      value={selected}
      onValueChange={(v) => onChange(v ?? [])}
      items={values.map((v) => ({ label: v, value: v }))}
    >
      <FacetedTrigger
        render={
          <ProductButton
            variant="outline"
            aria-label={columns ? label : "Filter " + label}
            className={columns ? "ms-auto" : "border-dashed"}
          />
        }
      >
        {columns ? <Settings2 /> : <CirclePlus />}
        {label}
        {!columns && selected.length > 0 && <FacetedBadge>{selected.length}</FacetedBadge>}
      </FacetedTrigger>
      <FacetedContent
        aria-label={label}
        align={columns ? "end" : "start"}
        className={columns ? "w-44" : "w-50"}
      >
        <FacetedInput placeholder={columns ? "Cari kolom…" : label} />
        <FacetedList>
          <FacetedEmpty>Tidak ditemukan.</FacetedEmpty>
          <FacetedGroup>
            {values.map((v) => (
              <FacetedItem key={v} value={v}>
                <span className="flex-1 truncate">{v}</span>
                <FacetedItemIndicator />
              </FacetedItem>
            ))}
          </FacetedGroup>
          {!columns && <FacetedClear>Hapus filter</FacetedClear>}
        </FacetedList>
      </FacetedContent>
    </Faceted>
  );
}
