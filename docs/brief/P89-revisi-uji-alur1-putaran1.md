# P89 · Revisi uji Alur 1 Putaran 1 dan dua temuan P86

Locked 14 Des 2026 (Owner: `1 A, 2 A, 3 A, LOCK P89`). Cabang `codex/p89`.

**Tujuan:** Owner bisa memakai layar HRD yang sudah diuji tanpa isian miring, nama berteriak, filter yang berbeda-beda, layar gaji yang sempit, popup berantakan, atau tampilan yang menyimpang dari mockup.

## Cara uji Owner

Staging, laptop dan HP, terang dan gelap.

1. Pengaturan jadwal → Ubah jam kerja: kotak toleransi telat dan pulang cepat sejajar.
2. Ketik nama karyawan huruf kapital semua lalu pindah kolom: hanya huruf awal tiap kata yang kapital. Cek nama yang sama di daftar dan rincian.
3. Buka menu yang memilih bulan: pemilihnya sama.
4. Periode gaji: tahapan ringkas, satu kartu angka, tabel Temuan lebih lega.
5. Verifikasi pengajuan → Setujui dan Tolak pada data contoh: susunan popup sesuai mockup.
6. Beranda HRD: bandingkan per bagian dengan mockup.
7. Jadwal → Riwayat versi → Batalkan rencana: merah tombol sama dengan merah utama.

## Mockup

Data contoh. Klik gambar untuk memperbesar.

| Layar | Laptop | HP |
|---|---|---|
| Periode gaji | [![Gaji laptop](../modul/hrd/referensi-mockup/p89/gaji-1280.png)](../modul/hrd/referensi-mockup/p89/gaji-1280.png) | [![Gaji HP](../modul/hrd/referensi-mockup/p89/gaji-360.png)](../modul/hrd/referensi-mockup/p89/gaji-360.png) |
| Ubah jam kerja | [![Jam laptop](../modul/hrd/referensi-mockup/p89/jam-1280.png)](../modul/hrd/referensi-mockup/p89/jam-1280.png) | [![Jam HP](../modul/hrd/referensi-mockup/p89/jam-360.png)](../modul/hrd/referensi-mockup/p89/jam-360.png) |
| Nama karyawan | [![Nama laptop](../modul/hrd/referensi-mockup/p89/nama-1280.png)](../modul/hrd/referensi-mockup/p89/nama-1280.png) | [![Nama HP](../modul/hrd/referensi-mockup/p89/nama-360.png)](../modul/hrd/referensi-mockup/p89/nama-360.png) |
| Filter bulan | [![Bulan laptop](../modul/hrd/referensi-mockup/p89/bulan-1280.png)](../modul/hrd/referensi-mockup/p89/bulan-1280.png) | [![Bulan HP](../modul/hrd/referensi-mockup/p89/bulan-360.png)](../modul/hrd/referensi-mockup/p89/bulan-360.png) |
| Popup keputusan | [![Popup laptop](../modul/hrd/referensi-mockup/p89/popup-1280.png)](../modul/hrd/referensi-mockup/p89/popup-1280.png) | [![Popup HP](../modul/hrd/referensi-mockup/p89/popup-360.png)](../modul/hrd/referensi-mockup/p89/popup-360.png) |
| Beranda HRD (P86) | [![Beranda laptop](../modul/hrd/referensi-mockup/p86/beranda-1280.png)](../modul/hrd/referensi-mockup/p86/beranda-1280.png) | [![Beranda HP](../modul/hrd/referensi-mockup/p86/beranda-360.png)](../modul/hrd/referensi-mockup/p86/beranda-360.png) |
| Batalkan rencana (P86) | [![Batal laptop](../modul/hrd/referensi-mockup/p86/batal-1280.png)](../modul/hrd/referensi-mockup/p86/batal-1280.png) | [![Batal HP](../modul/hrd/referensi-mockup/p86/batal-360.png)](../modul/hrd/referensi-mockup/p86/batal-360.png) |

**File sumber HTML** (belum diterbitkan; baca saja dari salinan utama proyek di laptop, `../../docs/modul/hrd/referensi-mockup/mockup-alur1-putaran1.html` dari akar worktree, jangan disalin ke repo). Buka tampilan **Usulan** (`#gaji #jam #nama #bulan #popup`, `?tema=gelap`). Sumber P86: `docs/modul/hrd/referensi-mockup/mockup-revisi-uji-alur2.html`. Teks, angka dan rentang tahun di mockup adalah contoh.

## Yang dibuat

Satu commit per BUG.

### [BUG-45](bug/BUG-45-jam-kerja-sejajar.md) · Jam kerja
Dua kolom, kotak isian sejajar bawah walau judul membungkus.

### [BUG-46](bug/BUG-46-nama-kapital.md) · Nama karyawan
- Fungsi murni di `packages/domain` + tes: pangkas, rapatkan spasi, huruf kecil (`id-ID`), lalu kapital pada huruf awal tiap kata. Awal kata: awal teks, sesudah spasi, tanda hubung, atau titik. Apostrof bukan pemisah (`Ma'ruf` tetap). Contoh: `M. BUDI SETIAWAN` → `M. Budi Setiawan`.
- Diterapkan saat isian selesai (blur/Enter, dan nilai yang dikirim) pada isian nama karyawan dan Freelance yang diubah pengguna, serta saat **menampilkan** nama di semua layar, popup, payslip dan ekspor. Inventaris dulu; tulis daftar pemakai di DEV.
- Data tersimpan tidak ditimpa massal dan tidak ada migrasi data. Pencocokan, kunci, pencarian dan unggahan tetap bekerja dengan nilai asli. Membuka formulir tanpa mengubah nama tidak boleh dihitung sebagai perubahan.
- Bukan untuk nama pemilik rekening, supplier, barang atau Outlet.

### [BUG-47](bug/BUG-47-filter-bulan-seragam.md) · Filter bulan
- Pakai `PilihBulan` bersama (ikon kalender + bulan tahun, 12 bulan 3 kolom, panah tahun). Tambah pilihan **Semua bulan** hanya untuk menu yang sekarang punya.
- Rentang bulan/tahun tiap menu **tetap seperti sekarang** (keputusan Owner: mengikuti kebutuhan menu). Tahun baru muncul otomatis saat masuk rentang.
- Sudah ditemukan pada `a555d17d`: `tunjangan-penyesuaian/page.tsx:153`, `periode-gaji/periode.tsx:176-190`, `transfer-karyawan/page.tsx:210`, `laporan-checkpoint/layar.tsx:113`, `seblak-berkah/tampilan.tsx:18` (dipakai tiga layar), `outlet/pengajuan-saya/bersama.tsx:185` (juga Verifikasi pengajuan), dan Riwayat absen `outlet/riwayat-absen/page.tsx` (periksa). Cari lagi di semua modul termasuk CK; pemilih rentang tanggal bukan sasaran.
- Rekap absen sudah dikerjakan P88: jangan diulang. Omzet Majoo dan Tanggal Merah sudah memakai komponen ini.

### [BUG-48](bug/BUG-48-periode-gaji-ringkas.md) · Periode gaji
- Judul `Periode gaji` + pemilih bulan menggantikan `Periode lain`.
- Satu kartu tahapan (4 langkah) yang memuat penjelasan langkah aktif dan tombolnya. HP: tahapan terlipat, bisa dibuka.
- Satu kartu ringkasan berisi empat angka dibagi garis, gradasi merah 7%.
- Tabel Temuan (komponen tabel bersama): judul + keterangan satu baris terpotong, lengkapnya saat diketuk; status kuning bila > 0, hijau bila 0, `Belum tersedia` bila kosong; kepala tabel menempel; aksi teks tujuan di laptop, ikon mata di HP.
- Semua syarat tetap: tombol per langkah dan peran (Rekap gaji, Transfer karyawan, Perlu dicek, Tutup periode), `Menunggu · Finance`, `Angka dikunci`, `Ditutup`, pesan sesudah tutup, angka `—` saat tidak tersedia. Tidak mengubah rumus atau aturan gaji.
- Stepper ringkas ini khusus Periode gaji; pemakai `Stepper` lain tidak berubah.
- Ukur baris Temuan yang terlihat di dalam aplikasi sebelum dan sesudah, 1280×720 dan 360×800 (mockup: 1→4 dan 0→3). Bila kerangka aplikasi membuat angka itu tidak tercapai, tulis angkanya dan sebabnya.

### [BUG-49](bug/BUG-49-popup-keputusan.md) · Popup keputusan
- Kepala: judul + status berikon. Isi: Pengaju, No. pengajuan, Tanggal, Jenis berlabel; kotak `Alasan pengaju`; isian catatan. Kaki: Batal kiri, aksi utama kanan; di HP sejajar dua kolom.
- Setujui: catatan opsional. Tolak: wajib, tombol mati selama kosong atau spasi. Batas 500 karakter tetap. Aturan aksi lain tidak berubah.
- Semua isian bersyarat tetap ada: penerima transfer, jam masuk/pulang, nominal, orang yang tidak masuk, info, galat Wallet, catatan lama, tombol bukti. Mode Lihat dan pemanggil lain tetap berfungsi.
- Isi bergulir dengan kaki tetap terlihat; garis fokus tidak terpotong; Escape, urutan Tab dan fokus kembali benar; tidak bisa kirim dua kali. Uji 1280×720, 360×800, 360×520.
- Periksa popup keputusan lain: `periksa-foto/dialog-alasan.tsx`, `freelance/page.tsx`, `_finance/dialog-tindakan-wallet.tsx`, `maintenance/page.tsx`, `laporan-checkpoint/dialog.tsx`, `data-karyawan/persetujuan.tsx` dan hasil pencarian Anda. Ubah hanya yang benar-benar popup keputusan dan **terbukti berbeda** (tangkapan sebelum). Konfirmasi singkat, formulir, pratinjau, kamera dan impor tidak diubah; catat yang meragukan di DEV untuk audit terpisah. Jangan mengubah syarat alasan atau aturan pembayaran.

### [BUG-50](bug/BUG-50-beranda-hrd-beda-mockup.md) · Beranda HRD
Samakan dengan mockup P86 **bagian demi bagian**: judul dan waktu pemutakhiran di kanan; judul `Perlu tindakan hari ini`; label pada empat kartu angka; empat panel (laptop lebar ±4:3) dengan inisial bulat, judul dan keterangan per baris, status, tautan dan jumlah di kaki panel; tabel absensi.
- Pakai `Daftar`/`Kaki` Beranda CK. `Kaki` sekarang selalu menambah `/central-kitchen/`: buat bisa menerima tautan penuh tanpa mengubah perilaku CK.
- Data rincian baris (mis. kendala lokasi per Outlet, perizinan vs kompensasi, batas banding, Outlet yang perlu pengganti, temuan gaji per Outlet, tugas onboarding + Outlet) diambil dari sumber server yang sah lewat migrasi **baru** bernomor `20261221009000` atau lebih (jangan sunting migrasi lama). Agregat, tanpa satu permintaan per karyawan/lokasi. Hak Owner, Manager, HRD; peran lain ditolak di server. Tanpa nominal gaji, tanpa nama karyawan pada panel.
- Label Periksa foto **kuning**, bukan ungu (keputusan Alur 3).
- Teks seperti `16 Des, 16.00 WIB` di mockup hanya contoh: pakai tanggal dan batas dari aturan yang sudah ada, jangan mengarang jam atau angka. Bila satu butir mockup tidak punya sumber data, tulis di DEV dan tanyakan.
- Tautan langsung yang sudah ada per baris tetap berfungsi. Peringatan jadwal kosong tetap tampil. Keadaan memuat, kosong dan galat tidak boleh menjadi nol palsu.

### [BUG-51](bug/BUG-51-warna-merah-bahaya.md) · Merah utama
- Tombol berbahaya di semua menu (varian `destructive`, tombol/ikon/menu aksi berbahaya berwarna `destructive`, termasuk komponen di `gaya/b/_ui` yang dipakai aplikasi) memakai `--primary`. Tombol penuh: teks putih, `--primary` persis pada terang dan gelap, tanpa dipudarkan.
- Tautan Beranda HRD juga merah utama. Teks/ikon merah pada tema gelap boleh turunan `--primary` yang lebih terang agar kontras ≥ 4,5 (ikuti warna tautan mockup gelap); laporkan warna terhitung dan kontrasnya.
- Pesan galat, label status dan peringatan tidak diubah.

## Aturan wajib

- Baca `AGENTS.md`, `docs/panduan/design-system/index.html`, `docs/panduan/desain-kartu-ringkasan.md`.
- Daftar data pakai tabel bersama; pagination hanya bila baris melebihi ukuran halaman terkecil; satu hasil aksi satu pesan. HP: tabel melebar ke samping (kolom pertama beku, Status ke-2, Aksi kanan), termasuk di dalam kartu.
- Owner = superadmin: semua layar dan aksi di atas bisa dipakai Owner; peran lain tetap terbatas, cek layar dan server.
- Perbarui Design Hub di tugas ini: popup keputusan (salin bagian `id="dialog-keputusan"` dari salinan utama proyek `../../docs/panduan/design-system/index.html`, tautan diganti ke gambar di atas), filter bulan, Periode gaji (stepper ringkas + satu kartu angka), Beranda, tombol bahaya merah utama. Jangan menimpa isi Hub yang lebih baru.
- P88 (`codex/p88`) digabung lebih dulu. Sebelum selesai, gabungkan `origin/main` terbaru ke cabang; bila P88 belum masuk, catat berkas yang berpotensi bentrok.
- Data uji sintetis saja. Jangan mencetak atau menyimpan data pribadi. Jangan tersambung ke Staging/Production. Identitas commit disetel eksplisit untuk publikasi, bukan bawaan komputer.

## Kriteria selesai

- Tiap BUG punya tes otomatis yang gagal sebelum dan lulus sesudah perbaikan (tampilan: cek terukur). Perubahan tabel/tata letak: bukti per layar 1280×720 dan 360, data di ambang, di atas ambang dan panjang.
- pgTAP untuk fungsi server baru termasuk akses yang ditolak; migrasi dari awal; cek tipe, lint, tes dan build lolos.
- `docs/modul/hrd/DEV-P89.md` dan `QA-P89.md`: BUG → commit, inventaris pemakai, daftar beda per bagian terhadap mockup (harus kosong kecuali keputusan Owner), batas uji; tangkapan lokal data sintetis 360/1280 terang/gelap.
- Commit dan push cabang `codex/p89` saja. Jangan gabung ke `main`.

**Tidak termasuk:** filter bulan Rekap absen (P88), menulis ulang data lama, rilis Production.

## Tangkapan

Lampiran Owner #415, #417–#420, #423–#425 tetap di luar repo publik; belum ada izin distribusi gambar.
