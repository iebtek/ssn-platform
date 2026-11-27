"use client";
import { useCallback, useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import {
  formatNumber as angka,
  formatRupiah,
  kelasPilih,
} from "../_bersama/isian";
import {
  hariIni,
  katalog,
  periode,
  rincianStok,
  statusBarang,
  type Barang,
} from "./data";
import { Tabel, kartu, judul, useMuat } from "./tampilan";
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
    <section className="grid min-w-0 gap-4">
      <div className={kartu}>
        <Button variant="outline" onClick={kembali}>
          Kembali
        </Button>
        <h1 className={judul}>Detail Stok</h1>
        <h2 className="font-semibold">{b.nama}</h2>
        <p>
          {b.sku} · {b.jenis} · {b.kategori}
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
          Min · {b.min ?? "—"} · {statusBarang(b, b.saldo)}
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
      {galat ? (
        <p role="alert">{galat}</p>
      ) : !data ? (
        <p role="status">Memuat pergerakan…</p>
      ) : (
        <>
          <div className={kartu}>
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
                  k.tanggal,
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
          </div>
          {data.harga && b.jenis === "bahan" && (
            <div className={kartu}>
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
                    r.tanggal,
                    formatRupiah(r.harga_faktur_per_dasar ?? 0),
                    formatRupiah(r.harga_modal_sesudah ?? 0),
                    r.void ? "Void" : "Final",
                    link(r.faktur_id),
                  ],
                }))}
              />
            </div>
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
    [jenis, setJenis] = useState(""),
    [kategori, setKategori] = useState(""),
    [status, setStatus] = useState("");
  const [detail, buka] = useState<Barang>(),
    [panel, toggle] = useState(false),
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
  const kelompok = [
    ["Barang", kolom.slice(0, 6)],
    ["Masuk", kolom.slice(6, 8)],
    ["Keluar", kolom.slice(8, 10)],
    ["Selisih Opname", kolom.slice(10, 13)],
    ["Hasil", kolom.slice(13)],
  ] as const;
  const rows = (items.data ?? []).flatMap((b) => {
    const r = totals.get(b.id),
      st = statusBarang(b, r?.saldo_akhir ?? 0);
    if (
      !(b.nama + " " + b.sku).toLowerCase().includes(cari.toLowerCase()) ||
      (jenis && b.jenis !== jenis) ||
      (kategori && b.kategori !== kategori) ||
      (status && st !== status)
    )
      return [];
    const sel = [
      b.nama,
      b.jenis,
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
      st,
      <Button
        key="detail"
        variant="ghost"
        aria-label={"Detail stok " + b.nama}
        onClick={() => buka(b)}
      >
        <Eye />
      </Button>,
    ];
    return [{ id: b.id, sel: sel.filter((_, i) => cols.includes(kolom[i])) }];
  });
  return (
    <section className={kartu}>
      <h1 className={judul}>Daftar Stok</h1>
      <div className="flex flex-wrap items-end gap-3">
        <label>
          Cari barang
          <Input value={cari} onChange={(e) => setCari(e.target.value)} />
        </label>
        <label>
          Dari tanggal
          <Input
            type="date"
            value={mulai}
            onChange={(e) => dari(e.target.value)}
          />
        </label>
        <label>
          Sampai tanggal
          <Input
            type="date"
            value={akhir}
            onChange={(e) => sampai(e.target.value)}
          />
        </label>
        {(
          [
            ["Jenis", jenis, setJenis, ["bahan", "produk"]],
            [
              "Kategori",
              kategori,
              setKategori,
              [...new Set(items.data?.map((b) => b.kategori))],
            ],
            ["Status", status, setStatus, ["Normal", "Menipis", "Minus"]],
          ] as const
        ).map(([label, value, set, opts]) => (
          <label key={label} className="grid">
            {label}
            <select
              className={kelasPilih}
              value={value}
              onChange={(e) => set(e.target.value)}
            >
              <option value="">Semua</option>
              {opts.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ))}
        <Button
          variant="outline"
          aria-expanded={panel}
          onClick={() => toggle(!panel)}
        >
          Kolom
        </Button>
      </div>
      {panel && (
        <fieldset className="flex flex-wrap gap-3 rounded-md border p-3">
          <legend>Pilih kolom</legend>
          {kolom.map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                disabled={k === "Nama Barang" || k === "Aksi"}
                checked={pilih.includes(k)}
                onChange={(e) =>
                  setPilih(
                    e.target.checked
                      ? [...pilih, k]
                      : pilih.filter((x) => x !== k),
                  )
                }
              />{" "}
              {k}
            </label>
          ))}
        </fieldset>
      )}
      {items.galat || rekap.galat ? (
        <p role="alert">{items.galat || rekap.galat}</p>
      ) : !items.data || !rekap.data ? (
        <p role="status">Memuat stok…</p>
      ) : (
        <>
          <p>
            {[...totals.values()].filter((r) => r.saldo_akhir < 0).length} stok
            minus
          </p>
          <Tabel
            beku
            grup={
              rincian.some((k) => cols.includes(k))
                ? kelompok
                    .map(([nama, ks]) => ({
                      nama,
                      n: ks.filter((k) => cols.includes(k)).length,
                    }))
                    .filter((g) => g.n)
                : undefined
            }
            kolom={cols}
            baris={rows}
          />
        </>
      )}
    </section>
  );
}
