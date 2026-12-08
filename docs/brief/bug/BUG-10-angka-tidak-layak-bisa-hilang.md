# BUG-10: Angka "Tidak layak" saat Simpan packing diduga bisa tersimpan 0

> Temuan PM 8 Des dari CI, bukan dari uji Owner. Modul Central Kitchen, Log Produksi. **Belum terbukti** bug aplikasi.

- **Yang terlihat:** CI P21k run `48041575558` percobaan 4 (tiruan Safari HP): tes mengisi 1 "Tidak layak" lalu mengunggah foto QC, tetapi yang tersimpan 3 Layak, 0 Tidak layak.
- **Belum diketahui:** di langkah mana angka hilang; belum berhasil direproduksi (`docs/modul/platform/DEV-P21l.md`).
- **Cara melihat:** isi Layak jual dan Tidak layak, unggah foto, Simpan packing, cocokkan tabel hasil. Coba di iPhone.
- **Hasil diminta:** angka yang diketik selalu sama dengan yang tersimpan.

## Brief kerja (ACC Owner 9 Des, 1 A) — C#1, cabang `codex/bug10`

**Tujuan:** angka stok yang dicatat tim CK harus sama dengan yang diketik; bila angka "Tidak layak" bisa hilang diam-diam, saldo dan modal Stok Terbuang salah tanpa ada yang tahu.

**Lingkup**
1. Cari tahu apakah angka Tidak layak bisa hilang di aplikasi (bukan hanya di tes): Log Produksi › Simpan packing, isi Layak jual + Tidak layak, pindah fokus ke Catatan, unggah foto QC, Simpan. Coba urutan berbeda (foto dulu lalu angka, angka lalu foto, ketik cepat), di WebKit 360 dan Chromium 360. Periksa jalur state isian angka (`InputAngka`), state form packing saat foto diproses (render ulang/ reset), dan isi permintaan RPC.
2. Bila terbukti bug aplikasi: perbaiki di sumbernya (komponen form/isian), tanpa mengubah tampilan. Tambah tes penjaga yang gagal pada pola lama.
3. Bila tidak bisa direproduksi setelah percobaan wajar: tulis bukti di `docs/modul/central-kitchen/DEV-BUG10.md` (urutan yang dicoba, isi permintaan RPC), tambahkan pemeriksaan di tes P11l bahwa nilai tersimpan di form sebelum Simpan dan isi permintaan RPC memuat angka Tidak layak, supaya kalau terjadi lagi penyebabnya langsung terlihat.
4. Server: pertimbangkan penjaga di RPC simpan packing hanya bila ada aturan bisnis yang jelas di PRD; jangan mengarang aturan baru (tanyakan PM).

**Kriteria selesai:** penyebab dijelaskan (atau bukti tidak terreproduksi), tes P11l + tes penjaga lulus lokal 3× berturut di WebKit 360 dan Chromium 360, `DEV-BUG10.md` + `QA-BUG10.md` ditulis, commit dan push cabang. Bila ada perubahan di `apps/`, sebut layar yang berubah (seharusnya tidak ada perubahan tampilan).

**Cara uji:** `pnpm` tes Playwright P11l dan tes baru di jalur agent (bukan jalur `ci`); PM menjalankan CI.
