# P139 · Pengantaran barang dan Checkpoint ringkas (cabang `codex/p139`)

**Tujuan:** ada bukti barang benar-benar sampai, bukan hanya diambil, dan halaman Checkpoint ringan di HP.

Status: **LOCK P139 oleh Owner 24 Des 2026**, sampai Staging. Tanpa Production. Ini tahap 2 di PRD Logistik; **mutasi antar outlet belum termasuk**.

Dependensi: P137 (menu samping baru) sudah digabung ke `main`.

## Cara uji Owner (Staging, HP)
1. Logistik: ambil satu barang Supplier dengan foto. Statusnya Dalam perjalanan.
2. Catat tiba di outlet tujuan dan centang dokumennya. Statusnya Diserahkan.
3. Purchasing: buka Pengantaran barang, bisa mencatat, dan menu Checkpoint tidak muncul.
4. Owner: buka rincian, lihat kedua bukti beserta nama dan peran pencatatnya.

## Mockup (disetujui Owner)
Checkpoint dan popup Catat tiba:

![Checkpoint](../modul/hrd/referensi-pengantaran/checkpoint.png)

Pengantaran barang, rincian, Sudah diserahkan, dan Pantau:

![Pengantaran barang](../modul/hrd/referensi-pengantaran/pengantaran.png)

HP:

![HP](../modul/hrd/referensi-pengantaran/hp.png)

Kode mockup hanya acuan tampilan: `docs/modul/hrd/referensi-pengantaran/kode-mockup/`. Baris berawalan MU, "Asal di luar rute", dan "Diterima, tanpa Logistik" adalah contoh mutasi: **jangan dibuat sekarang**. Kerangka menu di gambar bukan acuan; ikuti P137.

**Beda dari gambar (Owner 24 Des 2026, 194 dan 197 B):** kolom Status di tabel Pengantaran berada paling kanan sebelum Aksi, di laptop dan HP. Urutannya: Dokumen, Jenis, Ambil di, Ambil kapan, Antar ke, Status, Aksi. Gambar lama masih menaruhnya di kolom ke-2.

## Bacaan (cukup ini)
- `docs/modul/hrd/PRD-LOGISTIK-PENGANTARAN.md` bagian 2.1–2.3 (US-1 sampai US-4, US-6, US-7) dan 4.
- `apps/web/app/head-office/checkpoint/` dan `apps/web/app/head-office/ambil-barang/`.
- `apps/web/app/gaya/workspaces.ts` (menu dan hak per peran).
- `apps/web/app/central-kitchen/purchase-order/{pembelian,isian-pembelian}.tsx` dan `faktur-pembelian/pengambilan.tsx`.
- Fungsi `*_ambil`, `hrd_pengambilan_po`, `hrd_pengambilan_faktur`, dan `hrd_catat_checkpoint` versi terakhir di `supabase/migrations`.

## Hasil diminta
1. **Checkpoint Logistik:** halaman hanya kartu Rute hari ini. Outlet yang belum dicatat membuka popup Catat tiba, yang sudah dicatat membuka rincian. "Catat di luar jadwal" memakai popup yang sama. Tab Pantau tetap untuk Owner dan Manager, tanpa riwayat ambil barang.
2. **Submenu Pengantaran barang** di Head Office › Logistik untuk Owner, Manager, Purchasing, dan Logistik: tab Catat dan Pantau, dua kartu ringkasan, tabel, dan rincian sesuai mockup. Kartu Pantau mengikuti saringan Periode dan Tujuan; saringan Status dan pencarian tidak mengubahnya. Tautan lama `/head-office/ambil-barang/` diarahkan ke sini.
3. **Bukti pertama, Sudah diambil:** aturan foto dan lokasi tetap seperti sekarang. Hasilnya **Dalam perjalanan**, bukan lagi selesai.
4. **Bukti kedua, Sudah diserahkan:**
   - Tujuan outlet: popup Catat tiba menampilkan semua dokumen Dalam perjalanan ke outlet itu. Yang dicentang jadi Diserahkan dengan foto tiba yang sama, tanpa menyimpan foto dua kali. Yang tidak dicentang wajib beralasan dan tetap Dalam perjalanan.
   - Tujuan Central Kitchen atau alamat lain, dan dokumen yang tertinggal: dicatat di Pengantaran barang dengan foto dan lokasi.
5. **Hak sesuai tabel PRD 2.1.** Pencatat selalu akun yang sebenarnya beserta perannya. Hanya akun **pelapor sendiri** yang tidak boleh mengonfirmasi laporan "Tidak bisa diambil"; akun Purchasing lain, Manager, dan Owner boleh. Di Pengantaran barang, semua akun Purchasing boleh melihat daftar, foto bukti, dan mencatat tugas lintas pembuat; rincian PO/Faktur dan jadwal ulang tetap terbatas pada `dibuat_oleh` sendiri. Purchasing tidak mendapat Checkpoint, Laporan CheckPoint, atau Atur rute.
6. **Tugas lama** yang sudah Terambil tetap selesai dan tidak diminta bukti kedua. Tugas yang belum diambil saat migrasi memakai dua bukti. Data lama tidak ditulis ulang.
7. **Pemakai status lama** ikut disesuaikan: kartu pengambilan di Purchase Order dan Faktur Pembelian, jadwal ulang, aturan 72 jam, dan Koreksi. Koreksi tetap wajib beralasan dan masuk riwayat.
   - **Keputusan Owner 24 Des 2026:**
     1. **(1 A)** Semua akun Purchasing boleh melihat daftar dan foto bukti serta mencatat tugas lintas pembuat di Pengantaran barang; rincian PO/Faktur dan jadwal ulang tetap terbatas pada `dibuat_oleh` sendiri.
     2. **(2 B)** Hanya akun pelapor sendiri yang tidak boleh mengonfirmasi laporan "Tidak bisa diambil"; akun Purchasing lain, Manager, dan Owner boleh.
     3. **(3 A)** Tampilkan tanda "Tanpa bukti serah" pada Koreksi ke Diserahkan tanpa bukti serah.
     4. **(4 A)** Semua tugas, termasuk Faktur lama, boleh mengirim `alasan_lokasi` saat GPS tidak terbaca dan ditandai Perlu dicek.
8. **Offline:** centang dokumen ikut tersimpan di antrean Checkpoint dan terkirim bersama catatan tibanya. Bila satu dokumen sudah dibatalkan, hanya dokumen itu yang ditolak dengan pesan; catatan tiba tetap tersimpan. Antrean dari versi lama tetap bisa terkirim. Menutup popup tidak menghilangkan isian diam-diam.
9. **Hub** (`docs/panduan/design-system/index.html`): kartu ringkasan dan status baru dicatat.

## Batas
- Bukti Logistik **tidak mengubah stok** dan **tidak menahan** Faktur Pembelian. Stok tetap dari Faktur Pembelian.
- Logistik tidak melihat harga atau stok.
- Laporan CheckPoint, Atur rute, bonus, KPI, dan masa simpan foto 60 hari tidak berubah.
- Migrasi baru saja, nomor di atas semua yang ada di `main`. Hak diperiksa di server, bukan hanya tombol.
- Dua orang menyimpan tugas yang sama bersamaan: hanya satu yang berhasil, yang lain mendapat pesan jelas.
- Siapkan bentuk data supaya mutasi bisa menyusul, tetapi jangan menambah layar atau aturan mutasi.

## Tes
- Database: perpindahan status, tugas lama, hak tiap peran termasuk lewat panggilan langsung, simpan bersamaan, dokumen batal di antrean, dan satu foto untuk beberapa dokumen.
- Layar: alur lengkap Logistik, Purchasing, Manager, dan Owner di 1280 dan 360, terang dan gelap; offline lalu terkirim; keadaan kosong.
- Tes lama yang terkait: `p38*`, `p91*`, `p98*`, `p35-menu`, `p88-pagination`, `p99-tabel-kosong`, `p123-segmen-terpilih`, `p13c-produksi-hari-ini`. Sesuaikan hanya bila perilakunya memang berubah karena brief ini, dan sebutkan alasannya.

## Laporan
Berkas dan migrasi yang berubah, hasil tes, gambar per layar, keputusan yang diambil sendiri, dan yang belum teruji. HP asli diuji Owner.
