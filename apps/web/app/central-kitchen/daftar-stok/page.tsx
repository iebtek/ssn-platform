"use client";
import Link from "next/link";
import { useCallback, useState, useEffect } from "react";
import { Eye, Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { formatRupiah } from "../_bersama/isian";
import {
  hariIni,
  katalog,
  periode,
  rincianStok,
  statusBarang,
  type Barang,
} from "./data";
import { FilterTanggal, pilihanCepat, ringkas } from "./tanggal";
import { Card } from "../../gaya/b/_ui/card";
import { ProductFilter } from "../daftar-stok/filter";
import {
  Kembali,
  angka,
  LabelStatus,
  formLayout,
  daftarLayout,
  toolbar,
  tanggalTabel,
  Tabel,
  kartu,
  judul,
  useMuat,
} from "./tampilan";
const labelJenis = { bahan: "Bahan", produk: "Produk" } as const;
const kolom = [
  "Nama Barang",
  "Jenis",
  "Kategori",
  "Satuan",
  "Min",
  "Awal",
  "Masuk",
  "Faktur",
  "Hasil Produksi",
  "Keluar",
  "Terjual",
  "Terbuang",
  "Pakai Produksi",
  "Selisih Opname",
  "Selisih Hitung",
  "Telat Input",
  "Akhir",
  "Status",
  "Aksi",
];
const rincian: Record<string, string> = {
  Faktur: "Masuk",
  "Hasil Produksi": "Masuk",
  Terjual: "Keluar",
  Terbuang: "Keluar",
  "Pakai Produksi": "Keluar",
  "Selisih Hitung": "Selisih Opname",
  "Telat Input": "Selisih Opname",
};
const kolomAngka = kolom.slice(kolom.indexOf("Min"), kolom.indexOf("Status"));
function Detail({ b, kembali }: { b: Barang; kembali: () => void }) {
  const { data, galat } = useMuat(useCallback(() => rincianStok(b.id), [b.id]));
  function link(id: string) {
    const d = data?.dok.get(id);
    return d ? (
      <a
        className="inline-flex items-center gap-2 underline"
        href={d.href + "&stok=" + encodeURIComponent(b.id)}
        aria-label={"Buka " + d.nomor}
      >
        <Eye size={16} />
        {d.nomor}
      </a>
    ) : (
      "—"
    );
  }
  return (
    <section className={formLayout}>
      <header className="grid gap-2">
        <Kembali
          href="/central-kitchen/daftar-stok/"
          asal="Daftar Stok"
          buka={kembali}
        />
        <h1 className={judul}>Detail Stok</h1>
      </header>
      <Card className={kartu}>
        <h2 className="text-base font-semibold">Informasi stok</h2>
        <p className="text-lg font-semibold">{b.nama}</p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <p>
            {b.sku} · {labelJenis[b.jenis]} · {b.kategori}
          </p>
          <p>Satuan dasar · {b.dasar}</p>
          <p>
            {b.satuan
              .map((s) => s.nama + " = " + angka(s.faktor) + " " + b.dasar)
              .join(" · ")}
          </p>
          <p>
            Stok Sekarang · {angka(b.saldo)} {b.dasar}
          </p>
          <p>
            Min · {b.min == null ? "—" : angka(b.min)} ·{" "}
            <LabelStatus nilai={statusBarang(b, b.saldo)} />
          </p>
          {data?.harga && (
            <p>
              Harga Modal Rata-rata ·{" "}
              {b.satuan
                .map((s) =>
                  data.modal == null
                    ? "—/" + s.nama
                    : formatRupiah(data.modal * s.faktor) + "/" + s.nama,
                )
                .join(" · ")}
            </p>
          )}
        </div>
      </Card>
      {galat ? (
        <p role="alert">{galat}</p>
      ) : !data ? (
        <p role="status">Memuat pergerakan…</p>
      ) : (
        <>
          <Card className={kartu}>
            <h2 className="font-semibold">Pergerakan Stok</h2>
            <Tabel
              kolom={[
                "Tanggal",
                "Gerakan",
                "Perubahan",
                "Stok Setelah",
                "Dokumen",
              ]}
              baris={data.kartu.map((k) => ({
                id: String(k.urutan_simpan),
                sel: [
                  tanggalTabel(k.tanggal),
                  (k.jenis_mutasi === "void" ? "Void · " : "") +
                    (k.kolom_daftar === "Telat Input"
                      ? "Penyesuaian telat input"
                      : k.kolom_daftar),
                  angka(k.perubahan),
                  angka(k.stok_setelah),
                  link(k.dokumen_id),
                ],
              }))}
            />
          </Card>
          {data.harga && b.jenis === "bahan" && (
            <Card className={kartu}>
              <h2 className="font-semibold">Riwayat Harga Beli</h2>
              <Tabel
                kolom={[
                  "Tanggal",
                  "Harga faktur",
                  "Modal sesudah",
                  "Status",
                  "Dokumen",
                ]}
                baris={data.riwayat.map((r) => ({
                  id: String(r.id),
                  sel: [
                    tanggalTabel(r.tanggal),
                    formatRupiah(r.harga_faktur_per_dasar ?? 0),
                    formatRupiah(r.harga_modal_sesudah ?? 0),
                    r.void ? "Void" : "Final",
                    link(r.faktur_id),
                  ],
                }))}
              />
            </Card>
          )}
        </>
      )}
    </section>
  );
}
export default function Page() {
  const [mulai, dari] = useState(() => pilihanCepat(hariIni())["Bulan Ini"][0]),
    [akhir, sampai] = useState(() => pilihanCepat(hariIni())["Bulan Ini"][1]);
  const [cari, setCari] = useState(""),
    [jenis, setJenis] = useState<string[]>([]),
    [kategori, setKategori] = useState<string[]>([]),
    [status, setStatus] = useState<string[]>([]);
  const [detailId, setDetailId] = useState(""),
    [balik, setBalik] = useState(false),
    [pilih, setPilih] = useState(kolom.filter((k) => !rincian[k]));
  const items = useMuat(katalog),
    rekap = useMuat(
      useCallback(async () => {
        return periode(mulai || "0001-01-01", akhir || "9999-12-31");
      }, [mulai, akhir]),
    );
  useEffect(() => {
    function sync() {
      setDetailId(new URLSearchParams(location.search).get("stok") || "");
    }
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  function buka(id: string) {
    history.pushState(
      null,
      "",
      location.pathname + (id ? "?stok=" + encodeURIComponent(id) : ""),
    );
    setDetailId(id);
  }
  if (detailId) {
    const detail = items.data?.find((b) => b.id === detailId);
    return detail ? (
      <Detail b={detail} kembali={() => buka("")} />
    ) : (
      <section>
        <Kembali
          href="/central-kitchen/daftar-stok/"
          asal="Daftar Stok"
          buka={() => buka("")}
        />
        <p role="status">
          {items.galat ||
            (items.data ? "Barang tidak ditemukan." : "Memuat stok…")}
        </p>
      </section>
    );
  }
  const totals = new Map(rekap.data?.map((r) => [r.item_id, r]));
  const cols = kolom.filter(
    (k) => pilih.includes(k) || pilih.some((x) => rincian[x] === k),
  );
  const rows = (items.data ?? []).flatMap((b) => {
    const r = totals.get(b.id),
      st = statusBarang(b, r?.saldo_akhir ?? 0);
    if (
      !(b.nama + " " + b.sku).toLowerCase().includes(cari.toLowerCase()) ||
      (jenis.length && !jenis.includes(labelJenis[b.jenis])) ||
      (kategori.length && !kategori.includes(b.kategori)) ||
      (status.length && !status.includes(st))
    )
      return [];
    const sel = [
      <span key="nama" className="block max-w-48 whitespace-normal wrap-anywhere">
        {b.nama}
      </span>,
      labelJenis[b.jenis],
      b.kategori,
      b.dasar,
      b.min == null ? "—" : angka(b.min),
      angka(r?.awal ?? 0),
      angka(r?.masuk ?? 0),
      angka(r?.masuk ?? 0),
      angka(0),
      angka(r?.keluar ?? 0),
      angka(0),
      angka(r?.keluar ?? 0),
      angka(0),
      angka(r?.selisih_opname ?? 0),
      angka(r?.selisih_hitung ?? 0),
      angka(r?.telat_input ?? 0),
      angka(r?.saldo_akhir ?? 0),
      <LabelStatus key="status" nilai={st} />,
      <Button
        key="aksi"
        variant="ghost"
        size="icon"
        className="size-8"
        aria-label={"Lihat stok " + b.nama}
        title={"Lihat stok " + b.nama}
        onClick={() => buka(b.id)}
      >
        <Eye />
      </Button>,
    ];
    return [{ id: b.id, sel: sel.filter((_, i) => cols.includes(kolom[i])) }];
  });
  const minus = [...totals.values()].filter((r) => r.saldo_akhir < 0).length;
  const grup = cols.some((k) => rincian[k])
    ? {
        Masuk: "Masuk",
        Keluar: "Keluar",
        "Selisih Opname": "Selisih Opname",
        ...rincian,
      }
    : undefined;
  return (
    <section className={daftarLayout}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className={judul}>Daftar Stok</h1>
          <p className="text-muted-foreground">
            Pergerakan barang · {ringkas([mulai, akhir])}
          </p>
        </div>
        <Button asChild>
          <Link href="/central-kitchen/faktur-pembelian/">
            <Plus />
            Buka faktur
          </Link>
        </Button>
      </header>
      <div
        role="toolbar"
        aria-label="Pencarian dan filter stok"
        className={toolbar}
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <Input
            aria-label="Cari barang"
            placeholder="Cari barang…"
            className="h-8 w-40 lg:w-56"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
          <FilterTanggal
            nilai={[mulai, akhir]}
            ubah={(a, b) => {
              dari(a);
              sampai(b);
            }}
          />
          <ProductFilter
            label="Jenis"
            values={Object.values(labelJenis)}
            selected={jenis}
            onChange={setJenis}
          />
          <ProductFilter
            label="Kategori"
            values={[...new Set(items.data?.map((b) => b.kategori))]}
            selected={kategori}
            onChange={setKategori}
          />
          <ProductFilter
            label="Status"
            badgeStok
            values={["Normal", "Menipis", "Minus"]}
            selected={status}
            onChange={setStatus}
          />
          {(cari || jenis.length + kategori.length + status.length > 0) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setCari("");
                setJenis([]);
                setKategori([]);
                setStatus([]);
              }}
            >
              Reset
            </Button>
          )}
        </div>
        <ProductFilter
          columns
          label="Kolom"
          values={kolom.filter((k) => k !== "Nama Barang" && k !== "Aksi")}
          selected={pilih}
          onChange={(v) => setPilih(["Nama Barang", "Aksi", ...v])}
        />
      </div>
      {minus > 0 && (
        <p className="text-sm text-muted-foreground">{angka(minus)} stok minus</p>
      )}
      {items.galat || rekap.galat ? (
        <p role="alert">{items.galat || rekap.galat}</p>
      ) : !items.data || !rekap.data ? (
        <p role="status">Memuat stok…</p>
      ) : (
        <Tabel
          key={[cari, jenis, kategori, status, mulai, akhir, balik].join("|")}
          nama="Daftar Stok"
          urut={() => setBalik(!balik)}
          grup={grup}
          kolomAngka={kolomAngka}
          kolom={cols}
          baris={balik ? rows.reverse() : rows}
        />
      )}
    </section>
  );
}
