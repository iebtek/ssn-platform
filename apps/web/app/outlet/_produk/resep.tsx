"use client";

import { useId, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { cn } from "@ssn/ui/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TeksSel,
} from "../../central-kitchen/_bersama/tabel-dasar";
import { CentangTabel } from "../../central-kitchen/_bersama/tabel-pilihan";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import type { BahanProduk, MasterResepItem } from "../_bersama/data-produk";
import {
  formatModalRentang,
  modalResepLintasOutlet,
  normalTeks,
  type ResepData,
} from "../_bersama/produk-logika";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";
const dialogPilihan =
  "max-h-[calc(100dvh-2rem)] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] " +
  "min-w-0 grid-rows-[auto_auto_minmax(0,1fr)_auto] sm:w-auto sm:max-w-3xl";
const kolomNama =
  "sticky left-0 z-[1] w-32 min-w-32 max-w-32 bg-background " +
  "font-medium sm:w-auto sm:min-w-48 sm:max-w-none";

function TakaranResep({ nama, jumlah, boleh, ubah }: {
  nama: string;
  jumlah: number;
  boleh: boolean;
  ubah: (jumlah: number) => void;
}) {
  const id = useId();
  const [draf, setDraf] = useState<{ teks: string; jumlah: number }>();
  const teks = draf?.jumlah === jumlah ? draf.teks : jumlah === 0 ? "" : String(jumlah);
  return (
    <>
      <label htmlFor={id} className="sr-only">Takaran {nama}</label>
      <Angka id={id} positif wajib desimal={6} disabled={!boleh} value={teks} ubah={(nilai) => {
        const angka = Number(nilai);
        const baru = /^\d+(\.\d{0,6})?$/.test(nilai) && Number.isFinite(angka) && angka > 0 ? angka : 0;
        setDraf({ teks: nilai, jumlah: baru });
        ubah(baru);
      }} />
    </>
  );
}

function PilihBahan({
  nilai,
  ubah,
  boleh,
  daftarBahan,
  outletIds,
}: {
  nilai: ResepData["bahan"];
  ubah: (bahan: ResepData["bahan"]) => void;
  boleh: boolean;
  daftarBahan: BahanProduk[];
  outletIds: string[];
}) {
  const [buka, setBuka] = useState(false);
  const [cari, setCari] = useState("");
  const [terpilih, setTerpilih] = useState<string[]>([]);
  const kata = normalTeks(cari);
  const bahanAktif = daftarBahan.filter((b) => b.status === "aktif");
  const pesanKosong = bahanAktif.length ? "Bahan tidak ditemukan." : "Belum ada bahan baku. Tambah di menu Bahan Baku.";
  const daftar = useMemo(
    () =>
      daftarBahan.filter(
        (b) =>
          (b.status === "aktif" || nilai.some((r) => r.bahan_id === b.id)) &&
          normalTeks(b.nama + " " + b.sku).includes(kata),
      ),
    [daftarBahan, kata, nilai],
  );
  const bukaDialog = () => {
    setTerpilih(nilai.map((r) => r.bahan_id));
    setCari("");
    setBuka(true);
  };
  const terapkan = () => {
    const lama = new Map(nilai.map((r) => [r.bahan_id, r]));
    ubah(
      terpilih.map((id) => {
        const ada = lama.get(id);
        if (ada) return ada;
        const b = daftarBahan.find((item) => item.id === id);
        return { bahan_id: id, bahan_satuan_id: b?.satuan[0]?.id ?? null, jumlah: 1 };
      }),
    );
    setBuka(false);
  };
  return (
    <>
      {boleh && (
        <TombolAksi type="button" aksi="tambah" onClick={bukaDialog}>
          Tambah bahan
        </TombolAksi>
      )}
      <Dialog open={buka} onOpenChange={setBuka}>
        <DialogContent className={dialogPilihan}>
          <DialogHeader>
            <DialogTitle>Tambah bahan</DialogTitle>
            <DialogDescription>
              Pilih bahan dari tabel. Bahan yang sudah ada diberi tanda dan takarannya tetap tersimpan.
            </DialogDescription>
          </DialogHeader>
          <Input
            aria-label="Cari bahan"
            placeholder="Cari nama atau SKU"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
          <div className="min-h-0 overflow-auto rounded-lg border">
            <Table aria-label="Daftar bahan untuk resep" className={tabelPutih}>
              <TableHeader className="[&_th]:bg-muted">
                <TableRow>
                  <TableHead>Pilih</TableHead>
                  <TableHead className="sticky left-0 z-10 bg-muted">Bahan</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Satuan dasar</TableHead>
                  <TableHead angka>Harga modal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {daftar.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <CentangTabel
                        label={"Pilih " + item.nama}
                        terpilih={terpilih.includes(item.id)}
                        ubah={(ya) =>
                          setTerpilih(ya ? [...terpilih, item.id] : terpilih.filter((id) => id !== item.id))
                        }
                      />
                    </TableCell>
                    <TableCell className="sticky left-0 bg-background font-medium">
                      <TeksSel>{item.nama}</TeksSel>
                    </TableCell>
                    <TableCell>{item.sku}</TableCell>
                    <TableCell>{item.satuan[0]?.satuan ?? "—"}</TableCell>
                    <TableCell angka>
                      {outletIds.length
                        ? formatModalRentang(
                            modalResepLintasOutlet(
                              {
                                master: [],
                                bahan: [{ bahan_id: item.id, bahan_satuan_id: item.satuan[0]?.id ?? null, jumlah: 1 }],
                              },
                              outletIds,
                              daftarBahan,
                            ),
                          )
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
                {!daftar.length && (
                  <TableRow>
                    <TableCell colSpan={5}>
                      {pesanKosong}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <DialogFooter className="flex-wrap gap-2">
            {bahanAktif.length > 0 && bahanAktif.every((b) => nilai.some((row) => row.bahan_id === b.id)) && (
              <p className="w-full text-sm text-muted-foreground">Semua bahan baku sudah ditambahkan</p>
            )}
            <Button type="button" variant="outline" onClick={() => setBuka(false)}>
              Batal
            </Button>
            <Button type="button" onClick={terapkan}>
              Terapkan ({terpilih.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PilihMaster({
  nilai,
  ubah,
  boleh,
  daftarMaster,
  daftarBahan,
  outletIds,
}: {
  nilai: ResepData["master"];
  ubah: (master: ResepData["master"]) => void;
  boleh: boolean;
  daftarMaster: MasterResepItem[];
  daftarBahan: BahanProduk[];
  outletIds: string[];
}) {
  const [buka, setBuka] = useState(false);
  const [cari, setCari] = useState("");
  const [terpilih, setTerpilih] = useState<string[]>([]);
  const kata = normalTeks(cari);
  const masterAktif = daftarMaster.filter((m) => m.status === "aktif");
  const daftar = useMemo(
    () => daftarMaster.filter((m) => normalTeks(m.berlaku.nama + " " + m.berlaku.kode).includes(kata)),
    [daftarMaster, kata],
  );
  const bukaDialog = () => {
    setTerpilih(nilai.map((t) => t.id));
    setCari("");
    setBuka(true);
  };
  const terapkan = () => {
    ubah(terpilih.map((id) => nilai.find((t) => t.id === id) ?? { id, jumlah: 1 }));
    setBuka(false);
  };
  return (
    <>
      {boleh && (
        <TombolAksi type="button" aksi="tambah" onClick={bukaDialog}>
          Tambah master resep
        </TombolAksi>
      )}
      <Dialog open={buka} onOpenChange={setBuka}>
        <DialogContent className={dialogPilihan}>
          <DialogHeader>
            <DialogTitle>Pilih master resep</DialogTitle>
            <DialogDescription>
              Resep yang belum diterapkan tidak dapat dipilih. Harga modal mengikuti outlet yang aktif.
            </DialogDescription>
          </DialogHeader>
          <Input
            aria-label="Cari master resep"
            placeholder="Cari kode atau nama"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
          <div className="min-h-0 overflow-auto rounded-lg border">
            <Table aria-label="Daftar master resep" className={tabelPutih}>
              <TableHeader className="[&_th]:bg-muted">
                <TableRow>
                  <TableHead>Pilih</TableHead>
                  <TableHead className="sticky left-0 z-10 bg-muted">Nama</TableHead>
                  <TableHead>Kode</TableHead>
                  <TableHead>Hasil</TableHead>
                  <TableHead angka>Harga modal</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {daftar.map((item) => {
                  const disabled = item.status === "nonaktif";
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <CentangTabel
                          label={"Pilih " + item.berlaku.nama}
                          terpilih={terpilih.includes(item.id)}
                          disabled={disabled}
                          ubah={(ya) =>
                            setTerpilih(ya ? [...terpilih, item.id] : terpilih.filter((id) => id !== item.id))
                          }
                        />
                      </TableCell>
                      <TableCell className="sticky left-0 bg-background font-medium">
                        <TeksSel>{item.berlaku.nama}</TeksSel>
                      </TableCell>
                      <TableCell>{item.berlaku.kode}</TableCell>
                      <TableCell>
                        {String(item.berlaku.hasil_jumlah).replace(".", ",")} {item.berlaku.satuan_nama || "—"}
                      </TableCell>
                      <TableCell angka>
                        {outletIds.length
                          ? formatModalRentang(modalResepLintasOutlet(item.berlaku.resep, outletIds, daftarBahan))
                          : "—"}
                      </TableCell>
                      <TableCell>{disabled ? "Belum diterapkan" : "Diterapkan"}</TableCell>
                    </TableRow>
                  );
                })}
                {!daftar.length && (
                  <TableRow>
                    <TableCell colSpan={6}>
                      {daftarMaster.length ? "Master Resep tidak ditemukan." : "Belum ada Master Resep."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <DialogFooter className="flex-wrap gap-2">
            {masterAktif.length > 0 && masterAktif.every((m) => nilai.some((row) => row.id === m.id)) && (
              <p className="w-full text-sm text-muted-foreground">Semua Master Resep sudah ditambahkan</p>
            )}
            <Button type="button" variant="outline" onClick={() => setBuka(false)}>
              Batal
            </Button>
            <Button type="button" onClick={terapkan}>
              Terapkan ({terpilih.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function PenyuntingResep({
  nilai,
  ubah,
  boleh,
  daftarMaster,
  daftarBahan = [],
  outletIds = [],
  terhubungBahan,
  tampilkanMaster = true,
  tampilkanHargaModal = false,
  ringkas = false,
  judulBahan = "Bahan sendiri",
  deskripsiBahan = "Takaran dihitung sesuai satuan dan outlet aktif.",
}: {
  nilai: ResepData;
  ubah: (baru: ResepData) => void;
  boleh: boolean;
  daftarMaster: MasterResepItem[];
  daftarBahan?: BahanProduk[];
  outletIds?: string[];
  terhubungBahan: boolean;
  tampilkanMaster?: boolean;
  tampilkanHargaModal?: boolean;
  ringkas?: boolean;
  judulBahan?: string;
  deskripsiBahan?: string;
}) {
  const tak = ringkas ? "w-28 min-w-24" : "w-32 min-w-32";
  const sat = ringkas ? "min-w-28" : "min-w-36";
  const adaBaris = (tampilkanMaster && nilai.master.length > 0) || nilai.bahan.length > 0;
  const modalBaris = (resepBaris: ResepData) => {
    if (!outletIds.length) return "—";
    return formatModalRentang(modalResepLintasOutlet(resepBaris, outletIds, daftarBahan, daftarMaster));
  };

  return (
    <div className="min-w-0 space-y-4">
      <section className="space-y-2">
        <div>
          <h3 className="text-sm font-semibold">{judulBahan}</h3>
          {deskripsiBahan && <p className="text-xs text-muted-foreground">{deskripsiBahan}</p>}
        </div>

        {!terhubungBahan && (
          <p className="rounded-lg border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            Baris bahan baku outlet dan perhitungan HPP otomatis tersambung setelah P146-1b digabung ke main. Saat ini harga modal tampil Belum ada harga dan margin kotor tampil —.
          </p>
        )}

        <div className="min-w-0 overflow-hidden rounded-lg border bg-background">
          <Table aria-label="Bahan resep" className={tabelPutih + " max-sm:min-w-max"}>
            <TableHeader className="[&_th]:bg-muted">
              <TableRow>
                <TableHead className="sticky left-0 z-10 w-32 min-w-32 max-w-32 bg-muted sm:w-full sm:min-w-48 sm:max-w-none">
                  Bahan
                </TableHead>
                <TableHead angka>Takaran</TableHead>
                <TableHead>Satuan</TableHead>
                {terhubungBahan && <TableHead angka>Harga modal</TableHead>}
                <TableHead>
                  <span className="sr-only">Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tampilkanMaster &&
                nilai.master.map((row) => {
                  const mr = daftarMaster.find((m) => m.id === row.id);
                  const takaranSah = Number.isFinite(row.jumlah) && row.jumlah > 0;
                  return (
                    <TableRow key={"master-" + row.id}>
                      <TableCell className={kolomNama}>
                        <TeksSel bukaSaatDiketuk>{mr ? mr.berlaku.nama : "Master tidak ditemukan"}</TeksSel>
                        <span className="block text-xs wrap-anywhere whitespace-normal text-muted-foreground">
                          Master Resep · <span className="inline-block max-w-full">{mr?.berlaku.kode ?? row.id}</span>
                        </span>
                      </TableCell>
                      <TableCell
                        aria-invalid={!takaranSah}
                        className={cn(tak, "[&_input]:text-right max-sm:[&_input]:min-h-11")}
                      >
                        <TakaranResep
                          nama={mr?.berlaku.nama ?? "Master Resep"}
                          jumlah={row.jumlah}
                          boleh={boleh}
                          ubah={(jumlah) => ubah({
                            ...nilai,
                            master: nilai.master.map((m) => m.id === row.id ? { ...m, jumlah } : m),
                          })}
                        />
                        {!takaranSah && (
                          <p className="mt-1 whitespace-normal text-xs text-destructive sm:hidden">
                            Takaran harus lebih dari 0.
                          </p>
                        )}
                      </TableCell>
                      <TableCell className={sat}>
                        <span className="flex h-9 items-center sm:px-3">{mr?.berlaku.satuan_nama || "—"}</span>
                      </TableCell>
                      {terhubungBahan && (
                        <TableCell angka className={sat}>
                          {mr ? modalBaris({ master: [row], bahan: [] }) : "—"}
                        </TableCell>
                      )}
                      <TableCell className="w-12 text-right max-sm:px-2">
                        {boleh && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="max-sm:size-11"
                            aria-label={"Hapus " + (mr?.berlaku.nama ?? row.id)}
                            onClick={() =>
                              ubah({
                                ...nilai,
                                master: nilai.master.filter((m) => m.id !== row.id),
                              })
                            }
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              {nilai.bahan.map((row) => {
                const b = daftarBahan.find((item) => item.id === row.bahan_id);
                const satAktif = b?.satuan.filter((s) => s.status === "aktif" || s.id === row.bahan_satuan_id) ?? [];
                const satDipilih = satAktif.find((s) => s.id === row.bahan_satuan_id) ?? satAktif[0];
                const takaranSah = Number.isFinite(row.jumlah) && row.jumlah > 0;
                return (
                  <TableRow key={"b-" + row.bahan_id}>
                    <TableCell className={kolomNama}>
                      <TeksSel bukaSaatDiketuk>{b ? b.nama : "Bahan tidak ditemukan"}</TeksSel>
                      <span className="block truncate text-xs text-muted-foreground">{b?.sku ?? row.bahan_id}</span>
                    </TableCell>
                    <TableCell
                      aria-invalid={!takaranSah}
                      className={cn(tak, "[&_input]:text-right max-sm:[&_input]:min-h-11")}
                    >
                      <TakaranResep
                        nama={b?.nama ?? "bahan"}
                        jumlah={row.jumlah}
                        boleh={boleh}
                        ubah={(jumlah) => ubah({
                          ...nilai,
                          bahan: nilai.bahan.map((item) => item.bahan_id === row.bahan_id ? { ...item, jumlah } : item),
                        })}
                      />
                      {!takaranSah && (
                        <p className="mt-1 whitespace-normal text-xs text-destructive sm:hidden">
                          Takaran harus lebih dari 0.
                        </p>
                      )}
                    </TableCell>
                    <TableCell className={sat}>
                      {boleh && satAktif.length > 1 ? (
                        <Pilihan
                          label={"Satuan " + (b?.nama ?? "bahan")}
                          value={satDipilih?.id ?? ""}
                          opsi={satAktif.map((s) => ({ value: s.id, label: s.satuan }))}
                          className={latarIsian}
                          ubah={(bahan_satuan_id) =>
                            ubah({
                              ...nilai,
                              bahan: nilai.bahan.map((item) =>
                                item.bahan_id === row.bahan_id ? { ...item, bahan_satuan_id } : item,
                              ),
                            })
                          }
                        />
                      ) : (
                        <span className="flex h-9 items-center sm:px-3">{satDipilih?.satuan || "—"}</span>
                      )}
                    </TableCell>
                    {terhubungBahan && (
                      <TableCell angka className={sat}>
                        {modalBaris({ master: [], bahan: [{ ...row, bahan_satuan_id: satDipilih?.id ?? null }] })}
                      </TableCell>
                    )}
                    <TableCell className="w-12 text-right max-sm:px-2">
                      {boleh && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="max-sm:size-11"
                          aria-label={"Hapus " + (b?.nama ?? "bahan")}
                          onClick={() =>
                            ubah({
                              ...nilai,
                              bahan: nilai.bahan.filter((item) => item.bahan_id !== row.bahan_id),
                            })
                          }
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {!adaBaris && (
                <TableRow>
                  <TableCell colSpan={terhubungBahan ? 5 : 4}>
                    <p className="p-6 text-center text-sm text-muted-foreground">Belum ada bahan inventori.</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {boleh && (terhubungBahan || tampilkanMaster) && (
          <div
            className={
              terhubungBahan && tampilkanMaster
                ? "grid grid-cols-2 gap-2 max-sm:[&>button]:h-auto max-sm:[&>button]:px-1 max-sm:[&>button]:text-xs sm:flex"
                : "flex gap-2"
            }
          >
            {terhubungBahan && (
              <PilihBahan
                nilai={nilai.bahan}
                ubah={(bahan) => ubah({ ...nilai, bahan })}
                boleh={boleh}
                daftarBahan={daftarBahan}
                outletIds={outletIds}
              />
            )}
            {tampilkanMaster && (
              <PilihMaster
                nilai={nilai.master}
                ubah={(master) => ubah({ ...nilai, master })}
                boleh={boleh}
                daftarMaster={daftarMaster}
                daftarBahan={daftarBahan}
                outletIds={outletIds}
              />
            )}
          </div>
        )}
      </section>
      {tampilkanHargaModal && terhubungBahan && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">
          <span>Harga modal pilihan</span>
          <strong>{adaBaris ? modalBaris(nilai) : "—"}</strong>
        </div>
      )}
    </div>
  );
}
