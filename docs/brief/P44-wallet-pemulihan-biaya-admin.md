# P44 — Wallet: kategori per supplier, pemulihan, pembatalan, akun CK/HO, biaya admin

**Tujuan:** catatan Wallet yang gagal atau salah belum bisa dibereskan dari aplikasi (tidak ada batal, ganti akun/kategori, atau tandai manual), CK dan Head Office belum punya akun transfer, dan biaya admin tidak tercatat. Akibatnya buku Wallet bisa beda dengan aplikasi.

Cabang `codex/p44` dari `origin/main`.

## Acuan
- Mockup disetujui Owner (v15): `docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html`, layar `wallet-atur`, `wallet-saring`, `wallet-atur-outlet`, `wallet-atur-hrd`, `wallet-putus`, `wallet-putuskan`, `bayar`, `laporan`, `laporan-menu`, `laporan-coba`, `laporan-manual`, `laporan-batal`, `laporan-batal-manual`, `komp`, `komp-transfer`. Layar harus mengikuti mockup. Layar `transfer-*` (Transfer karyawan) adalah M5, **tidak** dikerjakan.
- Design system: `docs/panduan/design-system/index.html`. Kartu ringkasan: `docs/panduan/desain-kartu-ringkasan.md`.
- Keputusan 66, 83–86, 90–95, 100, 103–108, 113 di `docs/modul/hrd/referensi-review-m4/keputusan-review-m4.md` (bila nomor lama dan baru bentrok, yang baru berlaku).
- PRD `docs/modul/finance/PRD.md` 5.4–5.5. API: `https://rest.budgetbakers.com/wallet/openapi` (versi 2.1.1, terbuka tanpa token).

## Lingkup

### 1. Pengaturan Wallet (Owner)
- Kartu **Sambungan** di atas: status, token, tiga keadaan, akun supplier berbentuk **toggle** (bukan kotak centang), Putuskan (pakai konfirmasi) dan Simpan.
- Di bawahnya tab garis bawah, satu tabel tampil, masing-masing punya Simpan:
  1. **Kategori supplier**: hanya supplier aktif; cari supplier + filter Kategori (termasuk "Tidak ada di Wallet") **di atas tab**; Pagination bersama; kategori yang hilang di Wallet ditandai merah. Isian kategori di form Supplier tetap, sumber datanya sama.
  2. **Akun transfer karyawan**: kolom "Outlet" dan "Dicatat keluar dari akun Wallet" untuk 00, 01–05, dan HO. Akun tiap outlet berbeda dan terpisah dari akun supplier (aturan sekarang). `hrd.wallet_outlet` saat ini hanya menerima 01–05.
  3. **Kategori transfer karyawan**: Gaji TF 1/TF 2, Freelance, Seblak Berkah, Kompensasi, dan baris keterangan Biaya admin. Semua disimpan; yang sudah dipakai sekarang hanya Kompensasi (sisanya M5). Bawaan sesuai mockup; Kompensasi bawaan "Beban Karyawan".
- Kategori disimpan dengan **ID** Wallet (nama untuk tampilan). Data lama yang berupa nama dipindahkan tanpa membuat pembayaran lama rusak.

### 2. Biaya admin
- Isian **Biaya admin** (bawaan Rp0) di dialog Bayar supplier dan dialog Transfer kompensasi. Satu isian per pembayaran walau banyak Faktur; tidak mengubah nilai Faktur, status Lunas, atau gaji.
- Bila > 0, dicatat di Wallet sebagai **transaksi terpisah** dengan akun dan kategori sama (label sama dengan induknya), catatan `Biaya admin · <nomor>`.
- Kolom "Biaya admin" (bisa disembunyikan lewat Kolom) dan total bulanan di Laporan Pembayaran dan Kompensasi; yang dibatalkan tidak dihitung.

### 3. Antrean dan pencocokan
- Setiap catatan Wallet memuat nomor unik (BYR/PJ) dan pencocokan setelah respons putus memakai nomor itu, bukan catatan + nominal + waktu saja. Data lama tetap bisa dicocokkan.
- Wallet mati atau sibuk: coba ulang otomatis dengan jeda makin panjang **sampai 24 jam** (status "Menunggu Wallet"), baru "Gagal". Ditolak karena data (kategori/akun hilang) langsung "Gagal" dengan sebabnya.
- Pembayaran dan biaya adminnya punya ID Wallet masing-masing. Bila satu berhasil dan satu gagal, Coba lagi hanya mengirim yang belum tercatat. **Tidak boleh ada catatan ganda.**
- Banner "N kiriman tertahan" saat token terputus, di Pengaturan Wallet dan Pembayaran Supplier.
- Transfer HRD (Kompensasi) dicatat tanpa label metode.

### 4. Pemulihan
- **Coba lagi**: dialog bisa mengganti akun dan kategori untuk pembayaran + biaya adminnya (pengaturan supplier tidak berubah). **Coba lagi semua yang gagal** di Laporan Pembayaran.
- **Tandai sudah dicatat manual** → "Tercatat · manual", tidak dikirim lagi.
- Pelaku: pembayaran supplier = peran yang sekarang boleh membayar; Kompensasi = Finance dan Owner. Diperiksa di server.

### 5. Batalkan pembayaran
- Hanya Owner dan Manager, **alasan wajib**, berlaku untuk pembayaran supplier dan transfer Kompensasi. Jejak pembatalan (siapa, kapan, alasan) disimpan; baris tidak dihapus.
- Supplier: semua Faktur di pembayaran itu kembali **Siap dibayar** (pakai label status yang ada di aplikasi), termasuk turunan yang menampilkan status bayar. Kompensasi: kembali ke Disetujui / Belum dibayar dan bisa ditransfer lagi.
- Catatan Wallet yang tercatat otomatis (pembayaran dan biaya admin) **dihapus lewat API** (`DELETE /v1/api/{type}`, `records`, cek `references` dulu, maks 10 ID). Hanya hapus ID yang disimpan aplikasi atau yang cocok dengan nomor unik; jangan hapus berdasarkan kemiripan.
- Selama proses: "Menghapus di Wallet…"; coba ulang s.d. 24 jam; lalu "Gagal hapus" dengan **Coba lagi** / **Tandai sudah dihapus**.
- Baris "Tercatat · manual" tidak dihapus otomatis: statusnya "Hapus manual di Wallet" sampai ditandai sudah dihapus.
- Kasus yang wajib aman dan diuji: batal saat kiriman sedang dikerjakan antrean; respons POST putus lalu dibatalkan; klik ganda atau dua orang membatalkan bersamaan; catatan sudah tidak ada di Wallet (jangan diam-diam dianggap berhasil bila tidak pasti); bayar ulang setelah batal.

### 6. Laporan Pembayaran dan Kompensasi
- Kolom, filter, status, dan menu sesuai mockup. Semua baris memakai menu **⋯** (`AksiBaris`), hanya aksi yang berlaku; tombol Coba lagi tidak lagi di dalam kolom status.
- Kompensasi: dua kolom **Status bayar** dan **Status Wallet**; "Tandai Sudah TF" menjadi **"Tandai Sudah dibayar"**.
- Status baru ditambahkan di komponen status bersama dengan warna sesuai design system ("Gagal" merah).
- Aturan UI: (1) daftar memakai tabel bersama; (2) Pagination hanya bila baris > ukuran halaman terkecil; (3) satu hasil aksi = satu pesan; (4) di HP tabel melebar ke samping (kolom pertama beku, status kolom ke-2, Aksi kanan), bukan kartu.
- Tempat kerja karyawan selalu disebut **Outlet**; kata "unit" tidak dipakai.
- Teks kotak cari yang sudah ada tidak diubah.

## Aturan keamanan
- Mode tes Wallet Staging (`fin.wallet_tes_staging`) tetap membatasi akun; kirim biaya admin dan hapus catatan juga tunduk pada batas itu.
- Jangan memakai token Wallet asli. Uji dengan Wallet tiruan; tambahkan DELETE pada tiruan sesuai OpenAPI.
- Tidak ada data pribadi, token, atau isi `.env` di kode, tes, dokumen, atau tangkapan layar.
- Migrasi baru bernomor sesudah migrasi terakhir di `origin/main`.
- `outlet/pengajuan-saya/bersama.tsx` juga disentuh P45 (hanya aturan jumlah aksi). P44 digabung lebih dulu.

## Kriteria selesai
- Semua butir 1–6 jalan dan tercakup tes (SQL, fungsi Wallet dengan tiruan, Playwright di tiga profil); tes lama yang terdampak disesuaikan tanpa melemahkan.
- Typecheck, lint, tes domain, tes SQL lulus.
- Design system hub diperbarui bila ada komponen bersama yang berubah.
- `docs/modul/finance/DEV-P44.md` dan `QA-P44.md`, termasuk tangkapan HP dan laptop tiap layar dan **langkah uji Owner di Staging** dengan akun tes (bayar → batalkan → cek catatan hilang di Wallet), karena hapus lewat API baru terbukti di sana.

## Cara uji
`supabase db reset`, tes SQL, tes fungsi Wallet, lalu Playwright di tiga profil. Commit per butir, push cabang `codex/p44`.
