"use client";

import { useState } from "react";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Isian, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { Status } from "../../central-kitchen/_bersama/status";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TeksSel,
} from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { cn } from "@ssn/ui/utils";
import {
  semuaVersiItem,
  terjadwalMenunggu,
  versiFormulir,
  type CaraSimpan,
  type DataProdukMuat,
  type MasterResepItem,
  type VersiMasterResep,
} from "../_bersama/data-produk";
import {
  formatModalRentang,
  kodeDijualOutlet,
  modalResepLintasOutlet,
  normalTeks,
  takaranLengkap,
} from "../_bersama/produk-logika";
import { SatuanProduk } from "../_produk/kategori-satuan";
import { PenyuntingResep } from "../_produk/resep";
import { RiwayatPerubahan } from "../_produk/riwayat";
import { kelasBilahProduk, TataLetakRingkas } from "../_produk/tata-letak-ringkas";
import { CatatanJadwal, DialogTerbit, LabelJadwalKepala } from "../_produk/terbit-ui";
import { bedaMaster } from "../_produk/beda";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";

const versiKosong = (): VersiMasterResep => ({
  kode: "",
  nama: "",
  hasil_jumlah: 1,
  satuan_id: null,
  satuan_nama: "",
  resep: { master: [], bahan: [] },
});

export function FormMasterResep({
  item,
  data,
  outletAktif = "semua",
  boleh,
  kembali,
  simpan,
  hapus,
  batalJadwal,
  ubahWaktuJadwal,
  muatUlang,
  galatServer,
}: {
  item: MasterResepItem | null;
  data: DataProdukMuat;
  outletAktif?: string;
  boleh: boolean;
  kembali: () => void;
  simpan: (versi: VersiMasterResep, cara: CaraSimpan) => Promise<void>;
  hapus?: () => void;
  batalJadwal?: () => Promise<void>;
  ubahWaktuJadwal?: (waktu: string) => Promise<void>;
  muatUlang: () => Promise<void>;
  galatServer?: string;
}) {
  const [asal] = useState<VersiMasterResep>(() => (item ? structuredClone(versiFormulir(item)) : versiKosong()));
  const [d, setD] = useState<VersiMasterResep>(asal);
  const [terbit, setTerbit] = useState(false);
  const batal = useBatalUbah();

  const baru = !item;
  const jadwalWaktu = item && terjadwalMenunggu(item.jadwal) ? item.jadwal!.waktu : undefined;
  const berubah = JSON.stringify(d) !== JSON.stringify(asal);
  const keluar = () => batal.batal(berubah, kembali);

  const ubah = (patch: Partial<VersiMasterResep>) => {
    if (!boleh) return;
    setD((lama) => ({ ...lama, ...patch }));
  };

  const lain = data.master_resep.filter((r) => r.id !== item?.id).flatMap((r) => semuaVersiItem(r));
  const masalahNama = !d.nama.trim()
    ? "Isi nama master resep."
    : lain.some((r) => normalTeks(r.nama) === normalTeks(d.nama))
      ? "Nama Master Resep ini sudah dipakai."
      : d.kode.trim() && lain.some((r) => normalTeks(r.kode) === normalTeks(d.kode))
        ? "Kode Master Resep ini sudah dipakai."
        : undefined;

  const masalahIsi =
    masalahNama ??
    (d.hasil_jumlah <= 0
      ? "Hasil resep harus lebih dari 0."
      : !d.satuan_id
        ? "Pilih satuan hasil resep."
        : data.terhubung_bahan && !d.resep.bahan.length
          ? "Tambahkan minimal satu bahan sebelum menerapkan resep."
          : !takaranLengkap(d.resep)
            ? "Takaran harus lebih dari 0."
            : undefined);

  const menuTerdampak = item
    ? data.utama.filter((m) => semuaVersiItem(m).some((v) => v.resep.master.some((t) => t.id === item.id)))
    : [];
  const pilihanTerdampak = item
    ? data.ekstra.flatMap((e) =>
        e.berlaku.pilihan
          .filter((p) => p.resep.master.some((t) => t.id === item.id))
          .map((p) => ({
            id: e.id + "-" + p.id,
            nama: e.berlaku.nama + " · " + p.nama,
            ket: data.utama.filter((m) => m.berlaku.ekstra_ids.includes(e.id)).map((m) => m.berlaku.nama).join(", ") || "Belum dipasang di menu",
            resep: p.resep,
            jualSemua: e.berlaku.jual_semua,
            outletIds: e.berlaku.outlet_ids,
          })),
      )
    : [];
  const dampak = [
    ...menuTerdampak.map((m) => ({
      id: m.id,
      nama: m.berlaku.nama,
      ket: "Menu",
      resep: m.berlaku.resep,
      jualSemua: m.berlaku.jual_semua,
      outletIds: m.berlaku.outlet_ids,
    })),
    ...pilihanTerdampak,
  ];

  const namaSat = data.satuan.find((s) => s.id === d.satuan_id)?.nama ?? "—";
  const kodeSemuaOutlet = data.outlets.map((o) => o.id);
  const modalResepTeks = formatModalRentang(modalResepLintasOutlet(d.resep, kodeSemuaOutlet, data.bahan));
  const masterDenganDraft = item
    ? data.master_resep.map((r) => (r.id === item.id ? { ...r, berlaku: d } : r))
    : data.master_resep;
  const cakupanBaris = (jualSemua: boolean, outletIds: string[]) => {
    const dijual = kodeDijualOutlet(jualSemua, outletIds, data.outlets);
    return outletAktif !== "semua" && dijual.includes(outletAktif) ? [outletAktif] : dijual;
  };
  const dipakaiDi = [
    menuTerdampak.length ? `${menuTerdampak.length} menu` : "",
    pilihanTerdampak.length ? `${pilihanTerdampak.length} pilihan` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const samping = {
    angka: "modal" as const,
    baris: [
      ["Nama", d.nama.trim() || "—"],
      ["Hasil resep", d.hasil_jumlah > 0 && d.satuan_id ? `${String(d.hasil_jumlah).replace(".", ",")} ${namaSat}` : "—"],
      ["Jumlah bahan", d.resep.bahan.length ? `${d.resep.bahan.length} bahan` : "—"],
      ["Dipakai di", dipakaiDi || "—"],
      ["Harga modal", modalResepTeks],
    ] as const,
  };

  return (
    <section className={cn(formHalaman, "@container min-w-0")}>
      <form
        className="flex min-w-0 flex-1 flex-col gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (boleh) setTerbit(true);
        }}
      >
        <TataLetakRingkas
          samping={samping}
          kepala={
            <KepalaDetail
              judul="Master Resep"
              identitas={item ? `${item.berlaku.kode} · ${item.berlaku.nama}` : "Data baru"}
              kembali={<KembaliInduk judul="Master Resep" kembali={keluar} />}
              statusTambahan={
                <>
                  <Status
                    nilai={item?.status === "aktif" ? "Diterapkan" : "Belum diterapkan"}
                    varian={item?.status === "aktif" ? "Tampil" : undefined}
                  />
                  {item && (
                    <LabelJadwalKepala
                      jadwal={item.jadwal}
                      punyaDraf={!!item.draf}
                      tayang={item.status === "aktif"}
                      kata="terapkan"
                      boleh={boleh}
                      beda={item.jadwal && item.status === "aktif" ? bedaMaster(item.berlaku, item.jadwal.versi, data.bahan) : []}
                      batalJadwal={batalJadwal}
                      ubahWaktu={ubahWaktuJadwal}
                    />
                  )}
                </>
              }
            />
          }
        >
          {galatServer && <PesanInduk gagal>{galatServer}</PesanInduk>}
          <Card className={cn(kartuIsian, "min-w-0 gap-4")}>
            <h2 className="text-base font-semibold">Informasi resep</h2>
            {jadwalWaktu && (
              <CatatanJadwal kata="terapkan" sudahTayang={item?.status === "aktif"} waktu={jadwalWaktu} boleh={boleh} />
            )}
            <div className="grid gap-4 md:grid-cols-[1fr_1.3fr_1.5fr]">
              <Isian label="Kode">
                <Input
                  value={d.kode}
                  placeholder="Otomatis bila dikosongkan"
                  disabled={!boleh || !!item?.berlaku.kode}
                  onChange={(e) => ubah({ kode: e.target.value })}
                />
              </Isian>
              <Isian label="Nama *">
                <Input
                  aria-label="Nama master resep"
                  value={d.nama}
                  disabled={!boleh}
                  onChange={(e) => ubah({ nama: e.target.value })}
                />
              </Isian>
              <div className="min-w-0">
                <p className="mb-2 text-sm font-medium">Hasil resep *</p>
                <div className="grid grid-cols-2 gap-2">
                  <Angka
                    positif
                    wajib
                    desimal={6}
                    value={String(d.hasil_jumlah)}
                    disabled={!boleh}
                    ubah={(v) => ubah({ hasil_jumlah: Number(v) > 0 ? Number(v) : 1 })}
                  />
                  <SatuanProduk
                    daftar={data.satuan}
                    label="Satuan hasil resep"
                    nilai={d.satuan_id ?? ""}
                    boleh={boleh}
                    muatUlang={muatUlang}
                    pilih={(satuan_id) => ubah({ satuan_id: satuan_id || null })}
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Jumlah yang jadi dari satu kali resep.</p>
              </div>
            </div>
          </Card>
          <Card className={cn(kartuIsian, "min-w-0 gap-4")}>
            <PenyuntingResep
              nilai={d.resep}
              ubah={(resep) => ubah({ resep })}
              boleh={boleh}
              daftarMaster={data.master_resep}
              daftarBahan={data.bahan}
              outletIds={kodeSemuaOutlet}
              terhubungBahan={data.terhubung_bahan}
              tampilkanMaster={false}
              judulBahan="Bahan resep"
            />
          </Card>
          {!baru && <RiwayatPerubahan data={item?.riwayat} />}
        </TataLetakRingkas>
        {boleh ? (
          <BilahAksi
            ringkasan={<div className={kelasBilahProduk.angka}><AngkaBilah label="Modal resep" nilai={modalResepTeks} /></div>}
            className={kelasBilahProduk.wadah}
            classNameAksi={kelasBilahProduk.aksi}
            sekunder={[
              ...(hapus ? [{ aksi: "hapus" as const, label: "Hapus", jalankan: hapus, merusak: true }] : []),
              { aksi: "batal", label: "Kembali", jalankan: keluar },
            ]}
            utama={<TombolAksi aksi="simpan" utama>Terapkan</TombolAksi>}
          />
        ) : (
          <BilahAksi
            ringkasan={<div className={kelasBilahProduk.angka}><AngkaBilah label="Modal resep" nilai={modalResepTeks} /></div>}
            className={kelasBilahProduk.wadah}
            classNameAksi={kelasBilahProduk.aksi}
            sekunder={[{ aksi: "batal", label: "Kembali", jalankan: kembali }]}
          />
        )}
      </form>
      {terbit && (
        <DialogTerbit
          kata="terapkan"
          nama={d.nama.trim()}
          sudahTayang={item?.status === "aktif"}
          jadwalWaktu={jadwalWaktu}
          masalah={masalahIsi}
          masalahSimpan={masalahNama}
          lebar={dampak.length > 0}
          tutup={() => setTerbit(false)}
          perbaiki={() => setTerbit(false)}
          kirim={(cara) => {
            setTerbit(false);
            void simpan(d, cara);
          }}
        >
          {dampak.length > 0 && (
            <div className="min-w-0 space-y-2">
              <p className="text-sm font-semibold">
                Ikut berubah: {menuTerdampak.length} menu
                {pilihanTerdampak.length ? `, ${pilihanTerdampak.length} pilihan Ekstra` : ""}
              </p>
              <div className="max-h-56 overflow-auto rounded-lg border">
                <Table aria-label="Menu terdampak" className={tabelPutih}>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Menu</TableHead>
                      <TableHead angka className="max-sm:hidden">Modal lama</TableHead>
                      <TableHead angka className="max-sm:hidden">Modal baru</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dampak.map((row) => {
                      const cakupan = cakupanBaris(row.jualSemua, row.outletIds);
                      const lama = formatModalRentang(
                        modalResepLintasOutlet(row.resep, cakupan, data.bahan, data.master_resep),
                      );
                      const baru = formatModalRentang(
                        modalResepLintasOutlet(row.resep, cakupan, data.bahan, masterDenganDraft),
                      );
                      return (
                        <TableRow key={row.id}>
                          <TableCell className="w-full max-w-0 min-w-28 whitespace-normal">
                            <span className="block font-medium wrap-anywhere">{row.nama}</span>
                            <TeksSel className="block max-w-full text-xs text-muted-foreground" bukaSaatDiketuk>
                              {row.ket}
                            </TeksSel>
                            <span className="mt-1 block text-xs sm:hidden">
                              <span className="block">Modal lama {lama}</span>
                              <span className="block font-semibold">Modal baru {baru}</span>
                            </span>
                          </TableCell>
                          <TableCell angka className="whitespace-normal max-sm:hidden">{lama}</TableCell>
                          <TableCell angka className="font-medium whitespace-normal max-sm:hidden">{baru}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <p className="text-xs text-muted-foreground">Harga mengikuti outlet yang dipilih di navbar.</p>
            </div>
          )}
        </DialogTerbit>
      )}
      {batal.dialog}
    </section>
  );
}

