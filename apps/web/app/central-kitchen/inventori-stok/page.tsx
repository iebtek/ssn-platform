"use client";
import { BilahFilter } from "../_bersama/bilah-filter";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { TeksSel } from "../_bersama/tabel-dasar";
import { GalatMuat, GarisMemuat, KerangkaMuat } from "../_bersama/muat";
import { useCallback, useState, useEffect } from "react";
import { Eye } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { formatRupiah } from "../_bersama/isian";
import {
  kunciRekap,
  periodeAwal,
  katalog,
  periode,
  rincianStok,
  statusBarang,
  type Barang,
} from "./data";
import { RentangTanggal } from "../_bersama/rentang-tanggal";
import { grupKolom, kolomBiasa, MenuKolom, namaGrup } from "./kolom";
import { Card } from "../../gaya/b/_ui/card";
import { ProductFilter as FilterStatus } from "../_bersama/filter";
import { ProductFilter } from "./filter";
import {
  Kembali,
  angka,
  LabelStatus,
  formLayout,
  daftarLayout,
  tanggalTabel,
  Tabel,
  StokSekarang,
  kartu,
  judul,
  useMuat,
  type BarisStok,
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
  const { data, galat, muat } = useMuat(useCallback(() => rincianStok(b.id, b.jenis), [b.id, b.jenis]));
  const konversi = b.satuan.filter((s) => s.nama !== b.dasar).sort((a, b) => a.faktor - b.faktor);
  const modal = (faktor: number, satuan: string) =>
    (data?.modal == null ? "—" : formatRupiah(data.modal * faktor, faktor === 1)) + " / " + satuan;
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
        kembali={<Kembali href="/central-kitchen/inventori-stok/" asal="Inventori Stok" buka={kembali} />} />
      <Card className={kartu} role="region" aria-label="Informasi stok">
        <h2 className="text-base font-semibold">Informasi stok</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm md:grid-cols-3">
          <StokSekarang saldo={b.saldo} dasar={b.dasar} min={b.min} />
          {data?.harga && (
            <div className="min-w-0">
              <dt className="text-muted-foreground">Harga modal rata-rata</dt>
              <dd className="wrap-anywhere font-semibold tabular-nums">{modal(1, b.dasar)}</dd>
              {konversi.map((s) => <dd key={s.nama} className="wrap-anywhere font-medium text-muted-foreground tabular-nums">
                {modal(s.faktor, s.nama)}
              </dd>)}
            </div>
          )}
        </dl>
        <hr className="border-border" />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm md:grid-cols-3">
          {[["SKU", b.sku], ["Jenis", labelJenis[b.jenis]], ["Kategori", b.kategori], ["Satuan dasar", b.dasar]].map(([label, nilai]) => (
            <div key={label} className="min-w-0">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="wrap-anywhere font-semibold">{nilai || "—"}</dd>
            </div>
          ))}
          <div className="col-span-2 min-w-0">
            <dt className="text-muted-foreground">Konversi satuan</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {konversi.length ? konversi.map((s) => (
                <span key={s.nama} className="max-w-full wrap-anywhere rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                  1 {s.nama} = {angka(s.faktor)} {b.dasar}
                </span>
              )) : "—"}
            </dd>
          </div>
        </dl>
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
              kolomAngka={["Perubahan", "Stok Setelah"]}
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
                    formatRupiah(r.harga_faktur_per_dasar ?? 0, true),
                    formatRupiah(r.harga_modal_sesudah ?? 0, true),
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
  const [mulai, dari] = useState(() => periodeAwal()[0]),
    [akhir, sampai] = useState(() => periodeAwal()[1]);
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
      kunciRekap(mulai, akhir),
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
          href="/central-kitchen/inventori-stok/"
          asal="Inventori Stok"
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
  const kata = cari.toLowerCase();
  const cocokNama = (b: Barang) => (b.nama + " " + b.sku).toLowerCase().includes(kata);
  const cocokFilter = (b: Barang) => (!jenis.length || jenis.includes(labelJenis[b.jenis])) &&
    (!kategori.length || kategori.includes(b.kategori));
  const cocokStatus = (st: string) => !status.length || status.includes(st);
  const barang = items.data ?? [];
  const anakPerInduk = new Map<string, Barang[]>();
  const ids = new Set(barang.map((b) => b.id));
  for (const b of barang) {
    if (!b.indukId || !ids.has(b.indukId)) continue;
    const anak = anakPerInduk.get(b.indukId) ?? [];
    anak.push(b);
    anakPerInduk.set(b.indukId, anak);
  }
  const statusBiasa = (b: Barang) => statusBarang(b, totals.get(b.id)?.saldo_akhir ?? 0);
  const statusFilter: string[] = [];
  function buatBaris(b: Barang, kemasan?: string, jumlahVarian = 0): BarisStok {
    const r = totals.get(b.id);
    const saldo = r?.saldo_akhir ?? 0;
    const st = statusBarang(b, saldo);
    const sel = [
      jumlahVarian ? <>
        <span title={b.nama} className="md:block md:max-w-36 md:truncate">{b.nama}</span>
        <span title={"Produk · " + b.kategori + " · " + jumlahVarian + " varian"}
          className="ml-2 text-xs font-normal text-muted-foreground md:ml-0 md:block md:max-w-36 md:truncate">
          <span className="hidden md:inline">Produk · {b.kategori} · </span>{jumlahVarian} varian
        </span>
      </> : kemasan ? (
        <div className="min-w-0 leading-tight">
          <span className="flex max-w-32 items-center gap-1 max-md:text-[13px] md:max-w-none" title={kemasan}>
            <span className="truncate">{kemasan}</span>
          </span>
        </div>
      ) : <TeksSel key="nama" className="block w-36 md:w-auto md:min-w-36 md:max-w-48">{b.nama}</TeksSel>,
      labelJenis[b.jenis],
      jumlahVarian || kemasan ? <TeksSel key="kategori" className="md:max-w-20">{b.kategori}</TeksSel> : b.kategori,
      kemasan ? <TeksSel key="satuan" className="md:max-w-16">{b.dasar}</TeksSel> : b.dasar,
      b.min == null ? "—" : angka(b.min),
      angka(r?.awal ?? 0),
      angka(r?.masuk ?? 0),
      angka(r?.faktur ?? r?.masuk ?? 0),
      angka(r?.hasil_produksi ?? 0),
      angka(r?.keluar ?? 0),
      angka(r?.terjual ?? 0),
      angka(r?.terbuang ?? r?.keluar ?? 0),
      angka(r?.pakai_produksi ?? 0),
      angka(r?.selisih_opname ?? 0),
      angka(r?.selisih_hitung ?? 0),
      angka(r?.telat_input ?? 0),
      angka(saldo),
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
    return { id: b.id, sel: sel.filter((_, i) => cols.includes(kolom[i])) };
  }
  const rows = barang.flatMap((b): { nama: string; baris: BarisStok[] }[] => {
    if ((b.indukId && ids.has(b.indukId)) || !cocokFilter(b)) return [];
    const varian = anakPerInduk.get(b.id) ?? [];
    const cocokInduk = cocokNama(b);
    const cocokAnak = varian.filter((v) => cocokInduk || cocokNama(v));
    if (cocokInduk || cocokAnak.length) statusFilter.push(statusBiasa(b));
    statusFilter.push(...cocokAnak.map(statusBiasa));
    const anak = cocokAnak.filter((v) => cocokStatus(statusBiasa(v)));
    const induk = buatBaris(b, undefined, varian.length);
    if (anak.length) return [{ nama: b.nama, baris: anak.map((v) => ({
      ...buatBaris(v, v.kemasan ?? v.nama), kelompok: { id: b.id, induk },
    })) }];
    return cocokInduk && cocokStatus(statusBiasa(b))
      ? [{ nama: b.nama, baris: [{ ...induk, induk: varian.length > 0 }] }] : [];
  });
  rows.sort((a, b) => balik ? b.nama.localeCompare(a.nama, "id") : a.nama.localeCompare(b.nama, "id"));
  const minus = [...totals.values()].filter((r) => r.saldo_akhir < 0).length;
  return (
    <section className={"relative " + daftarLayout}>
      <header>
        <h1 className={judul}>Inventori Stok</h1>
        <p className="text-muted-foreground">Pergerakan barang</p>
      </header>
      <BilahFilter
        label="Pencarian dan filter stok"
        cari={
          <Input
            aria-label="Cari barang"
            placeholder="Cari barang…"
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
              values={[...new Set(barang.map((b) => b.kategori))]}
              selected={kategori}
              onChange={setKategori}
            />
            <FilterStatus
              label="Status"
              statusBaris={statusFilter}
              tampilkanStatusTunggal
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
          nama="Inventori Stok"
          urut={() => setBalik(!balik)}
          rapat
          grup={grupKolom}
          rincianAktif={rincian}
          toggleGrup={(g) => setRincian((lama) =>
            lama.includes(g) ? lama.filter((k) => k !== g) : [...lama, g],
          )}
          kolomAngka={kolomAngka}
          kolom={cols}
          baris={rows.flatMap(({ baris }) => baris)}
        />
      )}
    </section>
  );
}
