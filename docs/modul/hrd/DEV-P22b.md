# DEV P22b — Kartu ringkasan dan Onboarding

- `KartuRingkasBertab` mengambil pola tab, fokus keyboard, penyimpanan tab, dan gradasi dari Ringkasan Faktur. `TabelKartuRingkas`, `AksiKartuRingkas` dan `CatatanKartuRingkas` mengambil bentuk tabel laptop, daftar HP, aksi teks, dan catatan dari kartu PO belum difakturkan. Keduanya memakai tabel dasar bersama tanpa pagination. Props `RingkasanFaktur` tetap.
- Tab PO mempertahankan latar panel yang sudah ada demi tampilan yang sama. Panel Data Karyawan dan Perlu cek harga transparan sehingga gradasi pembungkus terlihat utuh. Kartu PO tetap mempertahankan pesan kosong dan tautan untuk PO yang lebih lama.
- Ringkasan Data Karyawan memakai varian `Status` bersama. Nama tab pendek di HP, tanggal menampilkan tahun hanya jika berbeda dari tahun saat ini di WIB, dan catatan SOP digabung di bawah tabel ketika terbuka. Tiap tab kosong mempertahankan angka, bilah, dan legenda dengan tombol lipat disembunyikan.
- Detail mengikuti mockup `a-detail` dan `a-detail-sop`. Bulatan nomor dan centang sama besar. Pada langkah baca kosong, pesan kecil berada di bawah nama dan aksi Atur dokumen memakai tombol outline kecil seperti Lihat SPK. Tindakan, dialog, dan hak akses tetap memakai alur P22.
- Dokumen menghapus tombol pintas Template SPK. Kategori Template dan pengaturan melalui baris dokumen tetap tersedia. Perubahan ini tidak memerlukan migrasi.

## Sisa untuk PM

Kartu berikut masih memakai panel bersama `KartuRingkasHariIni` dengan rincian lokal. Berkasnya berada di luar wilayah P22b.

- `apps/web/app/central-kitchen/stok-opname/kartu-opname-hari-ini.tsx:83` — Opname hari ini.
- `apps/web/app/central-kitchen/log-produksi/kartu-produksi.tsx:96` — Produksi hari ini.
- `apps/web/app/_finance/kartu-jatuh-tempo.tsx:13` — Jatuh tempo.
- `apps/web/app/_finance/laporan-pembayaran.tsx:83` — Dibayar.
