"use client";
import { BilahFilter } from "../_bersama/bilah-filter";
import Link from "next/link";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { TeksSel } from "../_bersama/tabel-dasar";
import { GalatMuat, GarisMemuat, KerangkaMuat } from "../_bersama/muat";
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
import { RentangTanggal, pilihanCepatTanggal, ringkasRentang } from "../_bersama/rentang-tanggal";
import { grupKolom, kolomBiasa, MenuKolom, namaGrup } from "./kolom";
import { Card } from "../../gaya/b/_ui/card";
import { ProductFilter } from "../daftar-stok/filter";
import {
  Kembali,
  angka,
  LabelStatus,
  formLayout,
  daftarLayout,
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
const kolomAngka = kolom.slice(kolom.indexOf("Min"), kolom.indexOf("Status"));
const tanggalInputWIB = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", day: "2-digit", month: "2-digit", year: "numeric",
});
function Detail({ b, kembali }: { b: Barang; kembali: () => void }) {
  const { data, galat, muat } = useMuat(useCallback(() => rincianStok(b.id), [b.id]));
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
      <KepalaDetail judul="Detail Stok" status={statusBarang(b, b.saldo)}
        identitas={b.nama + " · " + b.sku}
        kembali={<Kembali href="/central-kitchen/daftar-stok/" asal="Daftar Stok" buka={kembali} />} />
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
        <GalatMuat galat={galat} coba={muat} />
      ) : !data ? (
        <KerangkaMuat kolom={["Tanggal", "Gerakan", "Perubahan", "Stok Setelah", "Dokumen"]} />
      ) : (
        <>
          <Card className={kartu}>
            <h2 className="font-semibold">Pergerakan Stok</h2>
            <Tabel
              pagerAktif={false}
              kolom={[
                "Tanggal",
                "Gerakan",
                "Perubahan",
                "Stok Setelah",
                "Dokumen",
              ]}
              baris={data.kartu.map((k) => {
                const telat = k.kolom_daftar === "Telat Input";
                const tanggal = data.dok.get(k.dokumen_id)?.tanggal;
                const input = data.inputDokumen.get(k.dokumen_id + "/" + k.jenis_mutasi) ?? k.dibuat_pada;
                return {
                  id: String(k.urutan_simpan),
                  sel: [
                    tanggalTabel(k.tanggal),
                    telat ? (
                      <div key="telat">
                        Penyesuaian telat input{k.jenis_mutasi === "void" && " · Void"}
                        {tanggal && <span className="block text-xs text-muted-foreground">
                          <span className="block whitespace-nowrap md:inline">
                            <abbr title="Tanggal dokumen" className="no-underline">Dok.</abbr>{" "}
                            {tanggalTabel(tanggal)}
                          </span>
                          <span className="hidden md:inline">{" · "}</span>
                          <span className="block whitespace-nowrap md:inline">
                            Input {tanggalInputWIB.format(new Date(input))}
                          </span>
                        </span>}
                      </div>
                    ) : (k.jenis_mutasi === "void" ? "Void · " : "") + k.kolom_daftar,
                    angka(k.perubahan),
                    angka(k.stok_setelah),
                    link(k.dokumen_id),
                  ],
                };
              })}
            />
          </Card>
          {data.harga && b.jenis === "bahan" && (
            <Card className={kartu}>
              <h2 className="font-semibold">Riwayat Harga Beli</h2>
              <Tabel
                kolomAngka={["Harga faktur", "Modal sesudah"]}
                pagerAktif={false}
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
                    <LabelStatus key="status" nilai={r.void ? "Void" : "Final"} />,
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
  const [mulai, dari] = useState(() => pilihanCepatTanggal(hariIni())["Bulan Ini"][0]),
    [akhir, sampai] = useState(() => pilihanCepatTanggal(hariIni())["Bulan Ini"][1]);
  const [cari, setCari] = useState(""),
    [jenis, setJenis] = useState<string[]>([]),
    [kategori, setKategori] = useState<string[]>([]),
    [status, setStatus] = useState<string[]>([]);
  const [detailId, setDetailId] = useState(""),
    [balik, setBalik] = useState(false),
    [pilih, setPilih] = useState(kolomBiasa),
    [rincian, setRincian] = useState<string[]>([]);
  const items = useMuat(katalog, "stok:katalog"),
    rekap = useMuat(
      useCallback(async () => {
        return periode(mulai || "0001-01-01", akhir || "9999-12-31");
      }, [mulai, akhir]),
      "stok:rekap:" + mulai + "/" + akhir,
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
      <div className="relative">
        {items.menyegarkan && <GarisMemuat />}
        <Detail b={detail} kembali={() => buka("")} />
      </div>
    ) : (
      <section>
        <Kembali
          href="/central-kitchen/daftar-stok/"
          asal="Daftar Stok"
          buka={() => buka("")}
        />
        {items.galat ? <GalatMuat galat={items.galat} coba={items.muat} /> : items.data ? (
          <p role="status">Barang tidak ditemukan.</p>
        ) : <KerangkaMuat kolom={["Tanggal", "Gerakan", "Dokumen", "Stok Setelah"]} />}
      </section>
    );
  }
  const totals = new Map(rekap.data?.map((r) => [r.item_id, r]));
  const cols = kolom.filter((k) =>
    k === "Nama Barang" || k === "Aksi" || namaGrup.includes(k) ||
    pilih.includes(k) || rincian.includes(grupKolom[k]),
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
      <TeksSel key="nama" className="block w-36 md:w-auto md:min-w-36 md:max-w-48">{b.nama}</TeksSel>,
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
  return (
    <section className={"relative " + daftarLayout}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className={judul}>Daftar Stok</h1>
          <p className="text-muted-foreground">
            Pergerakan barang · {ringkasRentang([mulai, akhir])}
          </p>
        </div>
        <Button asChild>
          <Link href="/central-kitchen/faktur-pembelian/">
            <Plus />
            Buka faktur
          </Link>
        </Button>
      </header>
      <BilahFilter
        label="Pencarian dan filter stok"
        cari={
          <Input
            aria-label="Cari barang"
            placeholder="Cari barang…"
            className="h-8 w-40 max-w-full lg:w-56"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
        }
        filter={
          <>
            <RentangTanggal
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
          </>
        }
        kolom={
          <MenuKolom
            kolom={pilih}
            rincian={rincian}
            ubahKolom={setPilih}
            ubahRincian={setRincian}
          />
        }
      />
      {minus > 0 && (
        <p className="text-sm text-muted-foreground">{angka(minus)} stok minus</p>
      )}
      {items.data && rekap.data && (items.menyegarkan || rekap.menyegarkan) && <GarisMemuat />}
      {items.galat || rekap.galat ? (
        <GalatMuat galat={items.galat || rekap.galat!} coba={() => {
          if (items.galat) items.muat();
          if (rekap.galat) rekap.muat();
        }} />
      ) : !items.data || !rekap.data ? (
        <KerangkaMuat kolom={cols} />
      ) : (
        <Tabel
          periode={mulai + "/" + akhir}
          key={[cari, jenis, kategori, status, mulai, akhir, balik].join("|")}
          nama="Daftar Stok"
          urut={() => setBalik(!balik)}
          rapat
          grup={grupKolom}
          rincianAktif={rincian}
          toggleGrup={(g) => setRincian((lama) =>
            lama.includes(g) ? lama.filter((k) => k !== g) : [...lama, g],
          )}
          kolomAngka={kolomAngka}
          kolom={cols}
          baris={balik ? rows.reverse() : rows}
        />
      )}
    </section>
  );
}
