# P75 — Denda telat tetap berlaku saat banding lupa absen disetujui

**Tujuan:** hitungan jam absen (P47) dan hitungan gaji (P53) memakai aturan denda telat yang sama, supaya angka di aplikasi tidak berbeda dari gaji.

**Keputusan Owner 12 Des 2026:** banding "lupa absen" yang disetujui tidak menghapus denda telat (ikut Sheet). Denda telat hanya hilang lewat banding **Telat** yang disetujui. Keputusan 137 dan 138 tidak berubah.

## Lingkup

1. **Domain.** Di `packages/domain/src/hrd/jam-absen.ts`, `menitTelatGaji` (dan `telatBerat` yang turun darinya) tidak lagi nol hanya karena banding lupa absen. Contoh: jadwal masuk 09.45, toleransi 5 menit, masuk 10.06, pulang kosong, banding lupa absen disetujui → hadir, jam penuh seperti sekarang, `menitTelatGaji` 21, telat berat. Jam masuk kosong → telat tetap 0. Banding Telat disetujui → tetap 0.
2. **Rapikan P53.** `rumus-gaji.ts` sekarang menimpa `menitTelatGaji` sendiri karena perbedaan ini. Sederhanakan bila sudah tidak perlu. Hasil tes dan uji mundur P53 tidak boleh berubah.
3. **Tes.** Tambah kasus di `jam-absen.test.ts` untuk tiga contoh pada butir 1. Jangan melemahkan tes lama; bila ada harapan tes yang berubah, sebutkan alasannya di DEV.
4. **Dokumen.** Perbarui `docs/modul/hrd/DEV-P47.md` dan butir 1 "Perlu keputusan Owner" di `DEV-P53.md` menjadi sudah diputuskan. Tulis `docs/modul/hrd/DEV-P75.md` dan `QA-P75.md`.

## Periksa juga

- Cari semua pemakai `menitTelat`, `menitTelatGaji`, dan `telatBerat` (aplikasi, fungsi SQL, tes). Pemeriksaan PM: layar aplikasi belum memakai `menitTelatGaji`/`telatBerat`, dan tidak ada fungsi SQL yang menghitungnya. Verifikasi; bila ternyata ada layar yang berubah, sebutkan di DEV dan sertakan tangkapan 360 dan 1280 px.
- Sisa keputusan gaji di DEV-P53 (butir 2–7) **tidak** diubah di tugas ini.

## Selesai bila

- Ketiga contoh lulus, tes P47 dan P53 lulus, `typecheck`, `lint`, `test`, `build` lulus, CI cabang hijau.
- Satu commit per butir di cabang `codex/p75`, lalu push. Jangan gabung ke `main`.

## Cara uji

Tes otomatis. Tidak ada layar baru untuk dicoba Owner.
