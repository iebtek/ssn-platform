# BUG-73 · Freelance Crew: kartu lebar di bawah tabel, dua pilihan, daftar hanya data freelance

**Status:** Draf · belum Lock (18 Des 2026). **Modul:** HRD (Absen Crew). **Asal:** temuan uji (#572, #573). Pasangan data: BUG-74.

**Tujuan:** Crew menemukan jalur Freelance dengan jelas dan tidak membuat data freelance ganda; Crew hanya melihat data freelance, bukan data absen freelance (itu hanya untuk HRD/Owner di Head Office).

## Temuan Owner
- Tombol Freelance kurang terlihat.
- Tabel di menu Crew harusnya hanya data freelance, bukan data absen freelance (hanya terlihat HRD di menu HO).
- Alur seperti Apps Script: begitu klik Freelance muncul dua pilihan, **sudah pernah daftar** atau **belum pernah daftar**, supaya anak freelance yang sudah punya data tidak dibuatkan data baru lagi.

## Tangkapan
![Absenkan teman: tombol Freelance kecil di bawah tabel (nama disamarkan)](../../modul/ui/referensi-kumpulan-bug/batch-18des/ui-582-absenkan-teman-disamarkan.png)

## Keputusan Owner (1 B dan 5 A, 18 Des 2026)
Konsep **A** untuk penempatan: **kartu lebar di bawah tabel** "Pilih teman" (ikon + teks pendek) menggantikan tombol outline kecil. Isinya membuka layar **Absen freelance** dengan catatan "Untuk siapa pun yang tidak ada di daftar nama outlet ini, termasuk Crew outlet lain yang membantu. Dibayar per jam lewat HRD." dan dua kartu pilihan:
1. **Sudah pernah terdaftar**: pencarian + tabel **Nama, Outlet terdaftar, Tanggal daftar, Aksi**. Tanpa kolom/filter Status, Masuk, Pulang. Per baris hanya aksi yang tersedia (Masuk **atau** Pulang); tanpa aksi = tanpa tombol.
2. **Belum pernah terdaftar**: formulir biodata (Nama, Bank/e-wallet, Nomor rekening, Atas nama, Nomor WhatsApp). Bila nama sudah terdaftar: satu galat di dekat isian dengan jalan keluar **Pilih dari daftar** (membuka pencarian dengan nama terisi).
**Nama satu kata tetap boleh** (aturan P105 tidak berubah). Aturan database nama, WhatsApp, dan rekening ganda tetap.
Keputusan teknis Orchestrator: menu samping Freelance (`apps/web/app/gaya/workspaces.ts:108`) membuka layar dua pilihan yang sama; kartu "Belum pernah terdaftar" hanya untuk yang boleh mendaftar sekarang (`bolehDaftar`: Crew dan Owner), peran lain hanya "Sudah pernah terdaftar".

## Acuan kode (`origin/main` 2550aa2d)
- `apps/web/app/_hrd/absensi/teman.tsx:78-80` (tombol Freelance sekarang).
- `apps/web/app/outlet/freelance/page.tsx` (`DaftarFreelance`: `TabelCK` 6 kolom, `ProductFilter` Status, `TombolAksi` "Daftar freelance baru", antrean offline), `formulir.tsx` (biodata), `shift.tsx`, `antrean.ts`, `data.ts`, `status.tsx`.
- HO: `apps/web/app/head-office/freelance/page.tsx` tidak berubah (data absen lengkap tetap di sana).
- Referensi alur lama: `SN-Sistem/src/ui/view-absen.html` 28-47, `src/ui/js-absensi.html` 355-420. Aturan satu kata mengikuti P105 (`20261221010500_hrd_freelance_nama_satu_kata.sql`), bukan syarat dua kata Apps Script.

## Hasil diminta
Terapkan alur dan tabel di atas, laptop dan HP (tabel melebar ke samping, kolom pertama beku, Aksi kanan). Pertahankan antrean offline, pesan "Absen tertunda…", selfie/shift (`shift.tsx`), aturan akses peran, dan satu pesan per aksi. Tabel tetap `TabelCK`; pagination hanya bila baris melebihi ukuran halaman terkecil. Hub: tambahkan kartu navigasi lebar (usulan Hub di catatan mockup) dan pasangan kartu pilihan besar.

## Tidak termasuk
Memberi akses data absen freelance ke Crew (justru dibatasi, lihat BUG-74), mengubah aturan nomor ganda, syarat dua kata, tarif/jam dibayar, tampilan HO.

## Cara uji Owner
Crew di outlet: Absenkan teman → kartu Freelance terlihat di bawah tabel → dua pilihan. Sudah pernah terdaftar: cari nama, tabel hanya 3 kolom data, tombol Masuk/Pulang sesuai keadaan. Belum pernah terdaftar: isi nama yang sudah ada → muncul galat dan "Pilih dari daftar". Owner, HRD/Manager: pilihan sesuai peran. HP 360 dan laptop.

## Mockup
Disetujui: [`mockup-freelance-absen.html`](../../modul/ui/referensi-mockup/batch-18des/draf/mockup-freelance-absen.html) konsep A, catatan [`-catatan.md`](../../modul/ui/referensi-mockup/batch-18des/draf/mockup-freelance-absen-catatan.md).
![Penempatan A laptop](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/freelance-teman-a-1280-terang.png)
![Penempatan A HP](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/freelance-teman-a-360-terang.png)
![Dua pilihan](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/freelance-dua-pilihan-1280-terang.png)
![Dua pilihan HP](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/freelance-dua-pilihan-360-terang.png)
![Sudah pernah terdaftar](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/freelance-daftar-1280-terang.png)
![Sudah pernah terdaftar HP](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/freelance-daftar-360-terang.png)
![Belum pernah terdaftar](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/freelance-biodata-1280-terang.png)
![Nama sudah terdaftar](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/freelance-nama-ganda-1280-terang.png)

## Dependensi dan bukti
Dikerjakan bersama atau sebelum BUG-74 (tabel Crew tidak boleh bergantung pada `status/masuk/pulang`). Bukti per layar dan peran (Crew, Owner, HRD/Manager), data sintetis di ambang/atas ambang/panjang, 1280×720 dan 360×800, terang/gelap. Tes Playwright gagal sebelum, lulus sesudah.
