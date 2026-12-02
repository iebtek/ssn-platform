"use client";
import { Fragment, type ReactNode } from "react";
import { KartuBarangHP, LabelBarangHP } from "../_bersama/kartu-barang-hp";
import { tombolUtamaHP } from "../_bersama/kelas-tabel";
import { SatuanTersimpan } from "../_bersama/isian";
import { GarisMemuat } from "../_bersama/muat";
import { Plus, Trash2 } from "lucide-react";
import { toBase, parseNonNegativeNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { InputAngka } from "../_bersama/input-angka";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../../gaya/b/_ui/dialog";
import { TeksSel } from "../_bersama/tabel-dasar";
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
import { angka, LabelStatus as StatusDokumen, formLayout, Ringkasan, Tabel, kartu } from "../inventori-stok/tampilan";
import { baru, fisik, units } from "./transaksi";
import { CetakOpname } from "./cetak";
const alasan = ["Kedaluwarsa", "Rusak", "Tidak layak", "Lainnya"];
const latarIsian = "bg-background dark:bg-background";

const kolomOpname = ["Barang", "Stok Sistem", "Stok Fisik"];
const kolomTerbuang = ["Barang", "Stok Tersedia", "Jumlah", "Satuan", "Alasan"];
const susunStok = "max-sm:[&_table]:bg-background max-sm:[&&_tbody_td]:bg-transparent max-sm:[&_tbody_td:nth-child(2)]:col-span-full max-sm:[&_td]:min-w-0";
const susunFisik = "max-sm:[&_tbody_td:nth-child(3)]:col-span-full";

function TabelBarangStok({ edit, so, kolom, baris, nama }: {
  edit?: boolean;
  so: boolean;
  kolom: string[];
  baris: { id: string; sel: ReactNode[] }[];
  nama?: string;
}) {
  const posisiHapus = "max-sm:[&_tbody_td:last-child:not([colspan])]:col-start-2 max-sm:[&_tbody_td:last-child:not([colspan])]:text-right";
  return <KartuBarangHP className={[susunStok, so && susunFisik, edit && posisiHapus].filter(Boolean).join(" ")}>
    <Tabel pagerAktif={false} nama={nama} kolom={kolom} baris={baris.map((r) => ({
      ...r,
      sel: r.sel.map((nilai, i) => (
        <Fragment key={kolom[i]}>
          {kolom[i] !== "Aksi" && <LabelBarangHP>{kolom[i]}</LabelBarangHP>}
          {typeof nilai === "string" ? <TeksSel className="max-sm:max-w-full">{nilai}</TeksSel> : nilai}
        </Fragment>
      )),
    }))} />
  </KartuBarangHP>;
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
        <Textarea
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
      className="min-w-20 max-sm:w-full max-sm:min-w-0"
    />
  );
}

import type { IsianStokProps } from "./layar";

export default function IsianStok({
    aksi, cariDetail, catatan, dialog, doc,
    edit, form, galatBaris, isi, items,
    katalogData, kategori, kembali, kirim, map, nama,
    pesan, pilih, q, qDetail, rows, saldoTanggal, setCatatan,
    setDialog, setFotoWajib, setGalat, setKategori, setPilih, setQ, setRows,
    setTanggal, sibuk, so, tanggal, tanggalSaldo, ubah,
}: IsianStokProps) {
  const otomatisQC = doc?.otomatis_qc;
  const active = items.filter((b) => b.bolehPilih),
    chosen = new Set(pilih);
  const hasil = active.filter(
    (b) =>
      (b.nama + " " + b.sku).toLowerCase().includes(q.toLowerCase()) &&
      (!kategori.length || kategori.includes(b.kategori)),
  );
  function namaBarang(n: string, galat?: string) {
    return (
      <div className="w-28 max-sm:w-full lg:w-52">
        <TeksSel className="block font-semibold max-sm:max-w-full">{n}</TeksSel>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Rincian Barang</h2>
              <Button
                variant="outline"
                onClick={() => {
                  setPilih(rows.map((r) => r.id));
                  setQ("");
                  setKategori([]);
                  katalogData.segarkan();
                  setDialog("barang");
                }}
              >
                <Plus className="size-4" />
                Atur Barang
              </Button>
            </div>
            <TabelBarangStok
              edit
              so={so}
              nama="Rincian Barang"
              kolom={so ? [...kolomOpname, "Selisih", "Catatan", "Aksi"] : [...kolomTerbuang, "Foto", "Aksi"]}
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
                      ...(!so ? ["—"] : []),
                      <Button
                        key="hapus"
                        variant="ghost"
                        size="icon"
                        aria-label="Hapus barang tidak tersedia"
                        onClick={() =>
                          setRows((rs) => rs.filter((x) => x.id !== r.id))
                        }
                      >
                        <Trash2 className="text-destructive" />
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
                    <Trash2 className="text-destructive" />
                  </Button>
                );
                const namaSel = namaBarang(b.nama, galatBaris[r.id]);
                const cat = (
                  <Input
                    key="catatan"
                    aria-label={"Catatan " + b.nama}
                    className={"min-w-32 max-sm:min-w-0 " + latarIsian}
                    value={r.catatan}
                    onChange={(e) => ubah(r.id, { catatan: e.target.value })}
                  />
                );
                if (so) {
                  let total = null,
                    invalid = false;
                  try {
                    total = fisik(r, b);
                  } catch {
                    invalid = true;
                  }
                  return {
                    id: r.id,
                    sel: [
                      namaSel,
                      qty(sistem),
                      <div key="fisik" className="flex items-center gap-2 max-sm:block">
                        <div className="flex items-center gap-2 max-sm:grid max-sm:grid-cols-2">
                        {b.satuan.map((s) => (
                          <label
                            key={s.nama}
                            className="flex items-center gap-1 max-sm:min-w-0 max-sm:flex-col-reverse max-sm:items-stretch"
                          >
                            <InputAngka
                              aria-label={s.nama}
                              className={"w-20 max-sm:w-full max-sm:text-right " + latarIsian}
                              value={r.rincian[s.nama] ?? ""}
                              ubah={(nilai) =>
                                ubah(r.id, {
                                  rincian: {
                                    ...r.rincian,
                                    [s.nama]: nilai,
                                  },
                                })
                              }
                            />
                            <span className="max-sm:truncate max-sm:text-xs">{s.nama}</span>
                          </label>
                        ))}
                        </div>
                        <output className="max-sm:block max-sm:whitespace-normal">
                          {invalid
                            ? "Periksa jumlah."
                            : total === null
                              ? null
                              : Object.entries(r.rincian).some(([u, v]) => u !== b.dasar && v.trim())
                                ? "= " + qty(total)
                                : null}
                        </output>
                      </div>,
                      sistem !== null && total !== null
                        ? qty(total - sistem)
                        : "—",
                      cat,
                      hapus,
                    ],
                  };
                }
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
                        className={"w-24 max-sm:w-full max-sm:text-right " + latarIsian}
                        value={r.qty}
                        ubah={(nilai) =>
                          ubah(r.id, { qty: nilai })
                        }
                      />
                      {dasar && <output className="block max-sm:whitespace-normal" aria-label="Jumlah dasar">{dasar}</output>}
                    </div>,
                    <Pilihan
                      key="satuan"
                      label="Satuan"
                      className={pilihanSatuan + " max-sm:w-full"}
                      opsi={b.satuan.map((s) => ({ label: s.nama, value: s.nama }))}
                      placeholder="Pilih satuan"
                      value={r.satuan}
                      ubah={(satuan) => ubah(r.id, { satuan })}
                    />,
                    <Pilihan
                      key="alasan"
                      label="Alasan"
                      className="max-sm:w-full"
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
            />
          </Card>
          <KartuCatatan nilai={catatan} ubah={setCatatan} />
          <Ringkasan jumlah={rows.length}>
            <Button
              variant="outline"
              disabled={sibuk}
              onClick={() => kirim("draf")}
            >
              Simpan Draf
            </Button>
            <Button className={tombolUtamaHP} disabled={sibuk} onClick={() => setDialog("final")}>
              Simpan Final
            </Button>
          </Ringkasan>
        </>
      ) : (
        <>
          <Card className={kartu}>
            <h2 className="font-semibold">Detail barang</h2>
            <label>
              Cari barang
              <Input
                className={latarIsian}
                value={qDetail}
                onChange={(e) => cariDetail(e.target.value)}
              />
            </label>
            <TabelBarangStok
              so={so}
              kolom={so
                ? [...kolomOpname, "Selisih saat hitung", "Telat Input", "Total", "Catatan"]
                : [...kolomTerbuang, "Catatan", "Foto"]}
              baris={(isi.data?.baris ?? []).flatMap(
                ({ row: r, total, sistem, selisih, telat, jumlahDokumen, awal }) => {
                  const b = map.get(r.id),
                    n = b?.nama ?? "Barang terhapus",
                    dasar = b?.dasar ?? "";
                  if (!n.toLowerCase().includes(qDetail.toLowerCase()))
                    return [];
                  const qty = (v: number | null) =>
                    v == null ? "—" : angka(v) + " " + dasar;
                  const namaSel = namaBarang(n, galatBaris[r.id]);
                  const satuanFisik = [
                    ...new Set([
                      ...(b?.satuan.map((s) => s.nama) ?? []),
                      ...Object.keys(r.rincian),
                    ]),
                  ];
                  return [
                    {
                      id: r.id,
                      sel: so
                        ? [
                            <div key="barang">
                              {namaSel}
                              {selisih !== null && <span className="block text-xs text-muted-foreground">
                                Telat input · {angka(jumlahDokumen)} dokumen
                              </span>}
                            </div>,
                            qty(sistem),
                            <div key="fisik" className="flex items-center gap-2 max-sm:block">
                              <div className="flex items-center gap-2 max-sm:grid max-sm:grid-cols-2">
                              {satuanFisik.map((u) => (
                                <div key={u} className="flex items-center gap-1 max-sm:min-w-0 max-sm:flex-col-reverse max-sm:items-stretch">
                                  <NilaiTersimpan label={u + " · " + n} nilai={r.rincian[u] ?? ""} />
                                  <span className="max-sm:truncate max-sm:text-xs">{u}</span>
                                </div>
                              ))}
                              </div>
                              {total !== null &&
                                Object.entries(r.rincian).some(([u, v]) => u !== dasar && v.trim()) &&
                                  <span>= {qty(total)}</span>}
                            </div>,
                            awal ? "Awal · " + qty(selisih) : qty(selisih),
                            qty(telat),
                            qty(
                              selisih == null
                                ? null
                                : (awal ? 0 : selisih) + telat,
                            ),
                            <NilaiTersimpan key="catatan" label={"Catatan " + n} nilai={r.catatan} />,
                          ]
                        : [
                            namaSel,
                            qty(
                              sistem ??
                                (saldoTanggal.data && tanggalSaldo
                                  ? (saldoTanggal.data.get(r.id) ?? 0)
                                  : null),
                            ),
                            <div key="jumlah" className="flex items-center gap-2 max-sm:block max-sm:whitespace-normal">
                              <NilaiTersimpan label={"Jumlah " + n} nilai={r.qty} />
                              {dasar && r.satuan !== dasar && total != null && <span>= {qty(total)}</span>}
                            </div>,
                            <div key="satuan" className="contents max-sm:[&>span]:max-w-full"><SatuanTersimpan nilai={r.satuan} /></div>,
                            <NilaiTersimpan key="alasan" label={"Alasan " + n} nilai={r.alasan} />,
                            <NilaiTersimpan key="catatan" label={"Catatan " + n} nilai={r.catatan} />,
                            <FotoTerbuang key="foto" nama={n} path={r.fotoPath} />,
                          ],
                    },
                  ];
                },
              )}
            />
          </Card>
          <Card className={kartu}>
            <RiwayatStatus baris={isi.data?.riwayat ?? []} />
          </Card>
          <KartuCatatan nilai={doc!.catatan ?? ""} />
          <Ringkasan jumlah={isi.data?.baris.length ?? 0}>
            {so && doc && doc.status !== "Draf" && isi.data && <CetakOpname dok={doc} baris={isi.data.baris} barang={map} />}
            {doc?.status === "Tersimpan" && !otomatisQC && (
              <Button
                variant="outline"
                className="border-destructive text-foreground"
                disabled={sibuk}
                onClick={() => aksi("void")}
              >
                Void
              </Button>
            )}
            {doc?.status === "Draf" && !otomatisQC && (
              <>
                <Button
                  variant="outline"
                  className="border-destructive text-foreground"
                  disabled={sibuk}
                  onClick={() => aksi("hapus")}
                >
                  Hapus
                </Button>
                <Button
                  variant="outline"
                  disabled={sibuk}
                  onClick={() => form()}
                >
                  Ubah
                </Button>
                <Button className={tombolUtamaHP + " max-md:col-start-2"} disabled={sibuk} onClick={() => aksi("final")}>
                  Simpan Final
                </Button>
              </>
            )}
          </Ringkasan>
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
              <Input
                className="h-8"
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
          <div className="flex min-h-0 min-w-0 flex-col [&>div]:flex">
            <Tabel
              nama="Pilihan barang"
              pagerAktif={false}
              pilihSemua={
                <input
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
                />
              }
              kolom={[
                "Pilih",
                "Nama",
                "SKU",
                "Kategori",
                "Satuan",
                "Jenis",
                so ? "Stok Sistem" : "Stok Tersedia",
              ]}
              baris={hasil.map((b) => ({
                id: b.id,
                sel: [
                  <input
                    key="centang"
                    type="checkbox"
                    aria-label={b.nama + " " + b.sku}
                    checked={chosen.has(b.id)}
                    onChange={(e) =>
                      setPilih(
                        e.target.checked
                          ? [...pilih, b.id]
                          : pilih.filter((id) => id !== b.id),
                      )
                    }
                  />,
                  <TeksSel key="nama" className="min-w-28">{b.nama}</TeksSel>,
                  b.sku,
                  b.kategori,
                  b.satuan.map((s) => s.nama).join(", "),
                  b.jenis === "produk" ? "Produk" : "Bahan",
                  saldoTanggal.data
                    ? angka(saldoTanggal.data.get(b.id) ?? 0) + " " + b.dasar
                    : "…",
                ],
              }))}
            />
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t pt-3">
            <p className="mr-auto">{angka(pilih.length)} dipilih</p>
            <Button variant="outline" onClick={() => setDialog("")}>
              Batal
            </Button>
            <Button
              onClick={() => {
                const berikut = pilih.flatMap((k) => {
                  const lama = rows.find((r) => r.id === k);
                  if (lama) return [lama];
                  const barang = map.get(k);
                  return barang?.bolehPilih ? [baru(barang)] : [];
                });
                setRows(berikut);
                setDialog("");
                setGalat(berikut.length < pilih.length ? "Sebagian barang yang dipilih sudah tidak tersedia." : "");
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
