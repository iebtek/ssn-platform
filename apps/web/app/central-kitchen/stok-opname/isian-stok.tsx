"use client";
import { useFinanceBacaSaja } from "../_bersama/finance-baca-saja";
import { Fragment, type ReactNode } from "react";
import { CentangHP, TabelGeser, useHP } from "../_bersama/tabel-geser";
import { SatuanTersimpan } from "../_bersama/isian";
import { GarisMemuat, KerangkaMuat } from "../_bersama/muat";
import { CalendarDays, Trash2 } from "lucide-react";
import { toBase, parseNonNegativeNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { InputAngka } from "../_bersama/input-angka";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../../gaya/b/_ui/dialog";
import { TeksSel } from "../_bersama/tabel-dasar";
import type { KosongTabel } from "../_bersama/tabel";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { RiwayatStatus } from "../_bersama/status";
import { RujukanQC } from "../stok-terbuang/rujukan-qc";
import { FotoTerbuang } from "../stok-terbuang/foto";

import { Card } from "../../gaya/b/_ui/card";
import { Field, FieldSet, FieldGroup, FieldLabel } from "../../gaya/b/_ui/field";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Pilihan, pilihanSatuan } from "../_bersama/pilihan";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { ProductFilter } from "../inventori-stok/filter";
import { KotakCari } from "../_bersama/kotak-cari";
import { angka, LabelStatus as StatusDokumen, formLayout, Ringkasan, Tabel, kartu } from "../inventori-stok/tampilan";
import { baru, units } from "./transaksi";
import { CetakOpname } from "./cetak";
const alasan = ["Kedaluwarsa", "Rusak", "Tidak layak", "Lainnya"];
const latarIsian = "bg-background dark:bg-background";

const kolomTerbuang = ["Barang", "Stok Tersedia", "Jumlah", "Satuan", "Alasan"];
function TabelBarangStok({ edit, kolom, baris, nama, kosong }: {
  edit?: boolean;
  kolom: string[];
  baris: { id: string; sel: ReactNode[] }[];
  nama?: string;
  kosong: KosongTabel;
}) {
  const jumlahDulu = useHP() && edit;
  const urut = kolom.map((_, i) => i);
  if (jumlahDulu) urut.splice(1, 0, ...urut.splice(kolom.indexOf("Jumlah"), 1));
  return <TabelGeser hapus={edit}>
    <Tabel pagerAktif={false} nama={nama} kosong={kosong} kolom={urut.map((i) => kolom[i]!)} baris={baris.map((r) => ({
      ...r,
      sel: urut.map((i) => <Fragment key={kolom[i]}>{r.sel[i]}</Fragment>),
    }))} />
  </TabelGeser>;
}

function KartuCatatan({
  nilai,
  ubah,
}: {
  nilai: string;
  ubah?: (nilai: string) => void;
}) {
  return (
    <Card className={kartu}>
      <Field>
        <FieldLabel htmlFor="catatan-dokumen">Catatan</FieldLabel>
        <Textarea placeholder="Contoh: Tambahkan catatan opname…"
          id="catatan-dokumen"
          className={"min-h-30 " + latarIsian}
          disabled={!ubah}
          rows={4}
          value={nilai}
          onChange={ubah && ((e) => ubah(e.target.value))}
        />
      </Field>
    </Card>
  );
}

function NilaiTersimpan({ label, nilai }: { label: string; nilai: string }) {
  return (
    <Input
      aria-label={label}
      title={nilai || "—"}
      value={nilai || "—"}
      disabled
      className="min-w-20"
    />
  );
}

import { kunciOpname, pilihKelompokOpname } from "./kelompok-opname";
import { RincianOpname } from "./rincian-opname";
import type { IsianStokProps } from "./layar";

export default function IsianStok({
    aksi, batalEdit, bolehPutuskan, cariDetail, catatan, dialog, doc,
    edit, form, galatBaris, isi, items, keputusanSiap,
    katalogData, kategori, kembali, kirim, map, nama, tandaJadwal,
    pesan, pilih, q, qDetail, rows, saldoTanggal, setCatatan,
    setDialog, setFotoWajib, setGalat, setKategori, setPilih, setQ, setRows,
    setTanggal, sibuk, so, tanggal, tanggalSaldo, ubah,
}: IsianStokProps & { batalEdit: () => void }) {
  const finance = useFinanceBacaSaja();
  const otomatisQC = doc?.otomatis_qc;
  const otomatis = otomatisQC || doc?.otomatis_sistem;
  const ditolak = doc?.status === "Ditolak";
  const memutuskan = bolehPutuskan && doc?.status === "Menunggu persetujuan";
  const alasanDitolak = ditolak ? isi.data?.riwayat.filter((status) => status.status === "Ditolak").at(-1)?.catatan : undefined;
  const jumlahJadwal = tandaJadwal ? new Set(rows.map((r) => kunciOpname(r.id, map)).filter((id) => tandaJadwal.has(id))).size : 0;
  const active = items.filter((b) => b.bolehPilih && (!so || kunciOpname(b.id, map) === b.id)),
    namaPilihan = (b: (typeof items)[number]) => !so && b.produkUtama ? b.nama + " · Belum dikemas" : b.nama,
    hitungBarang = (baris: { id: string }[]) => new Set(baris.map(({ id }) => so ? kunciOpname(id, map) : id)).size,
    chosen = new Set(pilih);
  const hasil = active.filter(
    (b) =>
      ([namaPilihan(b) + " " + b.sku, ...(so && b.produkUtama ? items.filter((v) => v.bolehPilih && v.indukId === b.id)
        .map((v) => v.nama + " " + v.sku) : [])]).some((n) => n.toLowerCase().includes(q.toLowerCase())) &&
      (!kategori.length || kategori.includes(b.kategori)),
  );
  function namaBarang(n: string, galat?: string) {
    return (
      <div className="w-28 lg:w-52">
        <TeksSel className="block font-semibold">{n}</TeksSel>
        {galat && (
          <p className="mt-1 border-l-2 border-destructive pl-2 text-xs whitespace-normal wrap-anywhere">{galat}</p>
        )}
      </div>
    );
  }

  return (
    <section className={"relative " + formLayout}>
      {edit && katalogData.menyegarkan && <GarisMemuat />}
      <KepalaDetail kembali={kembali} judul={nama} status={doc?.status ?? "Draf"}
        identitas={doc?.nomor || nomorOtomatis} />
      {pesan}
      {alasanDitolak && <div className="rounded-lg border bg-muted p-3">
        <h2 className="font-semibold">Alasan penolakan</h2>
        <p className="whitespace-pre-wrap wrap-anywhere text-sm">{alasanDitolak}</p>
      </div>}
      <Card className={kartu}>
        <h2 className="text-base font-semibold">Informasi dokumen</h2>
        <FieldSet>
          <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field className="min-w-0">
              <FieldLabel htmlFor="tanggal">Tanggal</FieldLabel>
              <PilihTanggal id="tanggal" disabled={!edit}
                nilai={edit ? tanggal : doc!.tanggal} ubah={setTanggal} />
            </Field>
            <Field className="min-w-0">
              <FieldLabel htmlFor="nomor">Nomor dokumen</FieldLabel>
              <Input
                id="nomor"
                disabled
                value={doc?.nomor ?? "Otomatis saat disimpan"}
              />
            </Field>
            <Field className="min-w-0">
              <span className="font-medium">Status</span>
              <div>
                <StatusDokumen nilai={doc?.status ?? "Draf"} />
                {doc && "otomatis_sistem" in doc && doc.otomatis_sistem === true && (
                  <span className="ml-2 text-sm text-muted-foreground">Penyesuaian otomatis</span>
                )}
              </div>
            </Field>
            {otomatisQC && <Field><span className="font-medium">Log rujukan</span><RujukanQC dokumen={doc} /></Field>}
          </FieldGroup>
        </FieldSet>
      </Card>
      {edit ? (
        <>
          <Card className={kartu}>
            <div className={jumlahJadwal > 0
              ? "grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[auto_1fr_auto]"
              : "flex flex-wrap items-center justify-between gap-2"}>
              <h2 className="text-base font-semibold">Rincian Barang</h2>
                {jumlahJadwal > 0 && <span className="col-span-full row-start-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs sm:col-span-1 sm:col-start-2 sm:row-start-1">
                  <CalendarDays aria-hidden className="size-3.5" />{angka(jumlahJadwal)} dari jadwal hari ini
                </span>}
              <TombolAksi
                aksi="tambah"
                onClick={() => {
                  setPilih([...new Set(rows.map((r) => so ? kunciOpname(r.id, map) : r.id))]);
                  setQ("");
                  setKategori([]);
                  katalogData.segarkan();
                  setDialog("barang");
                }}
              >
                Atur Barang
              </TombolAksi>
            </div>
            {so ? <RincianOpname barang={map} rows={rows} tandaJadwal={tandaJadwal} saldo={saldoTanggal.data} galat={galatBaris} ubah={ubah}
              hapus={(id) => setRows((rs) => rs.filter((r) => kunciOpname(r.id, map) !== id))} /> : <TabelBarangStok
              edit
              nama="Rincian Barang"
              kosong={{ catatan: "Pilih barang lewat Atur Barang." }}
              kolom={[...kolomTerbuang, "Foto", "Aksi"]}
              baris={rows.map((r) => {
                const b = map.get(r.id);
                if (!b)
                  return {
                    id: r.id,
                    sel: [
                      "Barang tidak tersedia.",
                      "—",
                      "—",
                      "—",
                      "—",
                      "—",
                      <Button
                        key="hapus"
                        variant="ghost"
                        size="icon"
                        aria-label="Hapus barang tidak tersedia"
                        onClick={() =>
                          setRows((rs) => rs.filter((x) => x.id !== r.id))
                        }
                      >
                        <Trash2 className="text-action-bahaya" />
                      </Button>,
                    ],
                  };
                const sistem = saldoTanggal.data
                  ? (saldoTanggal.data.get(r.id) ?? 0)
                  : null;
                const qty = (n: number | null) =>
                  n === null ? "…" : angka(n) + " " + b.dasar;
                const hapus = (
                  <Button
                    key="hapus"
                    variant="ghost"
                    size="icon"
                    aria-label={"Hapus " + b.nama}
                    onClick={() =>
                      setRows((rs) => rs.filter((x) => x.id !== r.id))
                    }
                  >
                    <Trash2 className="text-action-bahaya" />
                  </Button>
                );
                const namaSel = namaBarang(namaPilihan(b), galatBaris[r.id]);
                let dasar = "";
                try {
                  const n = parseNonNegativeNumber(r.qty);
                  if (n !== undefined && r.satuan !== b.dasar)
                    dasar = "= " + qty(toBase(units(b), n, r.satuan));
                } catch {
                  dasar = "Periksa jumlah dan satuan.";
                }
                return {
                  id: r.id,
                  sel: [
                    namaSel,
                    qty(sistem),
                    <div key="jumlah">
                      <InputAngka
                        aria-label="Jumlah"
                        className={"w-24 " + latarIsian}
                        value={r.qty}
                        ubah={(nilai) =>
                          ubah(r.id, { qty: nilai })
                        }
                      />
                      {dasar && <output className="block" aria-label="Jumlah dasar">{dasar}</output>}
                    </div>,
                    <Pilihan
                      key="satuan"
                      label="Satuan"
                      className={pilihanSatuan}
                      opsi={b.satuan.map((s) => ({ label: s.nama, value: s.nama }))}
                      placeholder="Pilih satuan"
                      value={r.satuan}
                      ubah={(satuan) => ubah(r.id, { satuan })}
                    />,
                    <Pilihan
                      key="alasan"
                      label="Alasan"
                      opsi={alasan.map((label) => ({ label, value: label }))}
                      placeholder="Pilih alasan"
                      value={r.alasan}
                      ubah={(alasan) => ubah(r.id, { alasan })}
                    />,
                    <FotoTerbuang
                      key="foto"
                      nama={b.nama}
                      file={r.fotoBaru}
                      path={r.fotoPath}
                      sibuk={sibuk}
                      pilih={(fotoBaru) => {
                        ubah(r.id, { fotoBaru });
                        if (fotoBaru) setFotoWajib((kurang) => kurang.filter((id) => id !== r.id));
                      }}
                    />,
                    hapus,
                  ],
                };
              })}
            />}
          </Card>
          <KartuCatatan nilai={catatan} ubah={setCatatan} />
          <Ringkasan jumlah={hitungBarang(rows)}
            sekunder={[
              doc?.status === "Draf" && !doc.pernah_ditolak && { aksi: "hapus", label: "Hapus", merusak: true, disabled: sibuk, jalankan: () => aksi("hapus") },
              { aksi: "batal", label: "Batal", disabled: sibuk, jalankan: batalEdit },
              !ditolak && { aksi: "draf", label: "Simpan Draf", disabled: sibuk, jalankan: () => kirim("draf") },
            ]}
            utama={ditolak
              ? <TombolAksi aksi="draf" utama disabled={sibuk} onClick={() => kirim("draf")}>Simpan Draf</TombolAksi>
              : <TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => setDialog("final")}>{so ? "Simpan Final" : "Ajukan"}</TombolAksi>} />
        </>
      ) : (
        <>
          <Card className={kartu}>
            <h2 className="font-semibold">Detail barang</h2>
            <label>
              Cari barang
              <KotakCari
                classNameInput={latarIsian}
                value={qDetail}
                onChange={(e) => cariDetail(e.target.value)}
              />
            </label>
            {!katalogData.data ? (!katalogData.galat && <KerangkaMuat kolom={[...kolomTerbuang, "Catatan", "Foto"]} />)
            : so ? <RincianOpname barang={map} baris={isi.data?.baris} cari={qDetail} resetCari={() => cariDetail("")} galat={galatBaris} />
              : !isi.data && isi.menyegarkan ? <KerangkaMuat kolom={[...kolomTerbuang, "Catatan", "Foto"]} />
              : <TabelBarangStok kolom={[...kolomTerbuang, "Catatan", "Foto"]}
                kosong={{ catatan: "Belum ada barang pada dokumen ini.", reset: !!qDetail && (() => cariDetail("")) }}
                baris={(isi.data?.baris ?? []).flatMap(({ row: r, total, sistem }) => {
                  const b = map.get(r.id), n = b ? namaPilihan(b) : "Barang terhapus", dasar = b?.dasar ?? "";
                  if (!n.toLowerCase().includes(qDetail.toLowerCase())) return [];
                  const qty = (v: number | null) => v == null ? "—" : angka(v) + " " + dasar;
                  return [{ id: r.id, sel: [
                    namaBarang(n, galatBaris[r.id]),
                    qty(sistem ?? (saldoTanggal.data && tanggalSaldo ? (saldoTanggal.data.get(r.id) ?? 0) : null)),
                    <div key="jumlah" className="flex items-center gap-2">
                      <NilaiTersimpan label={"Jumlah " + n} nilai={r.qty} />
                      {dasar && r.satuan !== dasar && total != null && <span>= {qty(total)}</span>}
                    </div>,
                    <div key="satuan" className="contents"><SatuanTersimpan nilai={r.satuan} /></div>,
                    <NilaiTersimpan key="alasan" label={"Alasan " + n} nilai={r.alasan} />,
                    <NilaiTersimpan key="catatan" label={"Catatan " + n} nilai={r.catatan} />,
                    <FotoTerbuang key="foto" nama={n} path={r.fotoPath} />,
                  ] }];
                })} />}
          </Card>
          <Card className={kartu}>
            <RiwayatStatus baris={isi.data?.riwayat ?? []} />
          </Card>
          {memutuskan && (
            <p role="note" className="rounded-md bg-warning p-3 text-sm text-warning-foreground">
              Periksa kembali stok tersedia sebelum menyetujui dokumen ini.
            </p>
          )}
          <KartuCatatan nilai={doc!.catatan ?? ""} />
          <Ringkasan jumlah={hitungBarang(isi.data?.baris.map(({ row }) => row) ?? [])}
            sekunder={[
              !finance && (doc?.status === "Tersimpan" || doc?.status === "Disetujui") && !otomatis &&
                { aksi: "void", label: "Void", merusak: true, disabled: sibuk, jalankan: () => aksi("void") },
              !finance && doc?.status === "Draf" && !otomatis && !doc.pernah_ditolak && { aksi: "hapus", label: "Hapus", merusak: true, disabled: sibuk, jalankan: () => aksi("hapus") },
              !finance && doc?.status === "Draf" && !otomatis && { aksi: "ubah", label: "Ubah", disabled: sibuk, jalankan: () => form() },
              memutuskan && { aksi: "putuskan", label: "Tolak", disabled: sibuk || !keputusanSiap, jalankan: () => aksi("tolak") },
            ]}
            utama={memutuskan
              ? <TombolAksi aksi="setujui" utama disabled={sibuk || !keputusanSiap} onClick={() => aksi("setujui")}>Setujui</TombolAksi>
              : !finance && ditolak && !otomatis
                ? <TombolAksi aksi="ubah" utama disabled={sibuk} onClick={() => form()}>Perbaiki</TombolAksi>
                : !finance && doc?.status === "Draf" && !otomatis
                  ? <TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => aksi("final")}>{so ? "Simpan Final" : "Ajukan"}</TombolAksi>
                  : so && !!doc && doc.status !== "Draf" && !!isi.data &&
                <TombolAksi aksi="cetak" utama onClick={() => window.print()}>Cetak</TombolAksi>} />
          {so && doc && doc.status !== "Draf" && isi.data && <CetakOpname dok={doc} baris={isi.data.baris} barang={map} />}
        </>
      )}
      <Dialog
        open={dialog === "barang"}
        onOpenChange={(o) => {
          if (!o) setDialog("");
        }}
      >
        <DialogContent className="flex max-h-[85dvh] flex-col overflow-hidden sm:max-w-[min(calc(100%-2rem),72rem)]">
          <DialogHeader className="shrink-0">
            <DialogTitle>Atur Barang</DialogTitle>
            <DialogDescription>
              Pilih barang yang akan dicatat.
            </DialogDescription>
          </DialogHeader>
          <div className="flex shrink-0 flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 basis-40">
              Cari nama atau SKU
              <KotakCari
                placeholder="Cari nama atau SKU"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <ProductFilter
              label="Kategori"
              values={[...new Set(active.map((b) => b.kategori))]}
              selected={kategori}
              onChange={setKategori}
            />
            {so && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setPilih([
                    ...new Set([
                      ...pilih,
                      ...active
                        .filter((b) => b.jenis === "bahan")
                        .map((b) => b.id),
                    ]),
                  ])
                }
              >
                Pilih semua bahan
              </Button>
            )}
          </div>
          <TabelGeser pemilih><div className="flex min-h-0 min-w-0 flex-col [&>div:first-child]:flex [&>div:first-child]:min-h-0 [&_[data-slot=table-container]]:h-auto!">
            <Tabel
              nama="Pilihan barang"
              pagerAktif={false}
              kosong={{
                catatan: "Belum ada barang aktif yang bisa dipilih.",
                reset: !!(q || kategori.length) && (() => {
                  setQ("");
                  setKategori([]);
                }),
              }}
              pilihSemua={
                <CentangHP><input
                  aria-label="Pilih semua hasil"
                  type="checkbox"
                  checked={
                    hasil.length > 0 && hasil.every((b) => chosen.has(b.id))
                  }
                  onChange={(e) =>
                    setPilih(
                      e.target.checked
                        ? [...new Set([...pilih, ...hasil.map((b) => b.id)])]
                        : pilih.filter((id) => !hasil.some((b) => b.id === id)),
                    )
                  }
                /></CentangHP>
              }
              kolom={[
                "Pilih",
                "Nama",
                "Kategori",
                "Satuan",
                "Jenis",
                so ? "Stok Sistem" : "Stok Tersedia",
              ]}
              baris={hasil.map((b) => ({
                id: b.id,
                sel: [
                  <CentangHP key="centang"><input
                    type="checkbox"
                    aria-label={namaPilihan(b) + " " + b.sku}
                    checked={chosen.has(b.id)}
                    onChange={(e) =>
                      setPilih(
                        e.target.checked
                          ? [...pilih, b.id]
                          : pilih.filter((id) => id !== b.id),
                      )
                    }
                  /></CentangHP>,
                  <div key="nama" className="max-w-60">
                    <TeksSel className="max-w-52 max-sm:max-w-full sm:min-w-28" bukaSaatDiketuk>{namaPilihan(b)}</TeksSel>
                    <span className="block truncate text-xs text-muted-foreground" title={b.sku}>{b.sku}</span>
                  </div>,
                  b.kategori,
                  b.satuan.map((s) => s.nama).join(", "),
                  b.jenis === "produk" ? "Produk" : "Bahan",
                  saldoTanggal.data
                    ? angka(saldoTanggal.data.get(b.id) ?? 0) + " " + b.dasar
                    : "…",
                ],
              }))}
            />
          </div></TabelGeser>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t pt-3">
            <p className="mr-auto">{angka(pilih.length)} dipilih</p>
            <Button variant="outline" onClick={() => setDialog("")}>
              Batal
            </Button>
            <Button
              onClick={() => {
                const berikut = pilih.flatMap((k) => {
                  if (so) return pilihKelompokOpname(k, map, rows);
                  const row = rows.find((r) => r.id === k);
                  const barang = map.get(k);
                  return row ? [row] : barang?.bolehPilih ? [baru(barang)] : [];
                });
                setRows(berikut);
                setDialog("");
                setGalat(hitungBarang(berikut) < pilih.length ? "Sebagian barang yang dipilih sudah tidak tersedia." : "");
              }}
            >
              Terapkan
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </section>
  );
}
