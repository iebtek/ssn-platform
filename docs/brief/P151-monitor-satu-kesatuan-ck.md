# P151 · Monitor, stok minimum, dan jadwal opname satu kesatuan (cabang `codex/p151`)

**Tujuan:** Bahan Baku CK sama dengan mockup Outlet yang disetujui Owner: bahan yang tidak dimonitor tidak ditagih minimum maupun opname.

Status: **LOCK P151 oleh Owner 25 Des 2026** (208 A), sampai Staging. Tanpa Production.

Dependensi: P136, P140, dan P143 sudah digabung ke `main`.

## Cara uji Owner (Staging)
1. Buka Bahan Baku CK yang punya jadwal opname. Matikan **Monitor**: stok minimum dan frekuensi opname hilang. Simpan.
2. Buka Stok Opname dan Beranda: bahan itu tidak ada di jadwal hari ini.
3. Nyalakan Monitor lagi: angka minimum dan jadwal lama muncul kembali. Simpan, bahan kembali ke jadwal.
4. Buka bahan yang sejak dulu berjadwal: Monitornya sudah menyala sendiri dan jadwalnya tidak hilang.

## Acuan (mockup Outlet, data contoh)
![Monitor menyala](../modul/produksi-ck/referensi-p144/monitor-nyala-1280.png)
![Monitor mati](../modul/produksi-ck/referensi-p144/monitor-mati-1280.png)
![Monitor menyala di HP](../modul/produksi-ck/referensi-p144/monitor-nyala-360.png)

Yang ditiru hanya kartu Persediaan. Judul kartu tetap "Persediaan"; bagian lain formulir CK tidak diubah.

## Hasil diminta
1. **Formulir** (`bahan-baku/form.tsx`, kartu Persediaan): satu baris di laptop, bersusun rapat di HP. Monitor mati menyembunyikan Min dan Frekuensi opname. Isian yang tersembunyi tidak menahan Simpan, dan nilai lamanya tetap ikut tersimpan (perhatikan `min` dan input `jadwal` yang dibaca dari form).
2. **Jadwal opname:** migrasi baru mengganti `public.ck_opname_hari_ini` supaya bahan hanya masuk bila `monitor` menyala. Produk dari Acuan Produksi tidak berubah. Beranda ikut lewat fungsi yang sama; pastikan hitungannya cocok. Hak akses fungsi tetap sama.
3. **Data lama (208 A):** di migrasi yang sama, nyalakan `monitor` sekali untuk bahan yang belum dihapus, punya `frekuensi_opname` berupa objek, dan `monitor` mati. Hanya kolom itu; stok, minimum, dan jadwal tidak disentuh. Status stok tersimpan (`ck.stok_saldo.status_stok`) dihitung ulang untuk bahan yang berubah, dengan rumus yang sudah ada.
4. **Tampilan Min:** bahan ber-Monitor mati menampilkan "—" di tempat yang menampilkan Min (Inventori Stok daftar dan detail, bila ada) dan tidak pernah "Menipis". Stok minus tetap ditandai.
5. Impor data awal dan pembuatan bahan baru: Monitor bawaan tetap mati. Jadwal yang diisi saat Monitor mati tidak mungkin dari formulir; dari jalur lain tetap tersimpan tetapi tidak aktif.

## Batas
Tidak mengubah hak akses, Acuan Produksi, dokumen Stok Opname yang sudah ada, hitungan stok, atau pencarian barang saat membuat opname manual: bahan ber-Monitor mati tetap bisa diopname dengan tangan.

## Tes
- pgTAP: Monitor mati tidak masuk jadwal, menyala masuk, Produk tidak terpengaruh, dan migrasi data hanya mengubah bahan yang dimaksud (sebelum dan sesudah).
- Browser 360 dan 1280: mati, simpan, buka lagi, nyalakan, nilai lama kembali.
- `p13a`, `p13b`, `p9d`, `p3` memakai bahan berjadwal tanpa `monitor`: lengkapi data ujinya, jangan melonggarkan pemeriksaannya.

## Laporan
`docs/modul/produksi-ck/DEV-P151.md` dan `QA-P151.md`: jumlah bahan yang Monitornya dinyalakan di database lokal, gambar 360 dan 1280, dan yang belum teruji.
