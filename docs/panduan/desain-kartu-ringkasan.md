# Desain kartu ringkasan (wajib untuk semua menu)

> Owner 8 Des 2026. Contoh visual (dengan tab, tanpa tab, kosong, HP): `docs/panduan/referensi-kartu/desain-kartu-ringkasan.html`.
> **Sudah diputuskan Owner (1 A–5 A):** gradasi 7%, berlaku untuk kartu di bawah, tab hanya bila ada 2 ringkasan atau lebih, semua unsur diseragamkan, kosong tanpa kalimat.
> **Warna (Owner 24 Des 2026, P138):** “merah” di panduan ini berarti warna utama ruang kerja: merah di Seblak, oranye di Snara. Warna status dan bahaya tidak ikut. Kedua tone bisa dicoba dari bilah atas halaman contoh.
> **ACC Owner P22c:** halaman contoh, aturan daftar kedua, dan alasan singkat pada keadaan kosong.

## Kartu yang tunduk pada panduan ini
| Menu | Isi kartu | Jenis |
|---|---|---|
| CK › Faktur Pembelian | PO belum difakturkan + Perlu cek harga | tab |
| CK › Faktur Pembelian (tanpa hak cek harga) | PO belum difakturkan | tanpa tab |
| Head Office › Data Karyawan | Onboarding + Perlu pengganti | tab |
| Crew › Beranda | Progres onboarding | tanpa tab, langkah selalu terbuka |
| CK › Log Produksi | Produksi hari ini | tanpa tab |
| CK › Stok Opname | Opname hari ini | tanpa tab |
| Head Office › Pembayaran Supplier | Jatuh tempo | tanpa tab |
| Head Office › Laporan Pembayaran | Dibayar | tanpa tab |

Kartu angka Beranda CK dan ringkasan layar Log Produksi **tidak** termasuk.

## Komponen
- Isi kartu: `apps/web/app/central-kitchen/_bersama/kartu-ringkas-hari-ini.tsx`.
- Tab, tabel, aksi, catatan bawah: `apps/web/app/central-kitchen/_bersama/kartu-ringkas-bertab.tsx`.
- Menu **tidak boleh** menyusun tab, tabel, label status, atau catatan sendiri. Kurang fitur: tambahkan di komponen bersama.

## Aturan
1. **Latar:** gradasi merah dari bawah (`bg-linear-to-t from-primary/7 to-card`) untuk seluruh kartu, dengan tab maupun tanpa tab. Panel di dalam tab transparan; tidak ada lapisan putih yang menutupinya.
2. **Tab:** hanya bila satu menu punya 2 ringkasan atau lebih. Isi di bawah tab sama persis dengan kartu tanpa tab. Tab terakhir diingat.
3. **Kepala:** ikon, judul, keterangan kecil, angka besar (boleh total + persen, atau Rupiah), bilah, legenda. Tombol utama kartu di kanan; di HP selebar kartu di bawah. Tombol Layar penuh di Log Produksi hanya tampil di laptop.
4. **Buka/tutup:** selalu tertutup saat halaman dibuka. Pilihan buka/tutup hanya berlaku selama kartu ada di halaman tersebut. Tanpa rincian atau kosong: tanpa panah. Khusus progres onboarding di Beranda Crew, daftar langkah selalu terbuka tanpa panah dan kartu hilang setelah tugas karyawan tuntas.
5. **Tabel:** putih (`bg-card`), judul kolom abu, tinggi baris 40 px, **kolom pertama tebal (semibold)**, tanpa pagination, bergulir bila panjang.
6. **Status:** label bulat berwarna + ikon.
7. **Aksi:** teks merah tanpa kotak; judul kolom **Aksi** selalu tampil (Owner 11 Des). Tabel tanpa aksi tidak punya kolomnya.
8. **Tanggal:** pendek, "30 Nov"; tahun hanya bila bukan tahun berjalan.
9. **Catatan bawah:** ikon i, teks abu, tautan merah; hanya saat kartu dibuka.
10. **Daftar kedua**: judul kecil berikon lalu tabel bergaya sama, tanpa kotak kuning.
11. **Kosong:** angka 0, bilah abu penuh, legenda tetap, tanpa kalimat. Bila perlu alasan, tulis di keterangan kecil di sebelah judul. Pengecualian Faktur: bila tidak ada PO dalam 10 hari terakhir tetapi masih ada PO lama yang perlu difakturkan, tampilkan tautan **Lihat** bersama catatan jumlah PO lama. Tempatkan catatan di sebelah angka 0. Panah tidak tampil.
12. **HP 360 px (Owner 10 Des, menggantikan baris bertumpuk):** tabel tetap tabel yang digeser ke samping, sama seperti daftar utama: kolom pertama beku, kolom Status (bila ada) di kanan sebelum Aksi seperti di laptop (Owner 24 Des 2026, mengganti Status kolom ke-2), Aksi menempel di kanan berupa ikon (area sentuh minimal 36 px), teks panjang satu baris. Gunakan `TabelKartuRingkas`. Urutan dan judul kolom sama di HP dan laptop, sesuai pemanggil.
13. **Saat memuat:** jaga tinggi kartu tertutup saat kerangka berganti menjadi data. Panah kosong menjaga ruangnya tanpa dapat dipilih. Kerangka aksi hanya tampil selama memuat jika slot aksi disiapkan. Jika data tiba tanpa aksi, gunakan tinggi alami kartu. Jumlah tab menampilkan kerangka selama data jumlah belum tersedia. Rincian terbuka mengikuti tinggi isi seperti semula.

## Cek sebelum siap uji
Tangkapan 1280 px dan 360 px, tertutup dan dibuka, **berdampingan dengan halaman contoh**, dicantumkan di berkas QA. PM memeriksanya sebelum menyatakan siap uji.
