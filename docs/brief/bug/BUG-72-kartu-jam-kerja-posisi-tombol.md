# BUG-72 · Kartu Jam kerja hari ini: tombol aksi rata tengah vertikal

**Status:** Draf · belum Lock (18 Des 2026). **Modul:** HRD (Beranda Absen Crew). **Asal:** temuan uji (#571, #581).

**Tujuan:** tombol Absen masuk/pulang berada di posisi yang konsisten di semua keadaan kartu, tidak menempel di bagian atas.

## Temuan Owner
"Absen masuk terlalu ke atas", dan pada keadaan libur juga masih terlalu atas.

## Tangkapan
![Libur hari ini: tombol Absen pulang terlalu atas](../../modul/ui/referensi-kumpulan-bug/batch-18des/ui-581-jam-kerja-libur.png)

## Keputusan Owner (2 A, 18 Des 2026)
Konsep A: tombol **rata tengah vertikal** terhadap seluruh isi kartu, sama di Masuk, Pulang, Libur, dan Belum diatur. Di HP tombol selebar isi di bawah jadwal/lencana/skala/catatan. Di laptop kolom kanan untuk aksi; skala jam di kolom isi; pesan Libur ("Tetap absen akan ditandai…") pindah dari bawah tombol ke kolom isi. Keadaan Libur sebelum masuk tampil **tanpa** lencana "Belum absen" (sesuai mockup).

## Acuan kode (`origin/main` 2550aa2d)
- `apps/web/app/_hrd/absensi/depan.tsx` ±266-296 (`KartuJamKerja`; `aksi={...}` ke `KartuRingkasHariIni`).
- `apps/web/app/central-kitchen/_bersama/kartu-ringkas-hari-ini.tsx` (grid `grid-cols-[minmax(0,1fr)_auto]`, `items-center`, kepala dan aksi). Komponen bersama: tambahkan slot aksi khusus **tanpa mengubah default pemakai lain**; uji semua pemakai. Ikuti `docs/panduan/desain-kartu-ringkasan.md`.
- Teks di kode "Tetap absen akan ditandai Perlu dicek setelah masuk dan pulang tercatat, kecuali lembur disetujui." tidak punya tanda titik setelah "ditandai"; perbaiki kalimat tanpa mengubah maknanya.

## Hasil diminta
Terapkan konsep A di laptop dan HP, kelima keadaan (normal sebelum/sesudah masuk, Libur tanpa lencana, Libur + Masuk 13.05, Belum diatur dengan tombol nonaktif). Tinggi tombol 44 px tetap. Hub: catat perataan tombol di kartu Jam kerja.

## Tidak termasuk
Aturan absen, logika libur/konfirmasi, kartu ringkasan lain.

## Cara uji Owner
Beranda Absen Crew: jadwal normal (Absen masuk), sudah masuk (Absen pulang), hari libur sebelum dan sesudah masuk. Tombol sejajar pusat kartu di laptop (tidak menempel atas); di HP penuh lebar di bawah isi.

## Mockup
Disetujui: [`mockup-kartu-jam-kerja.html`](../../modul/ui/referensi-mockup/batch-18des/draf/mockup-kartu-jam-kerja.html) konsep A, catatan [`-catatan.md`](../../modul/ui/referensi-mockup/batch-18des/draf/mockup-kartu-jam-kerja-catatan.md).
![Semua keadaan laptop](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/kartu-jam-kerja-semua-1280-terang.png)
![Semua keadaan HP](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/kartu-jam-kerja-semua-360-terang.png)

## Dependensi dan bukti
Bukti 1280×720 dan 360×800 terang/gelap; ukur pusat tombol vs pusat kartu (toleransi ≤1 px); tes Playwright; pemakai `KartuRingkasHariIni` lain tidak berubah.
