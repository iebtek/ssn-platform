# DEV-P149 · Titipan dan tugas CK di Pengantaran barang

Cabang `codex/p149`. Butir **Titipan**, **CK**, dan **BUG-83** selesai.

## Titipan

- Migrasi `20261226000000_p149_titipan.sql`: tabel `hrd.titipan` dan `hrd.titipan_barang`, RPC `hrd_opsi_titipan`, `hrd_buat_titipan`, `hrd_batalkan_titipan`. Tugas titipan memakai `hrd.ambil_barang`, jadi bukti, konfirmasi, koreksi, dan Catat tiba memakai alur P139.
- `hrd.ambil_barang.id` berubah dari kolom generated menjadi kolom biasa yang diisi trigger.
- FK `outlet_id` pindah dari `titik_logistik` ke `outlet` supaya Head Office bisa jadi tujuan.
- Layar: tombol dan popup Tambah titipan, popup Batalkan titipan, foto titipan di rincian. Jumlah barang titipan berupa teks bebas.
- Contoh yang ditiru: kepala daftar Penjualan (posisi tombol tambah) dan popup `PopupLapor` (`PopupLogistik`).

## CK (Owner 25 Des, opsi A)

- Migrasi `20261226000100_p149_ck_diantar.sql`: `ck.pembeli.outlet_id` (selain Central Kitchen dan Head Office), `ck.penjualan.diantar` dan `ambil_kapan`, `hrd.ambil_barang.nota_id` dan `nota_void`, RPC `ck_outlet_pembeli`. RPC simpan dan final Nota memanggil `ck.simpan_penjualan_antar`, yang membuat tugas saat Final.
- `nota_id` unik, jadi satu Nota paling banyak punya satu tugas.
- Void sebelum diambil: tugas batal. Void sesudah diambil: tugas tetap jalan dan ditandai Perlu dicek (243 A).
- Layar: isian **Outlet** di form Pembeli, kartu **Pengantaran** di Nota (`pengantaran.tsx`), jenis **CK** di Pengantaran barang.
- Contoh yang ditiru: isian lain di form Pembeli dan kartu `kartuIsian` di rincian Nota.

## BUG-83

`tampilDiCatat` menyembunyikan tugas selesai untuk semua jenis. Rincian di `docs/brief/bug/BUG-83-catat-tugas-selesai.md`.

## Pilihan yang saya ambil (mohon dicek PM)

1. Titipan mengikuti aturan PO: lewat tanggal jadi Terlewat, 72 jam tanpa konfirmasi jadi Tertunda, dan tetap bisa diambil sesudah laporan gagal. Aturannya sekarang membedakan Faktur lama dari yang lain.
2. Titipan tidak terkena Perlu atur ulang atau Dikecualikan karena rute, sebab belum ada layar atur ulang untuk titipan.
3. Ambil kapan otomatis: hari rute terdekat yang memuat tujuan. Bila jam tiba hari ini sudah lewat, rute berikutnya. Tanpa rute ke tujuan, hari ini. Isian manual boleh hari apa pun mulai hari ini.
4. Alasan gagal pertama untuk titipan: "Tempat ambil tutup" (ikut mockup).
5. Alasan gagal pertama untuk CK: "Central Kitchen tutup".
6. Laporan "Tidak bisa diambil" pada tugas CK memberi tahu peran Purchasing. Pembuat Nota bisa Inventory, yang tidak bisa mengonfirmasi.
7. Rincian Nota tidak menampilkan tautan status "Tugas antar" seperti di mockup. Status dilihat di Pengantaran barang.

## Sisa untuk PM

- `tests/p91-rute-koreksi.spec.ts`: sesudah P153 masuk `main`, gabungkan `main` lalu kembalikan harapan "tidak ada menu di Catat" dengan menunggu data termuat.
- `packages/db/src/database.types.generated.ts` tertinggal banyak dari database (sejak sebelum P149). Tidak saya buat ulang. Layar memanggil RPC tanpa tipe itu.
- Design Hub tidak diubah: tidak ada komponen atau aturan bersama baru.
