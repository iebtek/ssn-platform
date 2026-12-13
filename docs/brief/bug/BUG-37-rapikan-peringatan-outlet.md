# BUG-37 · Rapikan Peringatan Outlet di Jadwal

Temuan Owner · 13 Des 2026, Alur 2. Termasuk [P86](../P86-revisi-uji-alur2.md), Locked 14 Des 2026.

**Tujuan:** memperjelas peringatan tanpa mengubah perhitungan, kewenangan atau aturan simpan.

## Cara melihat

HRD → Jadwal → pilih Outlet. Contoh kasus: susunan pimpinan belum lengkap, ada hari tanpa SPV/Wakil SPV dan jumlah orang kurang. Ikon jam saat ini berada di tengah tinggi daftar. Teks penjelas tanda minus juga menambah baris di atas peringatan.

## Hasil yang diminta

- Ikon peringatan rata dengan judul Peringatan Outlet, rincian rata dengan teks judul, tanpa daftar bertingkat atau titik yang bergeser. Laptop: label dan isi dua kolom. HP: label di atas isi, tanggal dan hitungan tetap terbaca.
- Pertahankan semua jenis peringatan dari aplikasi, termasuk kelengkapan SPV/Wakil SPV, hari tanpa pimpinan, aturan Jumat dan kekurangan orang. Jangan menyalin angka contoh atau menjadikan peringatan sebagai larangan baru.
- Pada desain simulasi tujuh hari, pisahkan “Jika disimpan” dari “Hanya simulasi”. Hilangkan keterangan tanda minus hanya jika tidak ada lagi hari yang disamarkan karena versi berikutnya. Masa berlaku tetap dijelaskan satu kali di bawah kartu Analisa. Jangan mengubah pesan di layar lain.

## Acuan kode

`apps/web/app/head-office/jadwal/page.tsx:219–229`, `apps/web/app/central-kitchen/_bersama/induk.tsx:107–125`, `packages/domain/src/hrd/jadwal.ts:104–117`. Mockup lokal `docs/modul/hrd/referensi-mockup/mockup-revisi-uji-alur2.html` bagian Jadwal.

## Tangkapan

Lampiran Owner 404 berada di luar repo karena pemeriksa izin menolak penyalinan. Lihat percakapan revisi Alur 2 tanggal 13 Des 2026.
