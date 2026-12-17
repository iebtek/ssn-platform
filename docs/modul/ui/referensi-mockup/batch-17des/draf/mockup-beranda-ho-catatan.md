# Beranda Head Office

Draf untuk review Owner, 17 Des 2026. Acuan baru: `acuan/560-beranda-central-kitchen-acuan.png` untuk pola Beranda dan `acuan/559-beranda-ho-konsep-lama.png` untuk isi awal. Rute dicocokkan dengan `apps/web/app/gaya/workspaces.ts` pada salinan bersih `origin/main`.

- Satu konsep: judul besar, tanggal/diperbarui di kanan, subjudul Perlu tindakan hari ini, lalu empat kartu ringkasan divisi dan satu baris Akses lainnya.
- Setiap kartu memakai pola KartuRingkasHariIni/Kartu angka: label kecil, lencana kiri atas, angka besar dengan satuan, satu keterangan, dan satu tautan langsung.
- Simulasi peran menampilkan keadaan penuh untuk Owner dan keadaan akses terbatas untuk HRD, Finance, Maintenance, dan Logistik. Divisi tanpa akses tetap tampil redup, angkanya `—`, keterangannya `Tidak ada akses`, dan tautannya diganti gembok serta tidak dapat diklik atau difokuskan. Enam tautan Akses lainnya memakai izin divisi yang sama. Owner bisa membuka semua; Finance, misalnya, melihat tiga tautan HRD dalam keadaan terkunci.

## Sumber angka sintetis

| Di mockup | Menu sumber | Cara baca angka |
| --- | --- | --- |
| HRD · 6 pengajuan | HRD → Verifikasi pengajuan | Hitung pengajuan berstatus `Menunggu HRD`; tautan memakai `?status=menunggu`. |
| Maintenance · 0 laporan | Maintenance → Maintenance | Hitung laporan berstatus `Perlu validasi`; data contoh bernilai 0. |
| Logistik · 3 / 5 outlet | Logistik → Checkpoint Logistik → Pantau | Kartu Rute hari ini menghitung outlet tercatat dan total outlet terjadwal; data contoh 3 dari 5. |
| Finance · 2 kompensasi | Finance → Pembayaran karyawan → Kompensasi | Hitung transaksi `Belum dibayar` pada tab Kompensasi; jalur aplikasi tetap `/head-office/transfer-karyawan/?tab=kompensasi`. |

Angka hanya tampil saat peran simulasi memiliki akses divisinya. Kartu tidak mengambil angka divisi lain untuk menyiratkan perubahan hak data. Urutan Finance: Pembayaran Supplier, Pembayaran karyawan, Pengaturan Wallet. Pembayaran Supplier sudah mewakili laporan yang digabung.

## Hub dan perbedaan

Gradasi merah 7%, bayangan kartu ringkasan `shadow-md`, angka tabular, lencana status, tombol outline 36 px, kartu dua kolom HP, dan urutan aksi mengikuti Hub serta `kartu-ringkas-hari-ini.tsx`. Penyederhanaan tanpa grafik dan tanpa daftar panjang mengikuti acuan 560.

**Usulan untuk Hub** · pola satu tautan tujuan di kartu divisi dan keadaan kartu tanpa akses dengan lencana gembok. Simulasi peran dan warna hitam pada opsi terpilih hanya alat review, bukan kontrol aplikasi. Opsi terpilih memakai latar token foreground dan teks token background; keputusan lintas pemakai masih milik Owner.

Berkas `e-beranda-ho-konsep-2-*` di folder bukti tetap ada sebagai bukti lama dan **usang**, tidak dipakai untuk review revisi ini.

## Bukti

PNG `bukti/e-beranda-ho-*` yang baru dirender memuat satu konsep pada Chrome headless 1280×720 dan Playwright HP 360×800, terang dan gelap, termasuk peran Owner dan peran terbatas, tooltip akses, serta fokus dan penguncian tautan. Data contoh tidak dimuat dari Staging. Belum diuji di HP fisik.

Untuk Maintenance tanpa akses, lencana di samping judul memakai ikon gembok saja agar tetap sebaris pada HP. Keterangan kartu dan label aksesibilitas tetap menyatakan “Tidak ada akses”.
