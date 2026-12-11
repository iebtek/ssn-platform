# P58 · Payslip, Payslip saya, Kirim ke WA (cabang `codex/p58`)

**Tujuan:** karyawan bisa melihat slip gajinya sendiri di aplikasi begitu gajinya lunas, tanpa HRD mengirim PDF satu per satu, dan Finance cukup memberi tahu lewat WA dengan tautan ke slip itu.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, `docs/modul/hrd/DEV-P54.md` (komponen format payslip + pita Draf), `DEV-P57.md` (status TF). Mockup: layar di butir. Keputusan 39, 67, 72, 79, 97, 98, 99, 105, 109. Perilaku lama: `SN-Sistem/docs/modul/payroll/PRD.md` (templat `P_TemplateWA`).

## Butir (satu commit per butir)
1. **Terbit per orang** (79 B, menggantikan 38 B dan 41 B): payslip satu orang satu periode terbit saat TF 2 orang itu Sudah dibayar di P57. Saat terbit, isi slip disimpan beku (angka, baris, tanggal TF 1/TF 2, mode Outlet/CK) supaya tidak berubah bila data hitung berubah kemudian. Membatalkan TF 2 **tidak** menghapus slip yang sudah terbit (keterangan `payslip-saya`). **Revisi (Owner 11 Des, 121 B):** bila angka orang itu untuk periode yang sama berubah setelah slip terbit (mis. penyesuaian P55), server menerbitkan versi baru dengan tanda **Revisi n** dan jam terbitnya; versi lama tetap tersimpan dan bisa dilihat HRD/Manager/Owner; karyawan melihat versi terbaru di Payslip saya. Lonceng memberi tahu karyawan saat revisi terbit. Aturan di `packages/domain` + tes; terbit ditegakkan server (RPC/trigger), jam terbit dari server.
2. **Rincian gaji sesudah terbit** (`payslip`, `payslip-ck`): kartu Payslip menampilkan Status (Belum terbit / Terbit) dan tanggal terbit; sesudah terbit kop "SLIP GAJI KARYAWAN" menggantikan pita Draf (109) memakai komponen P54, tidak membuat format baru. **Unduh PDF** memakai tampilan yang sama (pola cetak `central-kitchen/_bersama/pdf-cetak`), nonaktif selama Belum terbit dengan tooltip "Tersedia setelah payslip terbit". Baris bernilai kosong disembunyikan.
3. **Team Outlet › Data diri › Payslip saya** (`payslip-saya`, `payslip-saya-kosong`): hanya slip milik sendiri, termasuk SPV dan Wakil SPV (39 A); tabel Periode · Status · Aksi (Lihat slip, Unduh PDF) memakai tabel bersama; slip terpilih tampil di bawah; karyawan CK melihat mode CK. Keadaan kosong: "Belum ada payslip · Payslip muncul setelah TF 2 gajimu dibayar." RLS: karyawan hanya membaca slip terbit miliknya; HRD, Manager, Owner, Finance membaca semua dari Rincian gaji.
4. **Kirim ke WA** (`transfer-wa`, `transfer-menu`): butir menu ⋯ baris tab Gaji TF 2 di P57, hanya bila TF 2 Sudah dibayar dan nomor HP ada; ikon gelembung chat yang sudah ada (99). Popup memakai `central-kitchen/_bersama/dialog-kirim-wa.tsx` dengan **pilihan baru tanpa lampiran** (98 A): judul, Penerima + nama, nomor, Pesan yang bisa disunting, Batal, Kirim ke WA; di HP muncul dari bawah. Kirim membuka WhatsApp dengan nomor dan pesan terisi, tidak mengirim otomatis. Pemakai lama dialog (dengan PDF) tidak berubah perilakunya.
5. **Templat pesan** (72 A): kalimat dari `P_TemplateWA` Sheet disimpan sebagai pengaturan dengan isian nama panggilan, periode, dan tautan aplikasi menu Payslip saya (bukan tautan PDF); nilai awal mengikuti teks contoh mockup tanpa nama orang. Aplikasi **tidak melacak** WA terkirim: tanpa kolom dan filter WA (97 menggantikan "filter Belum dikirim WA" di 79).
6. **Lonceng**: "Payslip <periode> sudah terbit" ke karyawan pemilik saat terbit (fungsi pemberitahuan yang ada).

## Bergantung
P54 (Rincian gaji, komponen payslip), P57 (status TF 2, menu ⋯). Nomor HP dari Data Karyawan (M1, sudah ada).

## Wilayah berkas
`apps/web/app/outlet/payslip-saya/**`, menu Team Outlet (Data diri), halaman Rincian gaji P54 (kartu Payslip saja), menu ⋯ tab Gaji TF 2 di `head-office/transfer-karyawan/**`, `central-kitchen/_bersama/{dialog-kirim-wa,kirim-wa}.tsx` (pilihan tanpa lampiran), `packages/domain` (berkas baru payslip), migrasi rentang P58, tipe database, tes, hub (popup WA tanpa lampiran).

## Selesai bila
- Tes server: slip belum terbit tidak terbaca karyawan; karyawan A tidak bisa membaca slip B (termasuk SPV di Outlet yang sama); batal TF 2 tidak menghapus slip terbit; terbit dua kali tidak membuat slip ganda.
- PDF sama isinya dengan tampilan; tes dialog WA lama (dengan PDF) tetap lulus.
- Tangkapan 360/1280 px untuk lima layar; hub memuat popup WA tanpa lampiran.
- `docs/modul/hrd/DEV-P58.md`, `QA-P58.md`.

## Cara uji Owner
Staging: sebagai Finance, tandai TF 2 satu karyawan tes Sudah dibayar. Buka Rincian gaji orang itu → kop slip muncul, Unduh PDF aktif. Menu ⋯ → Kirim ke WA → WhatsApp terbuka di HP dengan pesan dan tautan. Masuk sebagai karyawan tes itu di HP → Data diri › Payslip saya → slip tampil, Unduh PDF jalan. Masuk sebagai karyawan lain → slip orang tadi tidak terlihat.
