"use client";
import { namaiPenjagaFokus } from "../_bersama/fokus";
import { CirclePlus, Settings2 } from "lucide-react";
import { Button as ProductButton } from "../../gaya/b/_ui/button";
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
} from "../../gaya/b/_ui/faceted";

type FilterProps = {
  label: string;
  values: string[];
  selected: string[];
  onChange: (next: string[]) => void;
};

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
            aria-label={columns ? label : "Filter " + label + (selected.length ? " " + selected.length : "")}
            className={columns ? "ms-auto" : "border-dashed"}
          />
        }
      >
        {columns ? <Settings2 /> : <CirclePlus />}
        {label}
        {!columns && selected.length > 0 ? " " : ""}
        {!columns && selected.length > 0 && <FacetedBadge aria-hidden="true">{selected.length}</FacetedBadge>}
      </FacetedTrigger>
      <FacetedContent
        ref={namaiPenjagaFokus}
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
