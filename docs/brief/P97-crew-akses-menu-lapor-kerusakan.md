# P97 · Crew: akses menu Owner/Manager/HRD dan Lapor kerusakan jadi tabel (cabang `codex/p97`)

**Tujuan:** Owner bisa membuka semua menu aplikasi (aturan Owner = superadmin), Manager dan HRD yang tertaut ke data karyawan bisa memakai Absensi dan Pengajuan di Crew, dan Lapor kerusakan berubah jadi tabel penuh dengan popup form sesuai mockup yang sudah disetujui Owner.

**Keputusan Owner (16 Des 2026):** LOCK P97 (balasan Owner "LOCK P97 P98 P99"), Q7 A ("Owner semua menu bisa diakses"), Q2 A (Lapor kerusakan jadi tabel penuh, tombol kanan atas membuka popup, Outlet jadi filter), mockup Lapor kerusakan disetujui ("mockup sudah sesuai"). Agent Codex effort **medium**, satu agent, satu cabang `codex/p97`, satu commit per butir, satu CI.

## Butir (urut, satu commit per butir)

### 1. Akses menu Crew (`apps/web/app/gaya/workspaces.ts`, fungsi `areaPeran`)

Kondisi sekarang (dari `origin/main`): untuk akun bukan crew, ruang kerja Crew (`outlet`) membuang grup **Absensi** dan **Pengajuan** (dan **Lapor kerusakan** kecuali Owner). Akibatnya Manager/Owner/HRD tidak melihat Absen walau punya data karyawan. Itu kekurangan terhadap aturan Owner = superadmin, bukan perilaku yang benar. Ada tidaknya jadwal **tidak boleh** menentukan menu tampil.

Yang diminta:

- **Owner:** semua grup Crew selalu tampil (Absensi, Panduan, Pengajuan, Lapor kerusakan, Data diri), tertaut ke data karyawan atau tidak. Bila Owner belum tertaut ke data karyawan dan membuka halaman yang butuh data karyawan (mis. Absen), tampilkan pesan jelas "Akun ini belum tertaut ke data karyawan" (bukan galat mentah, bukan layar kosong). Jangan menyembunyikan menunya.
- **Manager dan HRD yang tertaut ke data karyawan** (pakai penanda tertaut yang sudah ada, mis. `teamOutlet` dari `useAkses`; jangan membuat peran atau kolom baru): grup Absensi dan Pengajuan tampil. Lapor kerusakan tetap khusus Owner. Yang tidak tertaut: tampilan tidak berubah.
- Peran lain (crew biasa, Logistik, Finance, dll.) tidak berubah.
- Aturan "Kompensasi" di grup Pengajuan (`bolehKompensasi`) tetap seperti sekarang.

**Sapu akses Owner (cek, tulis daftar di `DEV-P97.md`):** untuk Owner periksa menu di sidebar, pencarian menu (⌘K), tautan langsung (ketik URL), tombol tunggal dan massal, fungsi server (RPC) serta akses data (RLS) pada semua halaman di ruang kerja Crew (Absen, Riwayat absen, Jadwal, Panduan, Pengajuan dan anak menunya, Lapor kerusakan, Data diri). Perbaiki yang menghalangi Owner **di ruang kerja Crew** dalam cabang ini. Kekurangan di luar Crew hanya dicatat sebagai daftar usulan kartu BUG di `DEV-P97.md` (tidak diperbaiki di sini). Aturan status, periode tertutup, alasan dan jejak pelaku sebenarnya tetap berlaku: Owner tidak mendapat hak infrastruktur, dan tidak boleh ada aksi atas nama orang lain.

Tes wajib: tes unit untuk `areaPeran` (Owner tertaut/tidak tertaut, Manager tertaut/tidak tertaut, HRD tertaut/tidak, crew, peran lain) yang **gagal pada kode sebelum perbaikan dan lulus sesudahnya**, ditambah tes Playwright untuk Owner dan Manager tertaut yang membuka Absensi dan Pengajuan.

### 2. Lapor kerusakan jadi tabel penuh (`apps/web/app/outlet/lapor-kerusakan/page.tsx`)

Ikuti mockup yang disetujui Owner (bagian **Mockup** di bawah; sumber HTML disertakan). Ringkasnya:

- Halaman = judul "Lapor kerusakan" dan **tabel penuh** tanpa formulir di halaman. Tombol merah **"+ Lapor kerusakan"** di kanan atas judul membuka **popup form**.
- Kartu "Laporan outlet ini": bilah Cari (nomor atau aset), filter **Outlet** (chip filter bersama), menu Kolom; tabel kolom Nomor, Status, Nama aset, Lokasi, Dilaporkan, Aksi (ikon lihat rincian). Pakai `TabelCK` bersama dan komponen yang sudah dipakai halaman ini; **jangan membuat daftar sendiri**.
- Popup form: Outlet (terisi dari filter tabel), Lokasi kerusakan, Nama aset, Deskripsi, Foto kerusakan 1–3 foto, tombol Batal dan Simpan. Strukturnya mengikuti popup gaya baru ("Setujui pengajuan"; cari komponen dialog aktif di kode). **Pertahankan semua isian, aturan wajib/opsional, batas foto, unggah foto dan pesan galat yang ada di kode sekarang**; jangan menambah atau menghapus isian.
- Keadaan kosong memakai komponen keadaan kosong bersama yang **sudah ada** (`IsiTabelKosong` di `apps/web/app/central-kitchen/_bersama/tabel.tsx`): ilustrasi dan teks "Belum ada laporan" dengan tombol. **Jangan mengubah komponen itu** (perubahannya di P99).
- Layar rincian laporan (`Rincian`, tombol kembali) tetap berfungsi seperti sekarang.
- Data dan hak lihat tetap: outlet mana yang boleh dilihat atau dilaporkan oleh tiap peran tidak berubah. Bila akun hanya punya satu outlet, filter Outlet tetap tampil sesuai mockup (nilai tunggal); jelaskan pilihanmu di `DEV-P97.md`.
- Satu hasil aksi = satu pesan (tanpa pesan hijau yang menggandakan banner). Pesan galat simpan tetap tampil.

**Aturan UI tetap yang berlaku (layar berdaftar):** (1) tabel bersama; (2) pagination hanya tampil bila baris melebihi ukuran halaman terkecil, diatur komponen `Pagination` bersama; (3) satu hasil aksi = satu pesan; HP: tabel melebar ke samping (kolom pertama beku, Status kolom ke-2, Aksi kanan, sisanya digeser; teks panjang dipotong satu baris). **Bukti pagination** (data sintetis 25/26/117 baris, laptop 1280×720 dan HP lebar 360, saat dibuka, setelah gulir mentok, ganti ukuran dan halaman terakhir, jarak bawah 16 px) wajib di `QA-P97.md` beserta lulus/gagal/belum diuji dan alasannya. Wajib tes otomatis yang gagal pada contoh sebelum perbaikan dan lulus sesudahnya (mis. tombol kanan atas membuka popup, formulir tidak lagi ada di halaman, Outlet popup terisi dari filter).

Pembanding per bagian: sebelum menyatakan siap, bandingkan layar dengan tangkapan mockup bagian demi bagian (judul, tombol, kartu, filter, kolom, status, popup, kosong, HP) dan tulis daftar beda di `QA-P97.md`; beda yang bukan keputusan Owner = belum siap. Warna: cocokkan dengan `packages/ui/src/theme.css` dan kelas komponen yang aktif (terang dan gelap), bukan dengan warna di gambar mockup.

## Wilayah berkas

`apps/web/app/gaya/workspaces.ts`, tes unitnya, `apps/web/app/outlet/lapor-kerusakan/`, halaman Crew yang disapu (hanya untuk menampilkan pesan "belum tertaut" atau perbaikan akses Owner di ruang kerja Crew), tes Playwright terkait, `docs/modul/hrd/DEV-P97.md`, `docs/modul/hrd/QA-P97.md`. Bila sapu akses menemukan fungsi server atau RLS yang menghalangi Owner di Crew, migrasi **baru** boleh dibuat (nomor setelah migrasi terakhir di `origin/main`) dengan tes pgTAP.

## Di luar lingkup

Mengubah akun, peran atau data di Staging; menyentuh Production; mengubah komponen keadaan kosong bersama (P99); mengubah halaman Absen, Beranda Crew, atau struktur menu Absen (ada tugas lain yang menyusul dan menunggu cabang ini digabung); memperbaiki kekurangan akses di luar ruang kerja Crew (hanya dicatat); menambah isian Lapor kerusakan; mengubah migrasi lama.

## Dependensi

Tidak ada. Tugas lanjutan untuk menu Absen dan Beranda Crew menunggu P97 digabung karena berkas `workspaces.ts` sama.

## Cara uji Owner

1. Masuk sebagai Owner → ruang kerja Crew: Absensi, Pengajuan, Lapor kerusakan tampil; membuka Absen tanpa data karyawan menampilkan pesan jelas.
2. Masuk sebagai Manager yang tertaut ke data karyawan → Absensi dan Pengajuan tampil; Lapor kerusakan tidak tampil.
3. Buka Lapor kerusakan: tabel penuh, tombol kanan atas membuka popup; simpan satu laporan dan cek muncul di tabel; filter Outlet kosong menampilkan keadaan kosong. Cek di laptop dan HP.

## Mockup

Disetujui Owner 16 Des 2026. Data contoh fiktif.

[![Lapor kerusakan laptop terang](../modul/hrd/referensi-mockup/p97/lapor-kerusakan-terisi-laptop-terang.png)](../modul/hrd/referensi-mockup/p97/lapor-kerusakan-terisi-laptop-terang.png)
[![Popup laptop terang](../modul/hrd/referensi-mockup/p97/lapor-kerusakan-popup-laptop-terang.png)](../modul/hrd/referensi-mockup/p97/lapor-kerusakan-popup-laptop-terang.png)
[![Keadaan kosong laptop terang](../modul/hrd/referensi-mockup/p97/lapor-kerusakan-kosong-laptop-terang.png)](../modul/hrd/referensi-mockup/p97/lapor-kerusakan-kosong-laptop-terang.png)
[![Lapor kerusakan HP terang](../modul/hrd/referensi-mockup/p97/lapor-kerusakan-terisi-hp-terang.png)](../modul/hrd/referensi-mockup/p97/lapor-kerusakan-terisi-hp-terang.png)
[![Popup HP terang](../modul/hrd/referensi-mockup/p97/lapor-kerusakan-popup-hp-terang.png)](../modul/hrd/referensi-mockup/p97/lapor-kerusakan-popup-hp-terang.png)

Versi gelap ada di folder yang sama (`lapor-kerusakan-*-gelap.png`). Pembuat mockup melaporkan bahwa bagian di luar contoh Hub (struktur popup, pilihan Outlet dan Lokasi, pemilih foto) mengikuti kode aktif; kode aktif yang menang bila beda.

**File sumber HTML:** [lapor-kerusakan.html](../modul/hrd/referensi-mockup/p97/lapor-kerusakan.html) (GitHub hanya menampilkan kode sumbernya; unduh untuk melihat).

## Selesai bila

Dua butir dikerjakan, tes yang gagal-lalu-lulus ada, DEV-P97 dan QA-P97 terisi (pisahkan yang terbukti dari yang belum, termasuk bukti pagination dan daftar beda mockup), CI cabang hijau, di-push ke `codex/p97`. Karena menyentuh `apps/` (dan mungkin database), Orchestrator meminta peninjau kedua sebelum gabung.
