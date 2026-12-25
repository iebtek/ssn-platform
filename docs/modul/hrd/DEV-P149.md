# DEV-P149 · Titipan di Pengantaran barang

Cabang `codex/p149`. Butir **Titipan** selesai. Butir **CK** belum dikerjakan, menunggu jawaban PM di bawah.

## Yang berubah

- Migrasi `20261226000000_p149_titipan.sql`: tabel `hrd.titipan` dan `hrd.titipan_barang`, RPC `hrd_opsi_titipan`, `hrd_buat_titipan`, `hrd_batalkan_titipan`. Tugas titipan memakai `hrd.ambil_barang`, jadi bukti, konfirmasi, koreksi, dan Catat tiba memakai alur P139.
- `hrd.ambil_barang.id` berubah dari kolom generated menjadi kolom biasa yang diisi trigger.
- FK `outlet_id` pindah dari `titik_logistik` ke `outlet` supaya Head Office bisa jadi tujuan.
- Layar: tombol dan popup Tambah titipan, popup Batalkan titipan, foto titipan di rincian. Jumlah barang titipan berupa teks bebas.
- Contoh yang ditiru: kepala daftar Penjualan (posisi tombol tambah) dan popup `PopupLapor` (`PopupLogistik`).

## Pilihan yang saya ambil (mohon dicek PM)

1. Titipan mengikuti aturan PO: lewat tanggal jadi Terlewat, 72 jam tanpa konfirmasi jadi Tertunda, dan tetap bisa diambil sesudah laporan gagal. Aturannya sekarang membedakan Faktur lama dari yang lain.
2. Titipan tidak terkena Perlu atur ulang atau Dikecualikan karena rute, sebab belum ada layar atur ulang untuk titipan.
3. Ambil kapan otomatis: hari rute terdekat yang memuat tujuan. Bila jam tiba hari ini sudah lewat, rute berikutnya. Tanpa rute ke tujuan, hari ini. Isian manual boleh hari apa pun mulai hari ini.
4. Alasan gagal pertama untuk titipan: "Tempat ambil tutup" (ikut mockup).

## Pertanyaan untuk PM

PRD Titipan §3 meminta "antar ke outlet pembeli". PRD CK nomor 186 membuat Pembeli sebagai data bebas (outlet sendiri, mitra, dan luar), tanpa sambungan ke outlet. Bagaimana tujuan tugas CK ditentukan?

- **A (rekomendasi)**: Data Pembeli mendapat isian opsional **Outlet**. Sakelar Diantar Logistik hanya tampil untuk pembeli yang tersambung. Perlu izin mengubah menu Pembeli.
- **B**: Saat sakelar menyala, Nota punya pilihan **Antar ke outlet**.

## Sisa untuk PM

- Butir CK seluruhnya: sakelar di Nota, tugas otomatis, Void (243 A), jenis CK.
- `packages/db/src/database.types.generated.ts` tertinggal banyak dari database (sejak sebelum P149). Tidak saya buat ulang. Layar memanggil RPC tanpa tipe itu.
- Design Hub tidak diubah: tidak ada komponen atau aturan bersama baru.
