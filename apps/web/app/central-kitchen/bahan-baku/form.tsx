"use client";

import { Switch } from "@ssn/ui/components/switch";
import { BilahAksi } from "../_bersama/bilah-aksi";
import { AngkaBilah } from "../_bersama/angka-bilah";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { AturKategori, PilihanKategori, type Kategori } from "../_bersama/atur-kategori";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { LockKeyhole, Plus, Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { Status as LencanaStatus } from "../_bersama/status";
import { latarIsian } from "../_bersama/kartu-catatan";
import { Field, FieldDescription, FieldLabel } from "../../gaya/b/_ui/field";
import { Card } from "../../gaya/b/_ui/card";
import { formHalaman } from "../_bersama/kelas-tabel";
import { Button } from "@ssn/ui/components/button";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { db, jalankanCK, pesanGalatCK } from "@ssn/db";
import { formatUangP3 } from "./uang";
import {
  galat,
  KembaliInduk,
  PesanInduk,
  periksaForm,
  Sakelar,
  identitas,
  Isian,
  kartu,
  nilai,
  StatusInduk,
  type Status,
} from "../_bersama/induk";
import type { Bahan } from "./data";
import { Angka } from "./angka";
import { maksNama, panjangNama, pesanBatasNama } from "./batas-nama";
import { Frekuensi } from "./jadwal";

const kosong = () => ({
  key: crypto.randomUUID(),
  nama: "",
  sku: "",
  faktor: "1",
  harga: "",
  status: "aktif" as Status,
});
type ArgumenKategori = {
  ck_kategori_daftar: { jenis: "bahan" };
  ck_kategori_tambah: { nama: string; jenis: "bahan" };
  ck_kategori_ubah: { id: string; nama: string };
  ck_kategori_hapus: { id: string };
};

async function kategoriRpc<N extends keyof ArgumenKategori>(nama: N, argumen: ArgumenKategori[N]) {
  const rpc = db().rpc(nama as never, argumen as never) as unknown as PromiseLike<{
    data: Kategori[] | null;
    error: { code: string; message: string } | null;
  }>;
  const { data, error } = await rpc;
  if (error) throw Error(error.code === "P0001" ? error.message : pesanGalatCK(error));
  return data;
}

export function FormBahan({
  bahan,
  kategori,
  harga,
  bolehUbahHarga,
  kembali,
  galatDaftar,
  segarkanKategori,
  tandaTersedia,
  bolehHapus,
  hapusSibuk,
  mintaHapus,
}: {
  bahan: Bahan | null;
  kategori: { id: string; nama: string }[];
  harga: boolean;
  bolehUbahHarga: boolean;
  kembali: (simpan: boolean) => void;
  galatDaftar?: ReactNode;
  segarkanKategori: () => void;
  tandaTersedia: boolean;
  bolehHapus?: boolean;
  hapusSibuk?: boolean;
  mintaHapus?: () => void;
}) {
  const petunjukNama = useId();
  const tandaOutlet = useId();
  const [bisaDijual, setBisaDijual] = useState(bahan?.bisa_dijual ?? false);
  const [aktif, setAktif] = useState(bahan?.status !== "nonaktif");
  const [nama, setNama] = useState(bahan?.nama ?? "");
  const jumlahKarakter = panjangNama(nama);
  const namaKepanjangan = jumlahKarakter > maksNama && nama.trim() !== bahan?.nama;
  const [units, setUnits] = useState(() =>
    bahan ? bahan.satuan.map((s) => ({ ...s, key: crypto.randomUUID() })) : [kosong()],
  );
  const [min, setMin] = useState(String(bahan?.min_stok ?? 0));
  const [kat, setKat] = useState(bahan?.kategori_id ?? ""),
    [monitor, setMonitor] = useState(bahan?.monitor ?? false);
  const [error, setError] = useState(""),
    [sibuk, setSibuk] = useState(false);
  const [aturKategori, setAturKategori] = useState(false);
  const [kategoriTerkini, setKategoriTerkini] = useState<Kategori[]>();
  const [galatKategori, setGalatKategori] = useState("");
  const [kategoriBerubah, setKategoriBerubah] = useState(false);
  const daftarKategori = kategoriTerkini ?? kategori;

  async function muatKategori() {
    setGalatKategori("");
    try {
      const daftar = await kategoriRpc("ck_kategori_daftar", { jenis: "bahan" });
      if (!daftar) throw Error("Daftar kategori belum terbaca.");
      setKategoriTerkini(daftar);
      setKat((lama) => daftar.some((k) => k.id === lama) ? lama : "");
    } catch (e) {
      setGalatKategori(galat(e));
    }
  }

  async function mutasiKategori<N extends Exclude<keyof ArgumenKategori, "ck_kategori_daftar">>(
    nama: N, argumen: ArgumenKategori[N],
  ) {
    await kategoriRpc(nama, argumen);
    window.dispatchEvent(new Event("ssn:mutasi-ck"));
    setKategoriBerubah(true);
    await muatKategori();
  }

  function ubah(idx: number, k: "nama" | "sku" | "faktor" | "harga", v: string) {
    setUnits((prev) => prev.map((s, i) => (i === idx ? { ...s, [k]: v } : s)));
  }
  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sibuk || hapusSibuk) return;
    const masalah = periksaForm(e.currentTarget);
    if (masalah) {
      setError(masalah);
      return;
    }
    if (namaKepanjangan) {
      setError(pesanBatasNama);
      e.currentTarget.querySelector<HTMLInputElement>("[name=nama]")?.focus();
      return;
    }
    const f = new FormData(e.currentTarget);
    if (!nilai(f, "sku")) {
      setError("SKU bahan wajib diisi.");
      return;
    }
    setSibuk(true);
    setError("");
    try {
      await jalankanCK("ck_simpan_bahan", {
        id: bahan?.id,
        nama: nilai(f, "nama"),
        sku: nilai(f, "sku"),
        status: nilai(f, "status") as Status,
        kategori_id: kat || undefined,
        min_stok: min === "" && !monitor ? (bahan?.min_stok ?? 0) : Number(min),
        monitor,
        bisa_dijual: tandaTersedia ? bisaDijual : undefined,
        frekuensi_opname: JSON.parse(nilai(f, "jadwal")),
        satuan: units.map((s) => ({
          satuan: s.nama.trim(),
          sku: s.sku.trim() || null,
          konversi_ke_dasar: Number(s.faktor),
          harga_beli: harga && bolehUbahHarga && s.harga !== "" ? Number(s.harga) : undefined,
          status: s.status,
        })),
      });
      kembali(true);
    } catch (e) {
      setError(e instanceof Error && e.cause && typeof e.cause === "object" && "message" in e.cause && e.cause.message === pesanBatasNama ? pesanBatasNama : galat(e));
    } finally {
      setSibuk(false);
    }
  }
  return (
    <section className={formHalaman}>
      <KepalaDetail judul="Bahan Baku" status={aktif ? "Aktif" : "Nonaktif"}
        identitas={bahan ? bahan.sku + " · " + bahan.nama : "Data baru"}
        kembali={<KembaliInduk judul="Bahan Baku" kembali={() => kembali(false)} />} />
      {galatDaftar}
      {error && <PesanInduk gagal>{error}</PesanInduk>}
      <form noValidate onSubmit={simpan} className="flex flex-1 flex-col gap-4">
        <Card className={kartu}>
          <h2 className="text-base font-semibold">{bahan ? "Ubah" : "Buat"} bahan baku</h2>
          <div className={identitas}>
            <div className="min-w-0 space-y-1">
              <Isian label="Nama bahan">
                <Input name="nama" value={nama} required onChange={(e) => setNama(e.target.value)}
                  aria-invalid={namaKepanjangan} aria-describedby={petunjukNama} />
              </Isian>
              <p id={petunjukNama} className="text-sm text-muted-foreground">
                {jumlahKarakter}/{maksNama}{namaKepanjangan && " · " + pesanBatasNama}
              </p>
            </div>
            <Isian label="SKU bahan">
              <Input name="sku" defaultValue={bahan?.sku} required />
            </Isian>
            <Isian label="Kategori">
              <PilihanKategori
                nilai={kat}
                daftar={daftarKategori}
                pilih={setKat}
                atur={() => {
                  setAturKategori(true);
                  void muatKategori();
                }}
              />
            </Isian>
            <StatusInduk nilai={bahan?.status} onUbah={setAktif} />
          </div>
          <Field>
            <FieldLabel htmlFor={tandaOutlet}>
              <Switch id={tandaOutlet} checked={bisaDijual} disabled={!tandaTersedia}
                aria-describedby={tandaOutlet + "-info"} onCheckedChange={setBisaDijual} />
              Bisa dijual ke Outlet
            </FieldLabel>
            <FieldDescription id={tandaOutlet + "-info"}>
              {tandaTersedia ? "Muncul di Harga Produk dan Penjualan ke Outlet." : "Tanda ini belum tersedia di database."}
            </FieldDescription>
          </Field>
        </Card>
        <Card className={kartu}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Satuan bahan</h2>
            {units.length < 3 && (
              <Button
                variant="outline"
                type="button"
                onClick={() => setUnits([...units, { ...kosong(), faktor: "" }])}
              >
                <Plus className="size-4" aria-hidden="true" />
                Tambah satuan
              </Button>
            )}
          </div>
          <div className="min-w-0 overflow-hidden rounded-lg border">
            <Table aria-label="Satuan bahan" className="bg-background [&_input]:text-ellipsis">
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead scope="col" className="sticky left-0 z-10 w-full bg-muted">
                    Nama Satuan
                  </TableHead>
                  <TableHead scope="col" angka>
                    Konversi ke {units[0]?.nama || "dasar"}
                  </TableHead>
                  <TableHead scope="col">SKU Satuan</TableHead>
                  {harga && (
                    <>
                      <TableHead scope="col" angka>Harga Beli (Rp)</TableHead>
                      <TableHead scope="col" angka>Harga Modal (Rp)</TableHead>
                    </>
                  )}
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col"><span className="sr-only">Aksi</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {units.map((s, i) => {
                  const dasar = i === 0;
                  const hargaTerkunci = !bolehUbahHarga && s.harga !== "";
                  const konversi = "Konversi ke " + (units[0]?.nama || "dasar");
                  const modal = bahan?.modal != null && s.faktor
                    ? formatUangP3(bahan.modal * Number(s.faktor), dasar)
                    : "—";
                  return (
                    <TableRow key={s.key} aria-label={dasar ? "Satuan dasar" : "Satuan " + (i + 1)}
                      className={dasar ? "bg-muted" : undefined}>
                      <TableCell className={"sticky left-0 z-10 min-w-40 " + (dasar ? "bg-muted" : "bg-background")}>
                        <div className="relative max-w-90">
                          <label htmlFor={s.key + "-nama"} className="sr-only">Nama satuan</label>
                          <Input
                            id={s.key + "-nama"}
                            className={(dasar ? "pr-22 text-ellipsis " : "text-ellipsis ") + latarIsian}
                            required
                            disabled={!!bahan && dasar || hargaTerkunci}
                            title={s.nama}
                            value={s.nama}
                            onChange={(e) => ubah(i, "nama", e.target.value)}
                          />
                          {dasar && (
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 whitespace-nowrap text-xs text-muted-foreground">
                              · satuan dasar
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell angka className="min-w-28 [&_input]:text-right">
                        <label htmlFor={s.key + "-faktor"} className="sr-only">{konversi}</label>
                        <Angka
                          id={s.key + "-faktor"}
                          wajib
                          positif
                          disabled={dasar}
                          value={s.faktor}
                          ubah={(v) => ubah(i, "faktor", v)}
                        />
                      </TableCell>
                      <TableCell className="min-w-28">
                        <label htmlFor={s.key + "-sku"} className="sr-only">SKU satuan</label>
                        <Input id={s.key + "-sku"} className={latarIsian} placeholder="Opsional"
                          title={s.sku} value={s.sku} onChange={(e) => ubah(i, "sku", e.target.value)} />
                      </TableCell>
                      {harga && (
                        <>
                          <TableCell angka className="min-w-28 [&_input]:text-right [&_input]:placeholder:text-muted-foreground">
                            {bolehUbahHarga ? <>
                              <label htmlFor={s.key + "-harga"} className="sr-only">Harga beli</label>
                              <Angka id={s.key + "-harga"} uang placeholder="0" value={s.harga}
                                ubah={(v) => ubah(i, "harga", v)} />
                            </> : <TeksSel>{s.harga === "" ? "—" : formatUangP3(Number(s.harga))}</TeksSel>}
                          </TableCell>
                          <TableCell angka>
                            <div className="flex h-9 items-center justify-end tabular-nums">
                              <TeksSel>{modal}</TeksSel>
                            </div>
                          </TableCell>
                        </>
                      )}
                      <TableCell><LencanaStatus nilai={s.status === "aktif" ? "Aktif" : "Nonaktif"} /></TableCell>
                      <TableCell className="text-right">
                        {dasar || hargaTerkunci ? (
                          <span
                            role="img"
                            aria-label={dasar ? "Satuan dasar tidak bisa dihapus" : "Satuan dengan harga beli tidak bisa dihapus"}
                            title={dasar ? "Satuan dasar tidak bisa dihapus" : "Satuan dengan harga beli tidak bisa dihapus"}
                            className="inline-flex size-9 items-center justify-center text-muted-foreground"
                          >
                            <LockKeyhole className="size-4" aria-hidden="true" />
                          </span>
                        ) : (
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="invoice-remove"
                            aria-label={"Hapus satuan " + (i + 1)}
                            title={s.nama ? "Hapus " + s.nama : "Hapus satuan " + (i + 1)}
                            onClick={() => setUnits((lama) => lama.filter((item) => item.key !== s.key))}
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
        <Card className={kartu}>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:gap-x-8">
            <h2 className="text-base font-semibold sm:self-center">Persediaan</h2>
            <div className="flex items-center gap-3 sm:block sm:space-y-2">
              <p className="text-sm leading-snug font-medium">Monitor</p>
              <Sakelar label="Monitor" aktif={monitor} ubah={setMonitor} />
            </div>
            {monitor && (
              <div className="min-w-40 [&_input]:w-40">
                <Isian label={"Stok minimum (" + (units[0]?.nama || "satuan dasar") + ")"}>
                  <Angka value={min} ubah={setMin} wajib desimal={3} />
                </Isian>
              </div>
            )}
            <div hidden={!monitor}>
              <Frekuensi tersimpan={bahan?.frekuensi_opname} />
            </div>
          </div>
        </Card>
        <BilahAksi ringkasan={<AngkaBilah label="Jumlah satuan" nilai={units.length} />}
          sekunder={[
            bahan && bolehHapus && { aksi: "hapus", label: "Hapus", merusak: true, jalankan: () => mintaHapus?.(), disabled: sibuk || hapusSibuk },
            { aksi: "batal", label: "Batal", jalankan: () => kembali(false), disabled: sibuk },
          ]}
          utama={<TombolAksi aksi="simpan" utama disabled={sibuk}>Simpan</TombolAksi>} />
      </form>
      {aturKategori && <AturKategori jenis="bahan" data={kategoriTerkini}
        gagalMuat={galatKategori} muat={() => void muatKategori()}
        tutup={() => {
          setAturKategori(false);
          if (kategoriBerubah) segarkanKategori();
          setKategoriBerubah(false);
        }}
        tambah={(nama) => mutasiKategori("ck_kategori_tambah", { nama, jenis: "bahan" })}
        ubah={(id, nama) => mutasiKategori("ck_kategori_ubah", { id, nama })}
        hapus={(id) => mutasiKategori("ck_kategori_hapus", { id })}
      />}
    </section>
  );
}
