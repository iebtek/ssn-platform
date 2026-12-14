"use client";

import { formatNamaOrang } from "@ssn/domain";
import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { labelOutletJadwal, type KaryawanJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import type { OutletJadwal } from "./data";

export function TambahOrangJadwal({ calon, outlet, outletDaftar, tambah, sibuk, buka, aturBuka }: {
  calon: KaryawanJadwal[];
  outlet: string;
  outletDaftar: OutletJadwal[];
  tambah: (orang: KaryawanJadwal) => void;
  sibuk: boolean;
  buka: boolean;
  aturBuka: (nilai: boolean) => void;
}) {
  const [cari, aturCari] = useState("");
  const [halaman, aturHalaman] = useState(1);
  const [konfirmasi, aturKonfirmasi] = useState<KaryawanJadwal>();
  const namaOutlet = (id: string) => outletDaftar.find((o) => o.id === id)?.nama ?? id;
  const kata = cari.trim().toLowerCase();

  function bukaDialog(nilai: boolean) {
    aturBuka(nilai);
    aturKonfirmasi(undefined);
    aturCari("");
    aturHalaman(1);
  }

  function masukkan(orang: KaryawanJadwal) {
    tambah(orang);
    bukaDialog(false);
  }

  return <div>
    <Dialog open={buka} onOpenChange={bukaDialog}>
      <DialogTrigger render={<TombolAksi type="button" aksi="tambah" disabled={sibuk}>Tambah orang</TombolAksi>} />
      <DialogContent className="max-h-[85dvh] min-w-0 grid-cols-1 overflow-y-auto sm:max-w-2xl">
        {konfirmasi ? <>
          <DialogHeader>
            <DialogTitle>Tambah orang dari Outlet lain?</DialogTitle>
            <DialogDescription>{formatNamaOrang(konfirmasi.nama)} terdaftar di {namaOutlet(konfirmasi.outlet_asal)}.
              Penugasan ini masuk ke draf Jadwal {namaOutlet(outlet)}.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => aturKonfirmasi(undefined)}>Kembali</Button>
            <TombolAksi aksi="tambah" utama onClick={() => masukkan(konfirmasi)}>Tetap tambahkan</TombolAksi>
          </DialogFooter>
        </> : <>
          <DialogHeader>
            <DialogTitle>Tambah orang</DialogTitle>
            <DialogDescription>Pilih karyawan aktif untuk jadwal {namaOutlet(outlet)}.
              {outlet !== "00" && " Anggota baru mulai dengan semua hari Libur. Ketuk hari yang perlu diubah menjadi Masuk."}</DialogDescription>
          </DialogHeader>
          <TabelCK judul="Karyawan aktif" kolom={["Nama", "Jabatan", "Outlet asal"]} aksi
            kosong={{ judul: "Belum ada karyawan yang bisa ditambah", catatan: "Karyawan aktif yang belum dijadwalkan akan muncul di sini.",
              reset: !!kata && (() => { aturCari(""); aturHalaman(1); }) }}
            page={halaman} setPage={aturHalaman} toolbar={null}
            cari={<Input type="search" aria-label="Cari karyawan" placeholder="Cari karyawan" value={cari}
              onChange={(e) => { aturCari(e.target.value); aturHalaman(1); }} />}
            rows={calon.filter((orang) => orang.nama.toLowerCase().includes(kata) || orang.id.toLowerCase().includes(kata))
              .map((orang) => ({ id: orang.id, sel: [formatNamaOrang(orang.nama), orang.jabatan, labelOutletJadwal(orang.outlet_asal, outletDaftar)],
                aksi: <AksiBaris nama={orang.nama} jumlahMaks={1} tindakan={[{
                  nama: "Tambah", ikon: ikonAksi.tambah,
                  jalankan: () => orang.outlet_asal === outlet ? masukkan(orang) : aturKonfirmasi(orang),
                }]} />,
              }))} />
          <DialogFooter><TombolAksi aksi="batal" onClick={() => bukaDialog(false)}>Batal</TombolAksi></DialogFooter>
        </>}
      </DialogContent>
    </Dialog>
  </div>;
}
