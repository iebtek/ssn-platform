"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import { ChevronDown, Eye, Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { formatNumber as angka, formatRupiah } from "../_bersama/isian";
import {
  hariIni,
  katalog,
  periode,
  rincianStok,
  statusBarang,
  type Barang,
} from "./data";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
} from "../../gaya/b/_ui/popover";
import { Card } from "../../gaya/b/_ui/card";
import { ProductFilter } from "../daftar-stok/filter";
import {
  Aksi,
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
  "Keluar",
  "Terbuang",
  "Selisih Opname",
  "Selisih Hitung",
  "Telat Input",
  "Akhir",
  "Status",
  "Aksi",
];
const rincian = ["Faktur", "Terbuang", "Selisih Hitung", "Telat Input"];
function Detail({ b, kembali }: { b: Barang; kembali: () => void }) {
  const { data, galat } = useMuat(useCallback(() => rincianStok(b.id), [b.id]));
  function link(id: string) {
    const d = data?.dok.get(id);
    return d ? (
      <a
        className="inline-flex items-center gap-2 underline"
        href={d.href}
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
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className={judul}>Detail Stok</h1>
          <p className="text-muted-foreground">{b.nama}</p>
        </div>
        <Button variant="outline" onClick={kembali}>
          Kembali
        </Button>
      </header>
      <Card className={kartu}>
        <h2 className="text-base font-semibold">Informasi stok</h2>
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
  const [mulai, dari] = useState(() => hariIni().slice(0, 7) + "-01"),
    [akhir, sampai] = useState(hariIni);
  const [cari, setCari] = useState(""),
    [jenis, setJenis] = useState<string[]>([]),
    [kategori, setKategori] = useState<string[]>([]),
    [status, setStatus] = useState<string[]>([]);
  const [detail, buka] = useState<Barang>(),
    [balik, setBalik] = useState(false),
    [pilih, setPilih] = useState(kolom.filter((k) => !rincian.includes(k)));
  const items = useMuat(katalog),
    rekap = useMuat(
      useCallback(async () => {
        if (!mulai || !akhir || mulai > akhir)
          throw Error("Periksa urutan tanggal.");
        return periode(mulai, akhir);
      }, [mulai, akhir]),
    );
  if (detail) return <Detail b={detail} kembali={() => buka(undefined)} />;
  const totals = new Map(rekap.data?.map((r) => [r.item_id, r]));
  const cols = kolom.filter((k) => pilih.includes(k));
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
      b.nama,
      labelJenis[b.jenis],
      b.kategori,
      b.dasar,
      b.min == null ? "—" : angka(b.min),
      angka(r?.awal ?? 0),
      angka(r?.masuk ?? 0),
      angka(r?.masuk ?? 0),
      angka(r?.keluar ?? 0),
      angka(r?.keluar ?? 0),
      angka(r?.selisih_opname ?? 0),
      angka(r?.selisih_hitung ?? 0),
      angka(r?.telat_input ?? 0),
      angka(r?.saldo_akhir ?? 0),
      <LabelStatus key="status" nilai={st} />,
      <Aksi key="aksi" nama={b.nama} label="Lihat stok" buka={() => buka(b)} />,
    ];
    return [{ id: b.id, sel: sel.filter((_, i) => cols.includes(kolom[i])) }];
  });
  const minus = [...totals.values()].filter((r) => r.saldo_akhir < 0).length;
  const grup = rincian.some((k) => cols.includes(k))
    ? {
        Masuk: "Masuk",
        Faktur: "Masuk",
        Keluar: "Keluar",
        Terbuang: "Keluar",
        "Selisih Opname": "Selisih Opname",
        "Selisih Hitung": "Selisih Opname",
        "Telat Input": "Selisih Opname",
      }
    : undefined;
  return (
    <section className={daftarLayout}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className={judul}>Daftar Stok</h1>
          <Popover>
            <PopoverTrigger
              className="inline-flex items-center gap-1 text-muted-foreground hover:underline"
              title="Atur periode dan jenis barang"
            >
              Pergerakan barang ·{" "}
              {mulai && akhir && mulai.slice(0, 7) === akhir.slice(0, 7)
                ? new Intl.DateTimeFormat("id-ID", {
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  }).format(new Date(akhir + "T00:00:00Z"))
                : "Pilih periode"}
              <ChevronDown className="size-3" />
            </PopoverTrigger>
            <PopoverContent align="start">
              <PopoverTitle>Periode dan jenis barang</PopoverTitle>
              <label>
                Dari tanggal
                <Input
                  aria-label="Dari tanggal"
                  type="date"
                  value={mulai}
                  onChange={(e) => dari(e.target.value)}
                />
              </label>
              <label>
                Sampai tanggal
                <Input
                  aria-label="Sampai tanggal"
                  type="date"
                  value={akhir}
                  onChange={(e) => sampai(e.target.value)}
                />
              </label>
              <ProductFilter
                label="Jenis"
                values={Object.values(labelJenis)}
                selected={jenis}
                onChange={setJenis}
              />
            </PopoverContent>
          </Popover>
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
        <p className="text-sm text-muted-foreground">{minus} stok minus</p>
      )}
      {items.galat || rekap.galat ? (
        <p role="alert">{items.galat || rekap.galat}</p>
      ) : !items.data || !rekap.data ? (
        <p role="status">Memuat stok…</p>
      ) : (
        <Tabel
          key={[cari, jenis, kategori, status, mulai, akhir, balik].join("|")}
          nama="Daftar Stok"
          beku
          urut={() => setBalik(!balik)}
          grup={grup}
          kolom={cols}
          baris={balik ? rows.reverse() : rows}
        />
      )}
    </section>
  );
}
