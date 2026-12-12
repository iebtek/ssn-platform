# P52 · Pengaturan gaji (cabang `codex/p52`)

**Tujuan:** HRD bisa menjaga tarif Outlet dan CK serta pengecualian per karyawan dari satu tempat, supaya Rekap gaji dan payslip memakai dasar hitung yang sama.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, paket 7 di `docs/modul/hrd/antrean-m4-m6.md`, mockup final `docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html`, `docs/modul/hrd/referensi-review-m4/keputusan-review-m4.md` nomor 73, 76, 78, 89, 103, 106, 113. Cocokkan juga tab `Parameter` dan `Rekap_Gaji` di `docs/modul/hrd/rumus-sheet/rumus-master-hr.txt`, serta `SN-Sistem/src/payroll/Central Kitchen.js`.

## Butir (satu commit per butir)

1. **Domain + tes.** Definisikan kontrak tarif per periode untuk P53. Bedakan nominal kosong dari angka 0. Tarif khusus menggantikan tarif jam umum. Tunjangan jabatan khusus menggantikan standar SPV/Wakil SPV. CK tidak memakai tunjangan jabatan standar, uang makan atau denda atribut. Pertahankan satuan lembur Outlet per hari dan CK per jam dihitung per menit.
2. **Database + RLS + RPC.** Simpan tarif umum dan pengecualian per karyawan, termasuk Loyalitas, Setor tunai dan label tunjangan. Periksa `hrd.karyawan.tarif_jam_khusus` dan `setor_tunai_tetap` yang sudah dipakai Data Karyawan. Gunakan satu sumber nilai dan jaga kompatibilitas pembaca/pengisi lama. Simpan per tab secara utuh, audit perubahan dan sediakan pembacaan tarif menurut periode untuk P53/P54. Simpan dari layar berlaku mulai periode berjalan. Hasil yang sudah dibekukan P54/P57 tetap memakai tarif asalnya. Keputusan 124: HRD dan Owner menyunting, Manager hanya melihat, peran lain tanpa akses; tegakkan di RPC/RLS dan uji per peran. Gunakan tarif contoh fiktif. Baseline produksi diverifikasi PM dari Sheet.
3. **`gaji-atur` — Tarif umum (73, 76, 78, 106).** HRD › Gaji › Pengaturan gaji. Pakai tab garis bawah dan satu tabel Komponen, Team Outlet, CK, Keterangan, tanpa bilah filter di tab ini. Isi tarif per jam, transport dan uang makan per hari, lembur, tunjangan SPV/Wakil SPV, denda atribut. Tampilkan “tidak berlaku” untuk komponen CK yang dikecualikan. Satu Simpan dan Batal.
4. **`gaji-atur-orang` — Per karyawan (73, 89, 106, 113).** Satu tabel semua karyawan dalam cakupan gaji Outlet/CK. Pencarian nama serta filter Outlet/Jabatan di atas tab. Sunting langsung tunjangan jabatan khusus, Label tunjangan bebas, Loyalitas, Setor tunai, Tarif khusus. Label diteruskan ke rincian/payslip. Tampilkan nilai umum yang berlaku saat sel kosong. Satu Simpan dan Batal untuk perubahan sehalaman.

## Bergantung

- Tidak menunggu brief baru. Pakai `hrd.karyawan` dan `hrd.outlet` dari M1. P53 membaca kontrak tarif. Parameter jam kerja dan denda telat berasal dari P50.

## Wilayah berkas

- Halaman baru Pengaturan gaji di `apps/web/app/head-office/`, menu `apps/web/app/gaya/workspaces.ts`, `packages/domain/src/hrd/`, migrasi P52 `20261211005200`–`20261211005299`, tipe DB, tes serta DEV/QA P52. Periksa dampak kompatibilitas di `apps/web/app/head-office/data-karyawan/`.

## Selesai bila

- Tarif umum dan pengecualian tersimpan setelah muat ulang. Tes untuk SPV, Wakil SPV, CK berlabel khusus, override Rp0 dan pengosongan nilai lulus. Akses tulis tanpa hak ditolak server.
- Kedua layar sesuai mockup, memakai tabel bersama, pagination bersyarat, satu pesan per aksi, dan tabel HP bisa digeser dengan kolom pertama beku. Ikuti `docs/panduan/desain-kartu-ringkasan.md` untuk kartu ringkasan yang dipakai.

## Cara uji Owner

- Di HP, buka Pengaturan gaji. Ubah satu tarif contoh, lalu isi label tunjangan CK dan tarif khusus satu karyawan fiktif. Simpan, muat ulang, lalu kosongkan tarif khusus dan cek tarif umum kembali berlaku.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar.

### Tarif umum — Pengaturan gaji

[![Mockup Tarif umum — Pengaturan gaji](../modul/hrd/referensi-mockup/p52/gaji-atur.png)](../modul/hrd/referensi-mockup/p52/gaji-atur.png)

### Tarif per karyawan — Pengaturan gaji

[![Mockup Tarif per karyawan — Pengaturan gaji](../modul/hrd/referensi-mockup/p52/gaji-atur-orang.png)](../modul/hrd/referensi-mockup/p52/gaji-atur-orang.png)

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html) — GitHub menampilkan kode sumbernya.
