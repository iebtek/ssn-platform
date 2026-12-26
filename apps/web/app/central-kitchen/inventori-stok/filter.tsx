"use client";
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

import { LabelStatus } from "./tampilan";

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
  badgeStok = false,
}: FilterProps & { columns?: boolean; badgeStok?: boolean }) {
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
            aria-label={
              columns || selected.length ? undefined : "Filter " + label
            }
            className={columns ? "ms-auto" : "border-dashed"}
          />
        }
      >
        {columns ? <Settings2 /> : <CirclePlus />}
        {label}
        {!columns &&
          selected.length > 0 &&
          (badgeStok && selected.length === 1 ? (
            <LabelStatus nilai={selected[0]} />
          ) : (
            <FacetedBadge>{selected.length}</FacetedBadge>
          ))}
      </FacetedTrigger>
      <FacetedContent
        aria-label={label}
        align={columns ? "end" : "start"}
        className={columns ? "w-44" : "w-[208px]"}
      >
        <FacetedInput placeholder={columns ? "Cari kolom…" : label} />
        <FacetedList>
          <FacetedEmpty>Tidak ditemukan.</FacetedEmpty>
          <FacetedGroup>
            {values.map((v) => (
              <FacetedItem key={v} value={v}>
                <span className="flex-1 truncate">
                  {badgeStok ? <LabelStatus nilai={v} /> : v}
                </span>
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
