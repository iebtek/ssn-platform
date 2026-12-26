"use client";
import { namaiPenjagaFokus } from "../_bersama/fokus";
import { formatNumber } from "@ssn/domain";
import { Status, type VarianStatus } from "./status";
import { ikonAksi } from "./tombol-aksi";
import { Check, CirclePlus } from "lucide-react";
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

const labelFilterStatus = ["Status", "Status bayar", "Status Wallet", "Wallet"];

// Kiranism/next-shadcn-dashboard-starter · src/components/data-table/{data-table-faceted-filter,data-table-view-options}.tsx
export function ProductFilter({
  label,
  values,
  selected,
  onChange,
  columns = false,
  statusBaris,
  tampilkanStatusTunggal = false,
  badgeStok = false,
  varianStatus,
}: FilterProps & {
  columns?: boolean;
  statusBaris?: readonly string[];
  tampilkanStatusTunggal?: boolean;
  badgeStok?: boolean;
  /** Diisi bila tabel menu ini menampilkan status dengan warna status lain. */
  varianStatus?: Partial<Record<string, VarianStatus>>;
}) {
  const status = !columns && labelFilterStatus.includes(label);
  const statusTunggal = tampilkanStatusTunggal && selected.length === 1;
  const teksJumlah = selected.length + (status ? " dipilih" : "");
  const teksLencana = statusTunggal ? selected[0] : teksJumlah;
  const jumlah = new Map<string, number>();
  for (const nilai of statusBaris ?? []) jumlah.set(nilai, (jumlah.get(nilai) ?? 0) + 1);
  return (
    <Faceted
      multiple
      value={selected}
      onValueChange={(v) => onChange(v ?? [])}
      items={values.map((v) => ({ label: v, value: v }))}
    >
      <FacetedTrigger
        data-status-aktif={status && selected.length > 0 ? "" : undefined}
        render={
          <ProductButton
            variant="outline"
            aria-label={columns ? label : "Filter " + label + (selected.length ? " " + teksLencana : "")}
            className={"rupa-isian h-9 gap-1.5 px-2.5 [--ukuran-kontrol:0.8125rem] " + (columns ? "ms-auto" : "")}
          />
        }
      >
        {columns ? <ikonAksi.kolom className="size-3.5" /> : <CirclePlus className="size-3.5" />}
        {label}
        {!columns && selected.length > 0 ? " " : ""}
        {!columns && selected.length > 0 && (statusTunggal || (badgeStok && selected.length === 1)
          ? <Status nilai={selected[0]} varian={varianStatus?.[selected[0]]} />
          : <FacetedBadge aria-hidden="true">{teksJumlah}</FacetedBadge>)}
      </FacetedTrigger>
      <FacetedContent
        ref={namaiPenjagaFokus}
        aria-label={label}
        align={columns ? "end" : "start"}
        className={status
          ? "w-60 max-w-[calc(100vw-1rem)] bg-card p-1 [&_[data-slot=command-input-wrapper]]:px-0 [&_[data-slot=command-input-wrapper]]:pt-0 [&_[data-slot=faceted-separator]]:mt-1 [&_[data-slot=faceted-separator]+[data-slot=faceted-group]]:p-0"
          : columns ? "w-44" : "w-[208px]"}
      >
        <FacetedInput placeholder={columns ? "Cari kolom…" : label} />
        <FacetedList>
          <FacetedEmpty>Tidak ditemukan.</FacetedEmpty>
          <FacetedGroup className={status ? "px-0 pt-1.5 pb-0 [&_[cmdk-group-items]]:grid [&_[cmdk-group-items]]:gap-0.5" : undefined}>
            {values.map((v) => (
              <FacetedItem key={v} value={v} aria-label={status ? v : undefined}
                aria-description={status && statusBaris ? formatNumber(jumlah.get(v) ?? 0) + " baris" : undefined}
                className={status ? "h-[34px] gap-2 px-2 py-[5px] rounded-md text-[13px]" : undefined}>
                {status ? <>
                  <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded-sm border border-border bg-card group-data-checked/command-item:border-foreground group-data-checked/command-item:bg-foreground group-data-checked/command-item:text-background">
                    <Check className="invisible size-3 group-data-checked/command-item:visible" />
                  </span>
                  <Status nilai={v} varian={varianStatus?.[v]} />
                  {statusBaris && <span data-status-count className="ml-auto text-xs text-muted-foreground">{formatNumber(jumlah.get(v) ?? 0)}</span>}
                </> : <>
                  <span className="flex-1 truncate">{badgeStok ? <Status nilai={v} /> : v}</span>
                  <FacetedItemIndicator />
                </>}
              </FacetedItem>
            ))}
          </FacetedGroup>
          {!columns && <FacetedClear className={status ? "px-2 pt-1.5 pb-0.5 text-[13px] text-muted-foreground" : undefined}>Hapus filter</FacetedClear>}
        </FacetedList>
      </FacetedContent>
    </Faceted>
  );
}
