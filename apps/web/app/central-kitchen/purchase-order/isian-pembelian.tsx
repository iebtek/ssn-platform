"use client";

import { AngkaBilah } from "../_bersama/angka-bilah";
import { formatRupiah } from "../_bersama/format-rupiah";
import { DialogHapus, DialogVoid } from "../_bersama/dialog-konfirmasi";
import { LabelBarangHP, paddingKartuBarangHP } from "../_bersama/kartu-barang-hp";
import { SatuanTersimpan } from "../_bersama/isian";
import { InfoTelatInput } from "../_bersama/info-telat-input";

import Link from "next/link";
import { Fragment, useEffectEvent, useEffect, useState } from "react";
import { formatNumber, invoiceSubtotal, parseNonNegativeNumber, penerimaanSatuan } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { BilahAksi } from "../_bersama/bilah-aksi";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { InputAngka } from "../_bersama/input-angka";
import { Card } from "../../gaya/b/_ui/card";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { FieldGroup, FieldSet } from "../../gaya/b/_ui/field";
import { Pilihan, pilihanSatuan } from "../_bersama/pilihan";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel, kolomNamaBarang } from "../_bersama/tabel-dasar";
import { ArrowLeft, ReceiptText, ShoppingBasket, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogCancel, AlertDialogAction } from "@ssn/ui/components/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../../gaya/b/_ui/dialog";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { gulirTabel } from "./daftar";

import { daftarPO as ambilPO, hargaAwalPO, isiPenerimaan, type Baris } from "./data";
import { Cetak } from "./cetak";
import "./isian.css";
import { LampiranWhatsApp, tanggalPesanWA } from "../_bersama/kirim-wa";
import { ProductFilter } from "./filter";
import { ProgresNota } from "../faktur-pembelian/progres-nota";
import { KonfirmasiTambahan } from "../faktur-pembelian/barang-luar-po";

type ChoiceProps = {
  id: string;
  labelId?: string;
  value: string;
  onChange: (value: string) => void;
  values: { name: string; value: string }[];
  disabled: boolean;
  placeholder: string;
  readOnly?: boolean;
  triggerClassName?: string;
};

function Choice({
  id,
  labelId,
  value,
  onChange,
  values,
  disabled,
  placeholder,
  readOnly,
  triggerClassName,
}: ChoiceProps) {
  if (readOnly)
    return (
      <Input
        id={id}
        aria-labelledby={labelId}
        disabled
        value={values.find((v) => v.value === value)?.name ?? ""}
      />
    );
  return (
    <Pilihan id={id} labelledBy={labelId} value={value} ubah={onChange} disabled={disabled}
      placeholder={placeholder} className={triggerClassName}
      opsi={values.map((item) => ({ label: item.name, value: item.value }))} />
  );
}

const kolomBahan = kolomNamaBarang + " max-sm:w-auto max-sm:min-w-0 max-sm:max-w-none lg:w-auto lg:max-w-none";

const angka = parseNonNegativeNumber;
function uang(teks: string) {
  if (teks.startsWith("−")) return "−Rp" + teks.slice(1);
  return teks ? "Rp" + teks : "";
}
function subtotal(b: Baris) {
  if (b.nilaiTersimpan !== undefined) return b.nilaiTersimpan;
  return b.nominal !== undefined ? Math.round(angka(b.nominal) ?? 0) : invoiceSubtotal(b.jumlah, b.harga);
}

import { alamatCekHarga } from "../faktur-pembelian/data-nota";
import { FotoNota } from "../faktur-pembelian/foto-nota";
import { DialogBayar } from "../../head-office/pembayaran-supplier/dialog-bayar";
import { KartuLunas } from "../../head-office/pembayaran-supplier/kartu-lunas";
import { LencanaPembayaran, LencanaTanpaNota } from "../faktur-pembelian/lencana-pembayaran";
import { PanelPengambilanFaktur } from "../faktur-pembelian/pengambilan";
import type { IsianPembelianProps } from "./pembelian";

export default function IsianPembelian({
    alasan, asalPO, baca, barangAktif, baris, batal, batalEdit, buatFaktur, kirimWA, bolehBayar, setelahBayar, cekHarga, tambahFotoNota, hapusFotoNota, pilihTanpaNota, notaAktif, kelolaPembelian, memprosesFoto,
    bolehKonfirmasiTambahan, segarkanFaktur,
    cari, daftarPO, dariPO, data, dialog, dok, dokAksi, faktur, galatRincian,
    field, galat, halamanBarang, hapusDok, hasilCari, id, infoTelat,
    judul, katalogIsian, kategori, kembali, kembaliKe, kerja, kirim,
    labelKembali, layar, lokasiGalat, memuatBarangPO, menungguRincian, masterCetak, namaSupplier, pemasok, penerimaan, petunjuk,
    barangNonaktif, barisNonaktif,
    pengambilan, pilihBahan, pilihPO, pilihSumber, pilihan, poPilihan, rows, semuaTerpilih,
    rowsAksi, setAlasan, setCari, setDialog, setGalat, setKategori, setLayar, setPesan,
    setPilihan, setPoPilihan, setRows, setVersiPemilih, siapkanFinal, sibuk, simpanBarang,
    sumber, statusPilihanPO, tindakan, total, ubah, ulangPilihanPO, umpan, voidDok,
}: IsianPembelianProps) {
  const selesaiCetakDaftar = useEffectEvent(() => setDialog(""));
  useEffect(() => {
    if (layar !== "daftar" || dialog !== "cetak") return;
    const selesai = () => selesaiCetakDaftar();
    window.addEventListener("afterprint", selesai, { once: true });
    return () => window.removeEventListener("afterprint", selesai);
  }, [layar, dialog]);
  const [bayar, setBayar] = useState(false);
  const siapBayar = baca && faktur && dok.status === "Diterima" && dok.statusBayar === "siap_bayar" && bolehBayar;
  const cek = baca && faktur && dok.status === "Diterima" && kelolaPembelian &&
    (dok.statusBayar === "perlu_cek" || dok.statusBayar === "siap_bayar");
  const cetakSekunder = tindakan.includes("faktur") || (faktur && dok.status === "Diterima" &&
    (dok.statusBayar === "siap_bayar" || dok.statusBayar === "perlu_cek" || dok.statusBayar === "lunas"));
  return (
    <>
      {layar !== "daftar" && data && (
        <>
          <KepalaDetail judul={judul} status={dok.status} statusTambahan={baca && faktur && dok.status === "Diterima" && dok.statusBayar && <span role="region" aria-label="Pembayaran faktur"><LencanaPembayaran nilai={dok.statusBayar} /></span>} identitas={dok.nomor || nomorOtomatis} kembali={
          <Link
            className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            href={kembaliKe}
            onClick={(e) => {
              if (sibuk) {
                e.preventDefault();
                return;
              }
              if (id === null && !asalPO && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                kembali();
              }
            }}
          >
            <ArrowLeft size={14} />
            {labelKembali}
          </Link>
          } />
          {umpan}
          {baca && faktur && dok.statusBayar === "lunas" && <KartuLunas key={dok.id} id={dok.id} supplier={namaSupplier(dok.supplier)} />}
          <div className="flex flex-1 flex-col gap-4">
            <Card className="p4-kartu-isian bg-sidebar p-4 md:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 id="info-dok" className="text-base font-semibold">
                  Informasi Dokumen
                </h2>
              </div>
              <FieldSet disabled={sibuk && !baca} aria-labelledby="info-dok">
                <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {faktur &&
                    field(
                      "Sumber",
                      "sumber",
                      <Choice
                        id="sumber"
                        readOnly={baca}
                        value={pilihPO ? "po" : "manual"}
                        onChange={(v) => pilihSumber(v === "po")}
                        values={[
                          { name: "Tanpa PO", value: "manual" },
                          { name: "Dari PO", value: "po" },
                        ]}
                        disabled={sibuk}
                        placeholder="Pilih sumber"
                      />,
                    )}
                  {faktur &&
                    pilihPO &&
                    field(
                      "Purchase Order",
                      "sumber-po",
                      <>
                        <Choice
                          id="sumber-po"
                          readOnly={baca}
                          value={dok.po}
                          onChange={sumber}
                          values={(baca ? poPilihan.filter((d) => d.id === dok.po) : daftarPO).map((d) => ({
                            value: d.id,
                            name: d.nomor,
                          }))}
                          disabled={sibuk || statusPilihanPO !== "siap"}
                          placeholder={statusPilihanPO === "memuat" ? "Memuat pilihan PO…" : "Pilih PO final"}
                        />
                        {!baca && statusPilihanPO === "gagal" && (
                          <Button variant="outline" size="sm" onClick={ulangPilihanPO}>Coba lagi memuat PO</Button>
                        )}
                        {!baca && statusPilihanPO === "siap" && !daftarPO.length && <p>Belum ada PO final. Simpan final PO dulu.</p>}
                      </>,
                    )}
                  {field(
                    "Supplier",
                    "supplier",
                    <Choice
                      readOnly={baca}
                      id="supplier"
                      value={dok.supplier}
                      onChange={(supplier) => ubah({ supplier })}
                      values={
                        baca
                          ? [{ name: pemasok?.nama ?? "—", value: dok.supplier }]
                          : data.supplier
                              .filter((s) => s.aktif || s.id === dok.supplier)
                              .map((s) => ({ name: s.nama, value: s.id }))
                      }
                      disabled={sibuk || baca || pilihPO}
                      placeholder="Pilih supplier"
                    />,
                  )}
                  {field(
                    "Tanggal",
                    "tanggal",
                    <PilihTanggal id="tanggal" disabled={baca} nilai={dok.tanggal}
                      ubah={(tanggal) => ubah({ tanggal })} />,
                  )}
                  {field(
                    "Nomor dokumen",
                    "nomor",
                    <Input id="nomor" disabled value={dok.nomor} placeholder="Otomatis saat disimpan" />,
                  )}
                  {faktur &&
                    field(
                      "No. Faktur Supplier",
                      "nomor-supplier",
                      <>
                        <Input
                          id="nomor-supplier"
                          maxLength={50}
                          disabled={baca}
                          value={baca ? dok.nomorSupplier || "—" : dok.nomorSupplier}
                          aria-describedby={baca ? undefined : "nomor-supplier-petunjuk"}
                          onChange={(e) => ubah({ nomorSupplier: e.target.value })}
                        />
                        {!baca && (
                          <p id="nomor-supplier-petunjuk" className="text-sm text-muted-foreground">
                            Boleh dikosongkan
                          </p>
                        )}
                      </>,
                    )}
                </FieldGroup>
              </FieldSet>
              {faktur && baca && (
                <dl aria-label="Detail supplier" className="grid gap-2 md:grid-cols-3">
                  {[
                    ["Alamat", pemasok?.alamat],
                    ["Kota", pemasok?.kota],
                    ["Telepon", pemasok?.telepon],
                  ].map(([label, nilai]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="wrap-break-word">{nilai?.trim() || "—"}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {faktur && <>
                {!baca && <fieldset className="grid gap-2">
                  <legend className="font-medium">Nota supplier <span className="text-destructive">*</span></legend>
                  <div role="radiogroup" aria-label="Nota supplier" className="flex gap-2">
                    {([{ tanpa: false, label: "Ada nota", Ikon: ReceiptText }, { tanpa: true, label: "Tidak ada nota", Ikon: ShoppingBasket }]).map(({ tanpa, label, Ikon }) => (
                      <label key={label} className="relative inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg border bg-card px-2 text-sm font-medium sm:gap-2 sm:px-3 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:opacity-50">
                        <input type="radio" name="nota-supplier" className="peer absolute inset-0 size-full cursor-pointer opacity-0" disabled={sibuk}
                          checked={tanpa === (dok.alasanTanpaNota != null)} onChange={() => pilihTanpaNota(tanpa)} />
                        <span aria-hidden className="size-4 shrink-0 rounded-full border border-muted-foreground peer-checked:border-[5px] peer-checked:border-primary" />
                        <Ikon aria-hidden className="size-4 shrink-0" />{label}
                      </label>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">Pilih Tidak ada nota hanya bila supplier memang tidak memberi nota, mis. belanja sayur di pasar.</p>
                </fieldset>}
                <div className={(dok.alasanTanpaNota != null ? "grid gap-4 md:grid-cols-2" : "grid gap-2") +
                  (baca ? "" : " rounded-lg border bg-muted p-3")}>
                  {dok.alasanTanpaNota != null && (baca ? <p className="text-sm">Alasan tidak ada nota · {dok.alasanTanpaNota}</p>
                    : field("Alasan tidak ada nota", "alasan-tanpa-nota", <Textarea id="alasan-tanpa-nota" aria-label="Alasan tidak ada nota" rows={3}
                      className="field-sizing-fixed min-h-0 bg-background dark:bg-background"
                      value={dok.alasanTanpaNota} disabled={sibuk} onChange={(e) => ubah({ alasanTanpaNota: e.target.value })}
                      placeholder="Contoh: pedagang tidak memberi nota" required />, true))}
                  <div className="grid gap-2">
                    <FotoNota foto={dok.fotoNota ?? []} baca={baca} dariPO={pilihPO} sibuk={sibuk} memproses={memprosesFoto}
                      barang={dok.alasanTanpaNota != null} tambah={tambahFotoNota} hapus={hapusFotoNota} />
                    {!baca && galat && lokasiGalat === "foto-nota" && <p className="text-sm text-destructive">{galat}</p>}
                  </div>
                </div>
                {baca && dok.status !== "Void" && dok.statusBayar && (
                  <div className="flex flex-wrap items-center gap-2">
                    {dok.alasanTanpaNota != null && <LencanaTanpaNota />}
                    {dok.alasanBayar && <span className="text-sm">{dok.alasanBayar}</span>}
                    {kelolaPembelian && dok.statusBayar === "menunggu_baca" &&
                      <Link className="text-sm text-[color-mix(in_srgb,var(--primary)_65%,var(--foreground))] underline-offset-4 hover:underline" href={alamatCekHarga(dok.id)}>Cek harga</Link>}
                  </div>
                )}
                {baca && dok.status !== "Void" && dok.statusBayar === "menunggu_baca" &&
                  <ProgresNota key={dok.id} id={dok.id} foto={dok.fotoNota?.length ?? 0} />}
                {baca && dok.status === "Diterima" && dok.statusBayar === "perlu_cek" && dok.po &&
                  <KonfirmasiTambahan key={dok.id} id={dok.id} boleh={bolehKonfirmasiTambahan} diperbarui={segarkanFaktur} />}
              </>}
              {dok.alasan && <p>Alasan Void · {dok.alasan}</p>}
            </Card>
            {faktur && <>
              <PanelPengambilanFaktur pengambilan={pengambilan} sibuk={sibuk} bolehKonfirmasi={dok.status === "Diterima"}
                sukses={() => setPesan("Konfirmasi pengambilan tersimpan.")} />
              {pengambilan.dialogBatal}
            </>}
            <Card className="p4-kartu-isian min-w-0 bg-sidebar p-4 md:p-6">
              <div className={"flex flex-wrap items-center justify-between gap-2" + (faktur && !baca ? " min-h-8" : "")}>
                <h2 className="text-base font-semibold">{faktur ? "Barang Diterima" : "Barang Dipesan"}</h2>
                {!baca && !pilihPO && (
                  <TombolAksi
                    aksi="tambah"
                    className="justify-self-start"
                    disabled={sibuk}
                    onClick={() => {
                      setPilihan(rows.map((b) => b.bahan));
                      setCari("");
                      setKategori([]);
                      setVersiPemilih((v) => v + 1);
                      setDialog("barang");
                    }}
                  >
                    Atur Barang
                  </TombolAksi>
                )}
                {memuatBarangPO && rows.length > 0 && <p role="status" className="text-sm text-muted-foreground">Memuat barang PO…</p>}
              </div>
              {!baca && !pilihPO && notaAktif && (
                <p role="status" className="rounded-lg border bg-card p-3 text-sm">
                  {notaAktif.hasil ? "Nota terbaca · " + rows.filter((b) => b.dariNota).length + " dari " + rows.length + " baris diisi otomatis"
                    : "Nota belum terbaca. Isi harga secara manual."}
                  {notaAktif.contoh && <strong> · Contoh</strong>}
                </p>
              )}
              {!rows.length && <p role={memuatBarangPO ? "status" : undefined}>
                {memuatBarangPO ? "Memuat barang PO…" : galat && lokasiGalat === "barang" ? galat : "Belum ada barang."}
              </p>}
              {rows.length > 0 && (
                <div
                  onScrollCapture={gulirTabel}
                  className="p4-beku kartu-barang-hp min-w-0 overflow-hidden rounded-lg border bg-background"
                >
                  <Table
                    aria-label={faktur ? "Penerimaan Faktur" : "Barang Dipesan"}
                    role="table"
                    tabIndex={0}
                    className={paddingKartuBarangHP + " w-full focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&_td]:align-top lg:[&_th:not(:first-child)]:w-px"}
                  >
                    <TableHeader role="rowgroup" className="bg-muted max-sm:sr-only">
                      <TableRow role="row">
                        <TableHead role="columnheader" scope="col" className={kolomBahan}>
                          Bahan
                        </TableHead>
                        <TableHead role="columnheader" scope="col" angka>
                          {faktur ? "Diterima" : "Jumlah"}
                        </TableHead>
                        <TableHead role="columnheader" scope="col">Satuan</TableHead>
                        {dariPO && (
                          <TableHead role="columnheader" scope="col" angka>
                            Sisa
                          </TableHead>
                        )}
                        {data.izin && (
                          <TableHead role="columnheader" scope="col" angka>
                            {faktur ? "Harga Beli (Rp)" : "Harga Satuan (Rp)"}
                          </TableHead>
                        )}
                        {data.izin && (
                          <TableHead role="columnheader" scope="col" angka>
                            {faktur ? "Total (Rp)" : "Subtotal (Rp)"}
                          </TableHead>
                        )}
                        {!baca && (!dariPO || barisNonaktif) && (
                          <TableHead role="columnheader" scope="col" className="sr-only">
                            Aksi
                          </TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody role="rowgroup">
                      {halamanBarang.baris.map((b) => {
                        const i = rows.indexOf(b);
                        const item = katalogIsian!.bahan.find((x) => x.id === b.bahan);
                        const nama = item?.nama ?? b.namaPO ?? "Bahan terhapus";
                        const nonaktif = !baca && barangNonaktif(b);
                        const units = katalogIsian!.satuan.filter((s) => s.bahan_id === b.bahan);
                        const dasar = b.satuanDasar ?? units.find((s) => s.urutan === 1)?.satuan ?? b.satuan;
                        const faktor = baca || dariPO ? b.faktor
                          : units.find((s) => s.satuan === b.satuan)?.konversi_ke_dasar ?? b.faktor;
                        const lengkap = dariPO && (b.laluDasar ?? 0) >= (b.dipesanDasar ?? 0);
                        const terkunci = baca || sibuk || lengkap || nonaktif;
                        const hargaTerkunci = terkunci || (dariPO && dok.alasanTanpaNota == null);
                        const berlebih = !baca && dariPO && !!penerimaan.lines[i]?.error;
                        const sisa =
                          dok.status === "Void"
                            ? Math.max(0, (b.dipesanDasar ?? 0) - (b.laluDasar ?? 0))
                            : (penerimaan.lines[i]?.remaining ?? 0);
                        const harga =
                          b.nominal !== undefined && angka(b.jumlah)
                            ? formatNumber((angka(b.nominal) ?? 0) / angka(b.jumlah)!)
                            : b.harga;
                        const hargaDasarPO = b.hargaPO == null || !b.faktorPO ? null : b.hargaPO / b.faktorPO;
                        const konversi = isiPenerimaan(b);
                        const bedaPO = dariPO && (b.satuan !== b.satuanPO || b.isiSebenarnya);
                        const keterangan = dariPO
                          ? bedaPO
                            ? `Dipesan ${formatNumber(b.dipesanDasar ?? 0)} ${dasar}${data.izin && hargaDasarPO !== null ? " · PO " + formatRupiah(hargaDasarPO) + "/" + dasar : ""}`
                            : `Dipesan ${formatNumber(b.dipesan ?? 0)} · Sudah diterima ${formatNumber(b.lalu)}`
                          : !faktur && baca
                            ? `Sisa ${formatNumber(Math.max(0, (b.dipesan ?? 0) - b.lalu))} ${b.satuan}`
                            : "";
                        const tampilIsi = faktur && (baca ? !!b.isiSebenarnya : b.satuan !== dasar && !lengkap);
                        const perkiraan = formatNumber(penerimaanSatuan(angka(b.jumlah) ?? 0, faktor, null).jumlahDasar);
                        const isianIsi = (hp: boolean) => {
                          if (baca) return <p className="text-sm text-muted-foreground">Isi sebenarnya · {b.isiSebenarnya} {dasar}</p>;
                          const id = "isi-sebenarnya-" + i + (hp ? "-hp" : "");
                          const input = <InputAngka id={id} desimal={3}
                            className={(hp ? "w-full pl-28" : "w-24") + " text-right tabular-nums"}
                            disabled={terkunci} value={b.isiSebenarnya ?? ""}
                            aria-invalid={!!galat && lokasiGalat === "isi-sebenarnya-" + i}
                            ubah={(isiSebenarnya) => baris(b.bahan, { isiSebenarnya })} />;
                          return hp ? <div className="grid gap-1 text-sm">
                            <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
                              <span>Isi sebenarnya</span><span aria-hidden> · {dasar} (boleh dikosongkan)</span>
                            </label>
                            <div className="relative">
                              <span className="pointer-events-none absolute inset-y-0 left-2 flex max-w-28 items-center truncate text-xs text-muted-foreground"
                                title={"perkiraan " + perkiraan + " " + dasar}>perkiraan {perkiraan}</span>
                              {input}
                            </div>
                          </div> : <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted p-2 text-sm">
                            <label htmlFor={id} className="font-medium">Isi sebenarnya</label>
                            {input}
                            <span>{dasar}</span>
                            <span className="whitespace-normal text-xs text-muted-foreground">
                              perkiraan {perkiraan} {dasar} ({b.jumlah || "0"} {b.satuan} × {formatNumber(faktor)}) · boleh dikosongkan
                            </span>
                          </div>;
                        };
                        return (
                          <Fragment key={b.bahan}>
                          <TableRow role="row" key={b.bahan} data-testid="baris-barang"
                            className={nonaktif ? "bg-destructive/10" : undefined}>
                            <TableCell role="cell" className={kolomBahan}>
                              <LabelBarangHP>Bahan</LabelBarangHP>
                              {baca || dariPO ? (
                                <div className="flex h-9 min-w-0 flex-col justify-center">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <TeksSel className="block max-w-full leading-5 font-medium">{nama}</TeksSel>
                                    {bedaPO && <span className="ml-auto shrink-0 text-xs text-muted-foreground sm:hidden">
                                      Sisa {formatNumber(sisa)} {dasar}
                                    </span>}
                                  </div>
                                  {keterangan && (
                                    <TeksSel className="block max-w-full text-xs leading-4 text-muted-foreground">
                                      {keterangan}
                                    </TeksSel>
                                  )}
                                </div>
                              ) : (
                                <>
                                  <span id={"label-produk-" + i} className="sr-only">
                                    {faktur ? "Produk" : "Bahan"}
                                  </span>
                                  <Choice
                                    id={"material-" + i}
                                    labelId={"label-produk-" + i}
                                    value={b.bahan}
                                    placeholder="Pilih bahan"
                                    disabled={sibuk}
                                    triggerClassName="w-full"
                                    values={[
                                      { name: nama, value: b.bahan },
                                      ...katalogIsian!.bahan
                                        .filter((x) => x.aktif && !rows.some((r) => r.bahan === x.id))
                                        .map((x) => ({ name: x.nama, value: x.id })),
                                    ]}
                                    onChange={(id) => pilihBahan(b, id)}
                                  />
                                </>
                              )}
                              {nonaktif && <p className="whitespace-normal text-xs text-destructive">
                                Barang ini sudah tidak aktif. Hapus baris atau aktifkan barang di Bahan Baku.
                              </p>}
                            </TableCell>
                            <TableCell role="cell" angka className="min-w-28 max-sm:min-w-0 lg:min-w-0">
                              <LabelBarangHP>{faktur ? "Diterima" : "Jumlah"}</LabelBarangHP>
                              <div className="flex flex-wrap items-center justify-end gap-1 sm:w-28">
                                <InputAngka
                                  title={b.jumlah}
                                  id={"qty-" + i}
                                  aria-label={faktur ? "Diterima" : "Jumlah"}
                                  className="w-full text-right tabular-nums"
                                  disabled={terkunci}
                                  desimal={3}
                                  value={b.jumlah}
                                  aria-invalid={berlebih || (!!galat && lokasiGalat === "qty-" + i)}
                                  ubah={(nilai) => baris(b.bahan, { jumlah: nilai })}
                                />
                                {lengkap ? (
                                  <p className="text-right text-xs text-muted-foreground">Lengkap</p>
                                ) : b.satuan !== dasar && (
                                  <p className="min-w-0 max-w-full whitespace-normal text-right text-xs wrap-anywhere text-muted-foreground">
                                    = {formatNumber(konversi.jumlahDasar)} {dasar}
                                  </p>
                                )}
                                {berlebih && (
                                  <p className="basis-full whitespace-normal text-right text-xs text-destructive">
                                    Diterima melebihi sisa.
                                  </p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell role="cell" className="min-w-24 max-sm:min-w-0 max-sm:[&>span]:max-w-full lg:min-w-0">
                              <LabelBarangHP>Satuan</LabelBarangHP>
                              {baca ? <SatuanTersimpan nilai={b.satuan} /> : (
                                <>
                                  <span id={"label-unit-" + i} className="sr-only">
                                    Satuan
                                  </span>
                                  <Choice
                                    id={"unit-" + i}
                                    labelId={"label-unit-" + i}
                                    triggerClassName={pilihanSatuan + " max-sm:w-full"}
                                    value={b.satuan}
                                    disabled={terkunci}
                                    placeholder="Pilih satuan"
                                    values={[
                                      ...new Set([
                                        b.satuan,
                                        ...units.filter((s) => s.status === "aktif").map((s) => s.satuan!),
                                      ]),
                                    ].map((u) => ({ name: u, value: u }))}
                                    onChange={(v) => {
                                      const u = units.find((s) => s.satuan === v);
                                      if (!u) return;
                                      baris(b.bahan, {
                                        satuan: v,
                                        faktor: u.konversi_ke_dasar!,
                                        isiSebenarnya: undefined,
                                        hargaManual: false,
                                        nominal: undefined,
                                        ...(!dariPO ? { harga: faktur || u.harga_beli == null ? "" : formatNumber(u.harga_beli) } : {}),
                                      });
                                    }}
                                  />
                                </>
                              )}
                            </TableCell>
                            {tampilIsi && <TableCell role="cell" className="col-span-full sm:hidden">{isianIsi(true)}</TableCell>}
                            {dariPO && (
                              <TableCell role="cell" angka className={"min-w-24 max-sm:min-w-0 lg:min-w-0" + (bedaPO ? " max-sm:hidden!" : "")}>
                                <LabelBarangHP>Sisa</LabelBarangHP>
                                <Input
                                  aria-label="Sisa"
                                  disabled
                                  className="text-right tabular-nums lg:w-24"
                                  value={formatNumber(sisa)}
                                />
                                {dasar && <span className="text-xs text-muted-foreground">{dasar}</span>}
                              </TableCell>
                            )}
                            {data.izin && bedaPO && hargaTerkunci && <TableCell role="cell" className="col-span-full sm:hidden">
                              <span className="text-xs text-muted-foreground">
                                Harga beli {formatRupiah(b.hargaAsli ?? angka(harga) ?? 0)}/{b.satuan} · Total {formatRupiah(subtotal(b))}
                              </span>
                            </TableCell>}
                            {data.izin && (
                              <TableCell role="cell" angka className={"min-w-32 max-sm:min-w-0 lg:min-w-0" + (bedaPO && hargaTerkunci ? " max-sm:hidden!" : "")}>
                                <LabelBarangHP>{faktur ? "Harga Beli (Rp)" : "Harga Satuan (Rp)"}</LabelBarangHP>
                                <InputAngka
                                  id={"harga-" + i}
                                  aria-label={faktur ? "Harga Beli" : "Harga satuan"}
                                  className="text-right tabular-nums lg:w-28"
                                  disabled={hargaTerkunci}
                                  desimal={3} uang
                                  value={hargaTerkunci && harga ? formatRupiah(b.hargaAsli ?? angka(harga) ?? 0) : uang(harga)}
                                  ubah={(nilai) =>
                                    baris(b.bahan, {
                                      harga: nilai,
                                      nominal: undefined,
                                    })
                                  }
                                />
                                {bedaPO && hargaDasarPO !== null && (baca || b.hargaAsli === hargaAwalPO(b)) &&
                                  <span className="block whitespace-nowrap text-xs text-muted-foreground">
                                    = {formatRupiah(hargaDasarPO)} × {formatNumber(konversi.faktor)} {dasar}/{b.satuan}
                                  </span>}
                                {b.dariNota && !baca && <span className="text-xs text-muted-foreground">dari nota</span>}
                              </TableCell>
                            )}
                            {data.izin && (
                              <TableCell role="cell" angka className={"min-w-32 max-sm:min-w-0 lg:min-w-0" + (bedaPO && hargaTerkunci ? " max-sm:hidden!" : "")}>
                                <LabelBarangHP>{faktur ? "Total (Rp)" : "Subtotal (Rp)"}</LabelBarangHP>
                                {!faktur ? (
                                  <output aria-label="Subtotal" className="flex h-9 items-center justify-end tabular-nums lg:w-28">
                                    {formatRupiah(subtotal(b))}
                                  </output>
                                ) : (
                                  <InputAngka
                                    id={"nominal-" + i}
                                    aria-label="Total (Rp)"
                                    className="text-right tabular-nums lg:w-28"
                                    disabled={hargaTerkunci}
                                    desimal={3} uang
                                    value={
                                      baca
                                        ? formatRupiah(subtotal(b))
                                        : uang(b.nominal ?? (b.harga && formatNumber(subtotal(b))))
                                    }
                                    ubah={(nilai) =>
                                      baris(b.bahan, {
                                        nominal: nilai,
                                      })
                                    }
                                  />
                                )}
                              </TableCell>
                            )}
                            {!baca && (!dariPO || barisNonaktif) && (
                              <TableCell role="cell" className="max-sm:col-start-2 max-sm:text-right">
                                {(!dariPO || nonaktif) && <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8"
                                  disabled={sibuk}
                                  aria-label={"Hapus " + nama}
                                  onClick={() => setRows((lama) => lama.filter((r) => r.bahan !== b.bahan))}
                                >
                                  <Trash2 className="size-4 text-destructive" />
                                </Button>}
                              </TableCell>
                            )}
                          </TableRow>
                          {tampilIsi && <TableRow className="max-sm:hidden!">
                            <TableCell colSpan={3 + Number(dariPO) + (data.izin ? 2 : 0) + Number(!baca && (!dariPO || !!barisNonaktif))}
                              className="pt-0">{isianIsi(false)}</TableCell>
                          </TableRow>}
                          </Fragment>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
              {halamanBarang.paging}
            </Card>
            {(!baca || dok.catatan) && (
              <Card className="p4-kartu-isian bg-sidebar p-4 md:p-6">
                <h2 className="text-base font-semibold">
                  <label htmlFor="catatan">Catatan</label>
                </h2>
                <Textarea
                  id="catatan"
                  rows={4}
                  className="min-h-24 w-full"
                  disabled={baca || sibuk}
                  value={dok.catatan}
                  onChange={(e) => ubah({ catatan: e.target.value })}
                />
              </Card>
            )}
            <BilahAksi classNameAksi="[&_button]:transition-none"
              ringkasan={<AngkaBilah label={faktur ? baca && dok.statusBayar ? "Total bayar" : "Total faktur" : "Total pesanan"}
                nilai={data.izin ? formatRupiah(baca ? dok.total : total) : rows.length + " barang"} />}
              sekunder={!baca ? [
                !!dok.id && dok.status === "Draf" && { aksi: "hapus", label: "Hapus", merusak: true, disabled: sibuk, jalankan: () => setDialog("hapus") },
                { aksi: "batal", label: "Batal", disabled: sibuk, jalankan: batalEdit },
                { aksi: "draf", label: "Simpan Draf", disabled: sibuk || !!barisNonaktif, jalankan: () => kirim(true) },
              ] : [
                tindakan.includes("void") && { aksi: "void", label: "Void", merusak: true, disabled: sibuk || dok.sedangBacaNota, jalankan: () => {
                  setAlasan("");
                  setDialog("void");
                } },
                tindakan.includes("hapus") && { aksi: "hapus", label: "Hapus", merusak: true, disabled: sibuk, jalankan: () => setDialog("hapus") },
                tindakan.includes("ubah") && { aksi: "ubah", label: "Ubah", disabled: sibuk, jalankan: () => {
                  if (dok.po) {
                    void kerja(async () => {
                      setPoPilihan(await ambilPO());
                      setLayar("form");
                    });
                  } else setLayar("form");
                  setPesan("");
                  setGalat("");
                } },
                cek && dok.statusBayar !== "perlu_cek" && { aksi: "setujui", label: "Cek harga", prioritas: 1, disabled: sibuk, jalankan: cekHarga },
                tindakan.includes("cetak") && tindakan.includes("wa") && !faktur &&
                  { aksi: "wa", label: "Kirim ke WA", disabled: sibuk, jalankan: kirimWA },
                tindakan.includes("cetak") && cetakSekunder &&
                  { aksi: "cetak", label: "Cetak", disabled: sibuk || dok.sedangBacaNota, jalankan: () => setDialog("cetak") },
                dok.statusBayar === "lunas" && { aksi: "wa", label: "Kirim ke WA", disabled: sibuk, jalankan: kirimWA },
              ]}
              utama={!baca ? <TombolAksi aksi="simpan" utama disabled={sibuk || !!petunjuk} onClick={() => kirim(false)}>Simpan Final</TombolAksi>
                : tindakan.includes("final") ? <TombolAksi aksi="simpan" utama disabled={sibuk || !!petunjuk} onClick={() => siapkanFinal(dok, rows)}>Simpan Final</TombolAksi>
                : tindakan.includes("faktur") ? <TombolAksi aksi="faktur" utama disabled={sibuk} onClick={() => buatFaktur(dok, true)}>Buat Faktur Pembelian</TombolAksi>
                : siapBayar ? <TombolAksi aksi="bayar" utama disabled={sibuk} onClick={() => setBayar(true)}>Bayar</TombolAksi>
                : cek && dok.statusBayar === "perlu_cek" ? <TombolAksi aksi="setujui" utama disabled={sibuk} onClick={cekHarga}>Cek harga</TombolAksi>
                : tindakan.includes("cetak") && !cetakSekunder && <TombolAksi aksi="cetak" utama disabled={sibuk || dok.sedangBacaNota} onClick={() => setDialog("cetak")}>Cetak</TombolAksi>}
              ekor={(!baca || dok.status === "Draf") && petunjuk && <p className="text-sm md:col-span-2">{petunjuk}</p>} />
          </div>
          {bayar && siapBayar && <DialogBayar dokumen={[dok]} nama={namaSupplier(dok.supplier)} tutup={() => setBayar(false)}
            selesai={(pesan) => { setBayar(false); setelahBayar(pesan); }} />}
          {tindakan.includes("cetak") && baca && <Cetak faktur={faktur} dok={dok} data={katalogIsian!} baris={rows} />}
        </>
      )}
      {(dialog === "cetak" || dialog === "wa") && masterCetak && <Cetak faktur={faktur} dok={dokAksi} data={masterCetak} baris={rowsAksi} />}
      {dialog === "wa" && data && <LampiranWhatsApp tutup={() => setDialog("")} dokumen={{
        judul: "Kirim " + dokAksi.nomor + " ke WhatsApp",
        namaPenerima: namaSupplier(dokAksi.supplier),
        telepon: data.supplier.find((s) => s.id === dokAksi.supplier)?.telepon,
        pesan: "Halo " + namaSupplier(dokAksi.supplier) + ",\nberikut " + judul + " " + dokAksi.nomor +
          " tanggal " + tanggalPesanWA(dokAksi.tanggal) + " (" + rowsAksi.length + " barang" +
          (data.izin ? ", total " + formatRupiah(dokAksi.total) : "") + ").\n" +
          "Mohon dikonfirmasi. Terima kasih.\n— Snara Food Central Kitchen",
        berkas: dokAksi.nomor.replaceAll("/", "-") + ".pdf",
        tampilanCetak: faktur ? ".faktur-cetak" : ".po-cetak",
      }} />}
      <Dialog
        open={dialog === "barang" || dialog === "cetak"}
        onOpenChange={(o) => {
          if (!o) setDialog("");
        }}
      >
        <DialogContent className={dialog === "barang" ? "min-w-0 sm:max-w-3xl" : undefined}>
          <DialogHeader>
            <DialogTitle>
              {dialog === "barang"
                ? "Atur Barang"
                : (dialog === "cetak" ? "Cetak " : "Simpan ") + judul}
            </DialogTitle>
            <DialogDescription>
              {dialog === "barang"
                ? "Pilih bahan untuk dokumen ini."
                : dialog === "cetak"
                    ? "Cetak dokumen dalam ukuran A4?"
                    : judul + " akan disimpan dan tidak bisa diubah lagi. Lanjutkan?"}
            </DialogDescription>
          </DialogHeader>
          {dialog === "barang" && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  aria-label="Cari barang"
                  placeholder="Cari nama atau SKU"
                  className="w-44 sm:w-56"
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                />
                <ProductFilter
                  label="Kategori"
                  values={[...new Set(barangAktif.map((b) => b.kategori))].sort((a, b) =>
                    a.localeCompare(b, "id"),
                  )}
                  selected={kategori}
                  onChange={setKategori}
                />
              </div>
              <div
                onScrollCapture={gulirTabel}
                className="p4-beku p4-picker min-w-0 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[40dvh]"
              >
                <Table aria-label="Pilih barang">
                  <TableHeader className="sticky top-0 z-10 bg-muted">
                    <TableRow>
                      <TableHead>
                        <input
                          aria-label="Pilih semua hasil"
                          type="checkbox"
                          checked={semuaTerpilih}
                          ref={(el) => {
                            if (el)
                              el.indeterminate =
                                !semuaTerpilih && hasilCari.some((b) => pilihan.includes(b.id));
                          }}
                          onChange={(e) =>
                            setPilihan(
                              e.target.checked
                                ? [...new Set([...pilihan, ...hasilCari.map((b) => b.id)])]
                                : pilihan.filter((id) => !hasilCari.some((b) => b.id === id)),
                            )
                          }
                        />
                      </TableHead>
                      {["Nama", "SKU", "Kategori", "Satuan"].map((c) => (
                        <TableHead key={c}>{c}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {hasilCari.map((b) => (
                      <TableRow key={b.id}>
                        <TableCell>
                          <input
                            type="checkbox"
                            aria-label={b.nama + " " + b.sku}
                            checked={pilihan.includes(b.id)}
                            onChange={(e) =>
                              setPilihan(
                                e.target.checked ? [...pilihan, b.id] : pilihan.filter((id) => id !== b.id),
                              )
                            }
                          />
                        </TableCell>
                        <TableCell>{b.nama}</TableCell>
                        <TableCell>{b.sku}</TableCell>
                        <TableCell>{b.kategori}</TableCell>
                        <TableCell>
                          {katalogIsian?.satuan
                            .filter((u) => u.bahan_id === b.id && u.status === "aktif")
                            .map((u) => u.satuan)
                            .join(", ")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <p>{pilihan.length} dipilih</p>
            </>
          )}
          {dialog === "cetak" && galatRincian && <p role="alert" className="text-sm text-destructive">{galatRincian}</p>}
          {dialog === "cetak" && menungguRincian && !galatRincian && <p role="status" className="text-sm text-muted-foreground">Memuat barang…</p>}
          <DialogFooter>
            <Button ref={batal} variant="outline" onClick={() => setDialog("")}>
              Batal
            </Button>
            {dialog === "barang" && <Button onClick={simpanBarang}>Terapkan</Button>}

            {dialog === "cetak" && (
              <Button
                disabled={menungguRincian || !!galatRincian}
                onClick={() => {
                  if (layar !== "daftar") setDialog("");
                  requestAnimationFrame(() => window.print());
                }}
              >
                Ya, Lanjutkan
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <DialogVoid open={dialog === "void"} nama={judul} deskripsi="Isi alasan pembatalan dokumen."
        alasan={alasan} isiAlasan={setAlasan} tutup={() => setDialog("")} konfirmasi={voidDok}
        sibuk={sibuk} labelAksi="Void dokumen" />
      <DialogHapus open={dialog === "hapus"} nama={"Draf " + judul}
        deskripsi={`Draf ${dokAksi.nomor} dan riwayatnya akan dihapus permanen. Lanjutkan?`}
        tutup={() => setDialog("")} konfirmasi={hapusDok} sibuk={sibuk} labelAksi="Ya, hapus" />
      <AlertDialog
        open={dialog === "final"}
        onOpenChange={(v) => {
          if (!v) setDialog("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Simpan {judul}</AlertDialogTitle>
            <AlertDialogDescription>
              {namaSupplier(dokAksi.supplier)}{!menungguRincian && " · " + rowsAksi.length + " baris barang"}.
              {" "}{judul} akan disimpan dan tidak bisa diubah lagi. Lanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          {galatRincian && <p role="alert" className="text-sm text-destructive">{galatRincian}</p>}
          {menungguRincian && !galatRincian && <p role="status" className="text-sm text-muted-foreground">Memuat barang…</p>}
          {faktur && dialog === "final" && !menungguRincian && !galatRincian && <InfoTelatInput hasil={infoTelat} />}
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={menungguRincian || !!galatRincian || (faktur && (infoTelat.menyegarkan || !!infoTelat.galat))}
              onClick={() => kirim(false)}
            >
              Ya, Simpan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
