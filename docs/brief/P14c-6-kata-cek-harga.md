# P14c-6: Cek harga, kata "cocok" diganti dan Alasan wajib bila nota tidak bisa dicocokkan

> Dibuat PM 7 Des 2026, ACC Owner (grill Q1–Q5 + mockup). Cabang `codex/p14c-6` dari `origin/main`. Hanya ke Staging.
> **Acuan visual wajib:** `docs/modul/finance/referensi-mockup/mockup-cek-harga-v4.html`. Buat tangkapan banding mockup vs aplikasi, HP dan laptop, terang dan gelap. Tabel, isian harga (`/satuan`, `= Rp…`), dan bilah bawah tetap komponen yang sekarang.

Masalah: "cocok" berarti harga = PO, tetapi terbaca seolah sudah cocok dengan foto nota.

1. Selisih 0 ditulis **"sama dengan PO"** (Faktur tanpa PO: "sama dengan Faktur"), warna abu biasa, bukan hijau.
2. Baris yang tidak ada di nota atau tidak terbaca: kolom selisih berisi **"Perlu cek manual"** (kuning). Bila harganya diubah sehingga selisih bukan 0, tampilkan selisih rupiah seperti biasa; chip "Tidak ada di nota" tetap ada.
3. Baris Total: total nota beda dari total bayar → **"beda Rp… dari nota"** (kuning). Bila selisih dari PO bukan 0, angka itu tetap tampil di atasnya. **"sesuai nota"** (hijau) hanya bila semua barang terbaca, tidak ada barang nota di luar Faktur, dan total sama. Selain itu ikut butir 1. HP juga menampilkan keadaan ini.
4. Peringatan atas dipisah: "N barang Faktur tidak ada di nota · M barang di nota tidak ada di Faktur." Bagian bernilai 0 tidak ditulis. Barang yang tidak terbaca disebut "tidak terbaca", bukan "tidak ada".
5. Tetap boleh disetujui, tetapi **Alasan wajib** bila ada barang yang tidak bisa dicek ke nota atau total nota beda dari total bayar. Berlaku untuk "Pakai Harga PO/Faktur", "Pakai Penyesuaian Harga", dan "Simpan perubahan". **Ditegakkan juga di server**, bukan hanya layar. Aturan alasan yang lama tetap berlaku. Petunjuk label Alasan mengikuti penyebabnya (lihat mockup).

Faktur "Tanpa nota" tidak berubah. Aturan murni ditaruh di `packages/domain` beserta tesnya.

## Selesai bila
Kelima butir sesuai, tes otomatis ramping, typecheck/lint/test/build, SQL, dan Playwright terkait lulus. Perbarui `docs/modul/finance/PRD.md` bagian cek harga. Tulis `docs/modul/finance/DEV-P14c-6.md` dan `QA-P14c-6.md`. Tanpa data pribadi.
