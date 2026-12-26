"use client";
import { CirclePlus, Settings2 } from "lucide-react";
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
            className={"rupa-isian h-9 gap-1.5 px-2.5 [--ukuran-kontrol:0.8125rem] " + (columns ? "ms-auto" : "")}
          />
        }
      >
        {columns ? <Settings2 className="size-3.5" /> : <CirclePlus className="size-3.5" />}
        {label}
        {!columns && selected.length > 0 && <FacetedBadge>{selected.length}</FacetedBadge>}
      </FacetedTrigger>
      <FacetedContent
        aria-label={label}
        align={columns ? "end" : "start"}
        className={columns ? "w-44" : "w-[208px]"}
      >
        <FacetedInput placeholder={columns ? "Cari kolom…" : label} />
        <FacetedList>
          <FacetedEmpty>Tidak ditemukan.</FacetedEmpty>
          <FacetedGroup className="**:[[cmdk-group-items]]:gap-0">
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
