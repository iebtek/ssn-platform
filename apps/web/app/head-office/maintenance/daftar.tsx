"use client";

import { useState, type ReactNode } from "react";
import { Input } from "@ssn/ui/components/input";
import { Card } from "../../gaya/b/_ui/card";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { formatRupiah, lewatSlaMaintenance } from "@ssn/domain";
import { tanggalMaintenance, type Laporan } from "./data";
import { StatusLaporan, varianLaporan } from "./tampilan";
import { Status } from "../../central-kitchen/_bersama/status";

export function DaftarLaporan({ judul, laporan, memuat, sekarang, aksi, tampilPelaksana }: {
  judul: string; laporan: Laporan[]; memuat?: boolean; sekarang?: string;
  aksi: (r: Laporan) => ReactNode; tampilPelaksana?: boolean;
}) {
  const [page, setPage] = useState(1);
  const [cari, setCari] = useState("");
  const [statuses, setStatuses] = useState<string[]>([]);
  const [outlets, setOutlets] = useState<string[]>([]);
  const [tingkat, setTingkat] = useState<string[]>([]);
  const [pelaksana, setPelaksana] = useState<string[]>([]);
  const dicari = cari.trim().toLowerCase();
  const rows = laporan.filter((r) => (!statuses.length || statuses.includes(r.status))
    && (!outlets.length || outlets.includes(r.outlet ?? r.outlet_id))
    && (!tingkat.length || tingkat.includes(r.tingkat ?? "—"))
    && (!pelaksana.length || pelaksana.includes(r.pelaksana ?? "—"))
    && [r.nomor, r.aset, r.outlet].some((t) => t?.toLowerCase().includes(dicari)));
  const kolom = ["Nomor", "Outlet", "Nama aset", "Tingkat", ...(tampilPelaksana ? ["Pelaksana"] : []), "Tunjangan", "Jatuh tempo SLA", "Status"];
  return <Card data-pagination-dalam-viewport className="flex min-h-0 min-w-0 flex-1 flex-col overflow-clip p-4 md:px-6">
    <TabelCK judul={judul} kolom={kolom} kolomAngka={["Tunjangan"]} memuat={memuat}
      kosong={{ judul: "Belum ada laporan maintenance", catatan: "Laporan kerusakan yang masuk akan muncul di sini.",
        reset: !!(cari.trim() || statuses.length || outlets.length || tingkat.length || pelaksana.length) && (() => {
          setCari(""); setStatuses([]); setOutlets([]); setTingkat([]); setPelaksana([]); setPage(1);
        }) }}
      page={page} setPage={setPage} aksi
      cari={<Input type="search" aria-label="Cari laporan" placeholder="Cari nomor, aset, atau outlet"
        value={cari} onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <ProductFilter label="Outlet" values={[...new Set(laporan.map((r) => r.outlet ?? r.outlet_id))]}
          selected={outlets} onChange={(v) => { setOutlets(v); setPage(1); }} />
        {tampilPelaksana && <>
          <ProductFilter label="Tingkat" values={[...new Set(laporan.map((r) => r.tingkat ?? "—"))]}
            selected={tingkat} onChange={(v) => { setTingkat(v); setPage(1); }} />
          <ProductFilter label="Pelaksana" values={[...new Set(laporan.map((r) => r.pelaksana ?? "—"))]}
            selected={pelaksana} onChange={(v) => { setPelaksana(v); setPage(1); }} />
        </>}
        <ProductFilter label="Status" varianStatus={varianLaporan} values={[...new Set(laporan.map((r) => r.status))]}
          selected={statuses} onChange={(v) => { setStatuses(v); setPage(1); }} />
      </>}
      rows={rows.map((r) => ({
        id: r.id, sel: [
          <TeksSel key="nomor" className="max-md:max-w-26" bukaSaatDiketuk>{r.nomor}</TeksSel>,
          r.outlet ?? r.outlet_id, r.aset,
          r.tingkat ?? "—", ...(tampilPelaksana ? [r.pelaksana ?? "—"] : []), r.nominal === null ? "—" : formatRupiah(r.nominal),
          <span key="sla" className="inline-flex items-center gap-2">{tanggalMaintenance(r.jatuh_tempo)}
            {lewatSlaMaintenance(r, Date.parse(sekarang ?? "")) && <Status nilai="Lewat SLA" varian="Lewat 5 hari" />}</span>,
          <StatusLaporan key="status" status={r.status} />,
        ], aksi: aksi(r),
      }))} />
  </Card>;
}
