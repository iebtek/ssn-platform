# BUG-10: Angka "Tidak layak" saat Simpan packing diduga bisa tersimpan 0

> Temuan PM 8 Des dari CI, bukan dari uji Owner. Modul Central Kitchen, Log Produksi. **Belum terbukti** bug aplikasi.

- **Yang terlihat:** CI P21k run `48041575558` percobaan 4 (tiruan Safari HP): tes mengisi 1 "Tidak layak" lalu mengunggah foto QC, tetapi yang tersimpan 3 Layak, 0 Tidak layak.
- **Belum diketahui:** di langkah mana angka hilang; belum berhasil direproduksi (`docs/modul/platform/DEV-P21l.md`).
- **Cara melihat:** isi Layak jual dan Tidak layak, unggah foto, Simpan packing, cocokkan tabel hasil. Coba di iPhone.
- **Hasil diminta:** angka yang diketik selalu sama dengan yang tersimpan.
