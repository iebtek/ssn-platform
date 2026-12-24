# P143 · Tahap Log Produksi dan warna langkah (cabang `codex/p143`)

**Tujuan:** tahap menunjukkan pekerjaan yang harus dilakukan sekarang, dan warna langkah sama di semua layar.

Status: **LOCK P143 oleh Owner 24 Des 2026**. Keputusan Owner 24 Des 2026: 200 A, 201 A, 202 A, 203 A, dan kuning lembut. Sampai Staging, tanpa Production. Menggantikan tiga tahap P134.

Dependensi: P136, P137, P138, dan P140 sudah digabung ke `main`.

## Cara uji Owner (Staging)
1. Buat Log Produksi, simpan hasil masak. Status dan tahap langsung **Dipacking**.
2. Simpan packing, sisakan sedikit. Status dan tahap langsung **Periksa**. Tambah packing masih bisa.
3. Selesaikan Log. Semua tahap hijau bercentang.
4. Buka Log Sub Produk: setelah hasil masak disimpan langsung **Periksa**, tahap tengah "Tanpa packing".
5. Cek label yang sama di daftar Log, saringan Status, kartu Produksi hari ini, Layar produksi, dan Beranda.
6. Buka Absenkan teman, Freelance, Periode gaji, form pendaftaran, dan baca nota AI: langkah berjalan kuning lembut, selesai hijau bercentang.

## Acuan
Hub `docs/panduan/design-system/langkah-proses.html` (sudah diperbarui). Gambar di `docs/modul/produksi-ck/referensi-p143/`, data contoh:

![Dipacking](../modul/produksi-ck/referensi-p143/dipacking-1280.png)
![Periksa, masih ada sisa](../modul/produksi-ck/referensi-p143/periksa-sisa-1280.png)
![Periksa di HP](../modul/produksi-ck/referensi-p143/periksa-sisa-360.png)

## A. Tahap Log Produksi
| Keadaan data | Tahap dan label |
|---|---|
| Belum disimpan, atau sedang mengubah hasil masak | Dimasak |
| Hasil masak tersimpan, ada hasil layak yang bisa dikemas, belum ada packing | Dipacking |
| Minimal satu packing tersimpan, walau masih ada sisa | Periksa |
| Isian Tambah packing atau Ubah packing sedang terbuka | Dipacking; Batal kembali ke Periksa |
| Sub Produk, atau hasil layak 0, setelah hasil masak tersimpan | Periksa, tahap tengah "Tanpa packing" |
| Diselesaikan | Selesai |
| Void | tahap yang pernah dilalui abu-abu, lalu Void bersilang merah |

1. Status di database **tidak diubah**. Buat satu fungsi pemetaan tampilan di `packages/domain/src/produksi/log.ts` dan pakai di semua tempat; jangan menghitung ulang per layar. Nilai "Dimasak"/"Dipacking" yang dipakai logika (misalnya boleh packing) tetap memakai status asli.
2. Detail: `form-log.tsx` (`tahapAktif`, `tahapJalan`, `tahapVoid`, pesan simpan). Pesan: "Hasil masak tersimpan. Lanjut packing.", "Packing ke-n tersimpan. Periksa lalu selesaikan Log.", Sub Produk "Hasil masak tersimpan. Periksa lalu selesaikan Log." Peringatan bahan minus jadi baris sendiri. Di Periksa ada kalimat pendek seperti gambar.
3. Label "Periksa" memakai ungu yang sudah ada, ikon papan bercentang, di `lencana.tsx` dan `_bersama/status.tsx`.
   Tambahkan juga contohnya di Hub `status.html`.
4. Ikut label baru: daftar Log dan saringannya, `kartu-produksi.tsx`, `hari-ini.ts`, `ringkasan-harian.ts`, `layar/page.tsx`, cetak Log, dan Beranda CK (`sedang dipacking … · perlu diperiksa …`). Urutan Layar produksi: Dipacking, Periksa, Belum dicatat, Selesai.
5. Karena Log yang tersimpan tidak pernah lagi berlabel Dimasak, pilihan "Dimasak" di saringan dan angka "sedang dimasak" di Beranda dihapus. Jumlah batch "dimasak … dari rencana …" tetap.
6. Angka Beranda dihitung server. Bila butuh perubahan fungsi, buat migrasi baru yang hanya menambah hitungan; jangan mengubah data atau migrasi lama.

## B. Warna langkah di 8 layar
Log Produksi (`_bersama/status-dokumen.tsx`), AI membaca nota (`faktur-pembelian/progres-nota.tsx`), Absenkan teman dan Freelance (`_hrd/absensi/stepper.tsx`), Onboarding Beranda Crew (`_hrd/progres-onboarding.tsx`), Periode gaji (`head-office/periode-gaji/periode.tsx`, juga versi HP), form pendaftaran (`head-office/data-karyawan/form-pengajuan.tsx`), status pendaftaran (`masuk/pendaftar/page.tsx`).
- Berjalan: `border border-warning-foreground/40 bg-warning text-warning-foreground`, tanpa lingkar luar, nama hitam tebal.
- Selesai: hijau bercentang yang sama. Belum: abu-abu bernomor. Bermasalah, "Tanpa packing", dan Void tetap.
- Simpan kelasnya di satu tempat bersama. Bentuk, ukuran, dan urutan stepper tidak diubah.
- **Tidak ikut:** tombol, menu aktif, tab, tujuan terpilih di Checkpoint, onboarding di Data Karyawan.

## Batas
Hitungan stok, modal, waste, hak akses, dan alur simpan tidak berubah. Hasil sampingan, tautan Stok Terbuang, info telat input, dan susunan cetak **tidak ada di gambar, tetapi harus tetap ada**.

## Tes
- Tes fungsi pemetaan untuk setiap baris tabel A, termasuk hasil layak 0 dan Void dari tiap keadaan.
- Sesuaikan tes yang menyebut Dimasak/Dipacking (cari di `tests/`), jangan dilonggarkan. Satu alur penuh Produk dan Sub Produk di 360 dan 1280.
- Kontras angka langkah minimal 4,5:1, terang dan gelap.

## Laporan
`docs/modul/produksi-ck/DEV-P143.md` dan `QA-P143.md`: tempat label berubah, gambar 360 dan 1280 per layar bagian B, dan yang belum teruji.
