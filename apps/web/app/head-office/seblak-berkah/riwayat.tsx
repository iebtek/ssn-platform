"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { formatNamaOrang, formatRupiah } from "@ssn/domain";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { judulHalaman, Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { Input } from "../../gaya/b/_ui/input";
import type { Audit, DataBerkah, Hasil } from "./data";
import { kolomOutlet, selOutlet } from "./pengaturan";
import { LabelBerkah, labelKelayakan, namaBulan, namaOutlet, PilihanBulan, varianStatusBerkah } from "./tampilan";

const statusRiwayat = ["Sudah dibayar", "Belum dibayar", "Hangus", "Tidak layak", "Perlu dicek"];
const tanggalWib = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", dateStyle: "short" });

function teksAudit(audit: Audit) {
  const tanggal = formatTanggal(audit.tanggal);
  const waktu = formatTanggal(tanggalWib.format(new Date(audit.waktu)));
  const tindakan = audit.tindakan === "batalkan" ? "Batalkan alpa" : "Konfirmasi alpa";
  return `${audit.peran} · ${waktu} · ${tindakan} ${tanggal} · ${audit.alasan}`;
}

export function RiwayatBerkah({ data, bulan, pilihBulan, menyegarkan }: {
  data: DataBerkah; bulan: string; pilihBulan: (bulan: string) => void; menyegarkan: boolean;
}) {
  const [tab, setTab] = useState("penerima");
  const [kata, setKata] = useState("");
  const [outlet, setOutlet] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const penerima = tab === "penerima";
  const nama = new Map(data.outlet.map((o) => [o.id, namaOutlet(o)]));
  const termasukOutlet = (id: string) => !outlet.length || outlet.includes(nama.get(id) ?? id);

  const kelompok = new Map<string, Hasil[]>();
  for (const h of data.hasil) {
    if (!termasukOutlet(h.outlet_id) || !h.nama.toLocaleLowerCase("id-ID").includes(kata.trim().toLocaleLowerCase("id-ID"))) continue;
    const semua = kelompok.get(h.karyawan_id) ?? [];
    semua.push(h);
    kelompok.set(h.karyawan_id, semua);
  }

  const voucher = data.voucher.map((v) => "Voucher " + v.voucher);
  const ringkasan = data.voucher.map((v) => "Voucher " + v.voucher + " · " + formatTanggal(v.tanggal) + " · " + formatRupiah(v.nominal)).join(" / ");
  const barisPenerima = [...kelompok].filter(([, hasil]) => !status.length || hasil.some((h) =>
    status.includes(h.dibayar_pada ? "Sudah dibayar" : h.status === "layak" ? "Belum dibayar" : labelKelayakan(h)),
  )).map(([id, hasil]) => {
    const pertama = hasil[0];
    const audit = data.audit.filter((a) => a.karyawan_id === id).map(teksAudit).join(" / ");
    return {
      id,
      sel: [
        <TeksSel key="nama" bukaSaatDiketuk className="font-medium max-sm:max-w-24">{formatNamaOrang(pertama.nama)}</TeksSel>,
        ...data.voucher.map((v) => {
          const h = hasil.find((h) => h.voucher === v.voucher);
          return h ? <LabelBerkah key={v.voucher} hasil={h} riwayat /> : "—";
        }),
        nama.get(pertama.outlet_id) ?? pertama.outlet_id,
        <TeksSel key="audit" bukaSaatDiketuk>{audit || "—"}</TeksSel>,
      ],
    };
  });

  return <>
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={judulHalaman}>Seblak Berkah</h2>
          <Status nilai="Riwayat · hanya baca" />
        </div>
        <p className="text-sm text-muted-foreground">{namaBulan(bulan)}{ringkasan && " · " + ringkasan}</p>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        <PilihanBulan data={data} bulan={bulan} pilih={pilihBulan} disabled={menyegarkan} />
      </div>
    </div>
    {!data.outlet_diatur && <PesanInduk menunggu>Outlet untuk Seblak Berkah pada bulan ini belum diatur.</PesanInduk>}
    <Tabs value={tab} activationMode="manual" onValueChange={(nilai) => { setTab(nilai); setHalaman(1); }}
      className="min-h-0 min-w-0 flex-1">
      <TabelCK judul={penerima ? "Riwayat penerima" : "Status Outlet"} page={halaman} setPage={setHalaman}
        kolom={penerima ? ["Nama", ...voucher, "Outlet", "Audit alpa"] : kolomOutlet}
        rows={penerima ? barisPenerima : data.outlet_diatur
          ? data.outlet.filter((o) => termasukOutlet(o.id)).map((o) => ({ id: o.id, sel: selOutlet(o, true) })) : []}
        menyegarkan={menyegarkan}
        kosong={penerima ? {
          judul: "Belum ada riwayat penerima",
          catatan: "Daftar penerima Seblak Berkah pada bulan ini akan muncul di sini.",
          reset: !!(kata || outlet.length || status.length) && (() => {
            setKata("");
            setOutlet([]);
            setStatus([]);
            setHalaman(1);
          }),
        } : {
          judul: "Belum ada status Outlet",
          catatan: "Pengaturan Outlet untuk bulan ini akan muncul di sini.",
          reset: data.outlet_diatur && !!outlet.length && (() => {
            setOutlet([]);
            setHalaman(1);
          }),
        }}
        cari={penerima && <Input type="search" aria-label="Cari nama" placeholder="Cari nama" value={kata}
          onChange={(e) => { setKata(e.target.value); setHalaman(1); }} />}
        toolbar={<>
          <ProductFilter label="Outlet" values={[...nama.values()]} selected={outlet}
            onChange={(v) => { setOutlet(v); setHalaman(1); }} />
          {penerima && <ProductFilter label="Status" varianStatus={varianStatusBerkah} values={statusRiwayat} selected={status}
            onChange={(v) => { setStatus(v); setHalaman(1); }} />}
        </>}
        tab={{ aktif: tab, navigasi: <div className="border-b">
          <TabsList variant="line" aria-label="Riwayat Seblak Berkah">
            <TabsTrigger value="penerima">Penerima</TabsTrigger>
            <TabsTrigger value="outlet">Status outlet</TabsTrigger>
          </TabsList>
        </div> }} />
    </Tabs>
  </>;
}
