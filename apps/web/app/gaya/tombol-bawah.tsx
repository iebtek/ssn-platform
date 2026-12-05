"use client";

import { AngkaBilah } from "../central-kitchen/_bersama/angka-bilah";
import { BilahAksi } from "../central-kitchen/_bersama/bilah-aksi";
import { useBatalUbah } from "../central-kitchen/_bersama/dialog-konfirmasi";
import { TombolAksi, ikonAksi } from "../central-kitchen/_bersama/tombol-aksi";

export function TombolBawah() {
  const batal = useBatalUbah();
  return <section aria-labelledby="tombol-bawah" className="grid gap-4 rounded-lg border bg-card p-4">
    <h2 id="tombol-bawah" className="text-xl font-semibold">Tombol bawah</h2>
    <p>Urutan saat mengubah: Hapus atau Void, Batal, Simpan Draf bila tersedia, lalu Simpan.</p>
    <div className="rounded-lg border bg-muted p-4 pb-0">
      <BilahAksi jenis="peraga" ringkasan={<AngkaBilah label="Total" nilai="Rp120.000" />}
        sekunder={[
          { aksi: "batal", label: "Batal", jalankan: () => batal.batal(true, () => {}) },
          { aksi: "draf", label: "Simpan Draf", disabled: true, jalankan: () => {} },
        ]}
        utama={<TombolAksi aksi="simpan" utama disabled>Simpan</TombolAksi>} />
    </div>
    <p>Batal mengembalikan layar ke detail baca saja atau ke daftar bila tidak ada detail. Isian yang sudah berubah memunculkan dialog Buang perubahan?</p>
    <ul aria-label="Ikon aksi" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {Object.entries(ikonAksi).map(([aksi, Ikon]) => <li key={aksi} className="flex items-center gap-2">
        <Ikon aria-hidden className="size-4" />{aksi}
      </li>)}
    </ul>
    {batal.dialog}
  </section>;
}
