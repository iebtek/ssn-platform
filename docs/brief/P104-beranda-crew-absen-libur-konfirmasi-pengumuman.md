# P104 · Beranda Crew baru: Absen digabung ke Beranda, onboarding, Libur, konfirmasi pengumuman (cabang `codex/p104`)

**Tujuan:** Crew melihat dan mengerjakan semua hal harian (jadwal, absen, pengumuman wajib, tim, pengajuan) dari satu Beranda; layar Absen, kartu onboarding, hari Libur, dan penahanan Absen pulang oleh pengumuman wajib berperilaku jelas dan tidak ambigu.

**Keputusan Owner yang dipakai (16 Des 2026):** jawaban 1 A–6 A pada grill gelombang 2 (sesudah LOCK P97 P98 P99); mockup Beranda Crew disetujui Owner ("sudah sesuai", 16 Des) beserta revisinya: kartu pengumuman Beranda memakai tombol sekunder **Baca** 36 px, tombol **Absenkan teman / freelance** mengikuti ukuran standar Design hub, dan **popup Absenkan teman tanpa tombol "Buka pengumuman"** (teman mengonfirmasi lewat akunnya sendiri; tombol tunggal "Mengerti"). Lock: balasan Owner `LOCK P104`.

## Butir (urut, satu commit per butir)

### 1. Beranda Crew untuk karyawan yang sudah onboarding

Di `apps/web/app/outlet/page.tsx` (`Beranda`/`BerandaCrew`), tampilan sesudah langkah onboarding 1–4 tuntas (kondisi `baru` yang sudah ada menjadi tidak berlaku; tampil **otomatis**, tanpa tombol pindah):

- Judul "Halo, <nama>", baris tanggal · outlet (sudah ada).
- Pengumuman wajib memakai `PengumumanBeranda` (`_hrd/pengingat.tsx`), dengan ikon megafon, judul tebal, keterangan HRD · Wajib dikonfirmasi, dan tombol **Baca** outline standar 36 px.
- Kartu **Jam kerja hari ini** (`KartuRingkasHariIni`, gradasi standar): jam kerja, status (`Status`), skala 08–20 dengan penanda jam sekarang (WIB), dan **tombol Absen masuk/pulang di dalam kartu**. Pindahkan isi `AbsenDepan` (`_hrd/absensi/depan.tsx`) ke komponen yang dipakai bersama oleh Beranda ini; jangan menyalin dua versi. Alur kamera/stepper `/outlet/absen/` tetap sama.
- **Satu** tombol outline standar Design hub "Absenkan teman / freelance" (36 px, ikon Users 14 px), menggantikan dua tombol terpisah. Tombol ini membuka halaman Pilih teman yang sudah ada; tautan **Freelance** berpindah ke halaman Pilih teman (di bawah tabel, seperti mockup popup teman).
- **Tim hari ini**: avatar dengan status (Masuk jam / Telat jam / Jadwal jam / Libur), legenda hitungan, tautan "Absen tim →" ke Pilih teman. Butuh fungsi baca server baru (butir 6).
- **Pengajuan saya**: tiga pengajuan terbaru (garis waktu seperti mockup), tautan "Semua →" ke `/outlet/pengajuan-saya/`; bila kosong pakai `IsiTabelKosong` (`central-kitchen/_bersama/tabel.tsx`), sama seperti tabel lain.
- Menu: hapus "Absen" dari grup Absensi Crew di `apps/web/app/gaya/workspaces.ts` (baris ~27) sehingga Absensi hanya berisi Riwayat absen dan Jadwal. **Alamat `/outlet/absen/` tetap hidup** (tautan lama, alur kamera); cari semua pemakai nama dan alamat menu "Absen" (kode, tes, PRD `docs/modul/hrd/`, pemberitahuan, Design hub) dan perbarui yang menunjuk menu itu; tulis daftarnya di `DEV-P104.md`.

### 2. Beranda untuk karyawan yang masih onboarding

- Hapus tombol "Absen (Apps Script)" (`outlet/page.tsx` baris ~34–35) dan impor `alamatLama` bila tidak ada pemakai lain.
- Kartu **Jam kerja hari ini + Absen masuk** tampil **di atas** kartu progres onboarding (sama seperti mockup tab "Masih onboarding").
- Kartu progres onboarding (`_hrd/progres-onboarding.tsx`): kotak abu-abu "Diurus HRD (info saja)" (baris ~69–73) **menyatu ke dalam kartu gradasi** (bukan kotak terpisah), judul diganti **"Hubungi HRD untuk follow up item di bawah ini"** (tampil huruf kapital kecil seperti mockup). Isi langkah tidak berubah. Acuan Owner: gambar kartu onboarding yang benar ada di mockup (`onboarding-laptop.png`); jangan menyalin gambar Staging.

### 3. Hari Libur di Absen

- `public.hrd_absen_hari()` mengembalikan `libur` (jadwal efektif orang itu hari ini = libur; pakai `hrd.jadwal_efektif_karyawan(...)`, yang sudah dipakai `hrd_p86_beranda`). Perubahan fungsi lewat migrasi baru; `HariAbsen` di `_hrd/absensi/data.ts` ikut bertambah.
- Kartu jam kerja menampilkan **"Libur hari ini"** sebagai ganti jam, tombol Absen masuk tetap ada, dan catatan kecil di bawah tombol: "Tetap absen akan ditandai Perlu dicek".
- Menekan Absen masuk pada hari Libur membuka konfirmasi: **"Jadwalmu libur, tetap absen? Akan ditandai Perlu dicek"** dengan Batal dan Tetap absen; baru sesudahnya alur kamera berjalan. Absen pulang tidak meminta konfirmasi ini.
- **Penandaan "Perlu dicek" untuk absen di hari libur sudah ada di server** (`20261213004700_hrd_riwayat_absen.sql` baris ~78, `20261221009001_...sql` baris ~284; tidak berlaku bila ada lembur disetujui). Jangan membuat aturan baru; buktikan dengan tes bahwa absen masuk di hari libur muncul "Perlu dicek" di Riwayat absen dan Rekap. Asal aturan: Apps Script `Absensi.js` baris ~251.

### 4. Konfirmasi pengumuman wajib menahan Absen pulang

Perilaku sekarang: banner kuning "Konfirmasi N pengumuman wajib sebelum absen pulang" dan tombol dinonaktifkan; server menolak dengan `P4601` memakai pengumuman milik **pelaku** (`hrd.pengumuman_tahan_pulang(pelaku.id)`, `20261221009700_hrd_akses_pribadi_crew.sql` baris ~116).

Perilaku baru:

- **Akun sendiri:** tombol Absen pulang tetap aktif. Menekannya saat ada pengumuman wajib yang belum dikonfirmasi membuka popup **"Konfirmasi pengumuman"** (chip "Belum konfirmasi", baris "Pengumuman wajib: <judul>", teks "Baca dan konfirmasi pengumuman ini sebelum absen pulang.", tombol **Batal** dan **Buka pengumuman**). Alasan juga ditulis kecil di bawah tombol; banner kuning dihapus. Popup memakai pola dialog keputusan di Design hub.
- **Absenkan teman:** yang ditahan hanya **teman yang belum mengonfirmasi**; kondisi pelaku sendiri tidak menahan teman lain. Teman yang belum konfirmasi: tombol aksi pulangnya membuka popup dengan baris Teman dan Pengumuman wajib, teks "Teman ini belum mengonfirmasi pengumuman wajib. Dia harus mengonfirmasinya lewat akunnya sendiri sebelum bisa diabsenkan pulang. Kamu tetap bisa mengabsenkan kru lain.", dan **hanya satu tombol "Mengerti"**. **Tidak boleh ada tombol atau jalan untuk mengonfirmasi pengumuman atas nama orang lain.**
- **Freelance tidak ikut:** Absen pulang Freelance tidak ditahan pengumuman (Freelance tidak punya akun). Periksa dua fungsi shift Freelance yang sekarang memakai `P4601` (`20261214005101_hrd_shift_freelance.sql` baris ~161, `20261214005103_hrd_tutup_shift_freelance.sql` baris ~122): bila itu menahan Freelance karena pengumuman crew yang mengabsenkan, hapus penahanan itu dan catat perubahan perilaku di DEV.
- **Server (migrasi):** fungsi absen memeriksa `pengumuman_tahan_pulang` milik **subjek** (orang yang diabsenkan), bukan pelaku. `hrd_absen_hari()` mengembalikan untuk tiap teman jumlah dan judul pengumuman wajib yang belum dikonfirmasi (judul boleh dibatasi ringkas) agar popup teman tidak bergantung pada tebakan klien.
- Pemeriksaan di server tetap sumber kebenaran; antrean offline (`use-antrean.ts`) tidak boleh melewati aturan ini saat dikirim.

### 5. Fungsi baca Tim hari ini

Fungsi `public.hrd_*` baru (hanya baca, hanya peran Crew/Team Outlet yang tertaut, **hanya outlet pemanggil**): nama panggilan, status hari ini (masuk dan jam, telat dan jam, belum dengan jam jadwal, libur) per karyawan outlet itu. Tidak mengembalikan data sensitif (gaji, kontak, rekening). Ikuti pola cek akses dan `search_path` fungsi crew yang ada (`20261221009700`). Tampilkan paling banyak lima avatar di HP dan sisanya hitungan "+N".

## Wilayah berkas

`apps/web/app/outlet/page.tsx`, `_hrd/absensi/depan.tsx`, `_hrd/absensi/teman.tsx`, `_hrd/absensi/data.ts`, `_hrd/progres-onboarding.tsx`, `_hrd/pengingat.tsx` (hanya bila perlu), `outlet/absen/page.tsx`, `apps/web/app/gaya/workspaces.ts` (grup Absensi Crew saja), `supabase/migrations/` (fungsi absen, `hrd_absen_hari`, fungsi Tim hari ini), `supabase/tests/`, tes Playwright, `docs/panduan/design-system/`.

## Di luar lingkup

Kartu Riwayat absen, Freelance (nama dan pendaftaran), Jadwal Crew (tugas P105); audit popup dan pemilih segmen Sakit/Izin dan "Berlaku untuk" (P100, audit terpisah); menu Finance dan HRD di `workspaces.ts` (P101, P102); aturan gaji dan denda; Production, Staging dan data.

## Dependensi

P97 sudah digabung. `workspaces.ts` juga diubah P101 dan P102 (grup lain); gabung bergiliran, yang belakangan rebase. Migrasi: pakai nomor sesudah migrasi terakhir di `origin/main` saat mulai dan cek lagi sebelum push.

## Aturan UI dan Design hub

- Pakai komponen yang sudah ada (`KartuRingkasHariIni`, `Status`, `IsiTabelKosong`, `Dialog`, `Button` outline); **jangan membuat gaya baru**. Bayangan memakai nilai aplikasi (tabel "Bayangan" di `docs/panduan/design-system/tombol-aksi.html#bayangan`, bukan `theme.css`). Mockup boleh belum 100% pada efek kecil; **kode aktif dan Design hub yang menang bila beda**.
- Daftar apa pun memakai `TabelCK`; satu hasil aksi satu pesan.
- Perbarui `docs/panduan/design-system/` di tugas yang sama: kartu jam kerja Beranda (skala 08–20), pola popup konfirmasi pengumuman (versi akun sendiri dan versi teman), kartu progres onboarding tanpa kotak abu-abu.
- Bukti laptop 1280×720 dan HP 360 (terang dan gelap) untuk tiap keadaan: masih onboarding, sudah onboarding, Libur, pengajuan kosong, popup akun sendiri, popup teman. Render tangkapan HP dengan emulasi layar (viewport 360), bukan `--window-size` Chrome headless.
- Tes Playwright yang gagal sebelum perubahan dan lulus sesudahnya: tombol Apps Script hilang; kartu shift di atas onboarding; menu Absensi tanpa "Absen"; popup akun sendiri; popup teman tanpa "Buka pengumuman"; konfirmasi Libur. Tes SQL: pulang ditolak untuk subjek yang belum konfirmasi (diri sendiri dan teman), diizinkan bila pelaku belum konfirmasi tetapi teman sudah, Freelance tidak ditahan, absen libur ditandai Perlu dicek.

## Cara uji Owner

1. Masuk sebagai Crew yang onboarding belum selesai: tidak ada tombol Apps Script; kartu jam kerja dan Absen masuk di atas progres; kotak "Hubungi HRD untuk follow up..." menyatu dengan kartu.
2. Crew yang onboarding sudah selesai: Beranda "Halo" dengan pengumuman, jam kerja, satu tombol "Absenkan teman / freelance", Tim hari ini, Pengajuan saya (kosong = ilustrasi). Menu Absensi hanya Riwayat absen dan Jadwal.
3. Hari Libur: kartu "Libur hari ini"; Absen masuk meminta konfirmasi; hasilnya "Perlu dicek" di Riwayat absen.
4. Dengan pengumuman wajib belum dikonfirmasi: Absen pulang akun sendiri membuka popup dengan Buka pengumuman; teman yang belum konfirmasi hanya bisa dilihat popup "Mengerti"; teman yang sudah konfirmasi tetap bisa diabsenkan; Freelance tidak tertahan.
5. Cek di laptop dan HP.

## Mockup

Disetujui Owner 16 Des 2026. Data contoh fiktif; bayangan sudah disamakan dengan aplikasi.

[![Masih onboarding laptop](../modul/hrd/referensi-mockup/p104/onboarding-laptop.png)](../modul/hrd/referensi-mockup/p104/onboarding-laptop.png)
[![Masih onboarding HP](../modul/hrd/referensi-mockup/p104/onboarding-hp.png)](../modul/hrd/referensi-mockup/p104/onboarding-hp.png)
[![Sudah onboarding laptop](../modul/hrd/referensi-mockup/p104/sudah-laptop.png)](../modul/hrd/referensi-mockup/p104/sudah-laptop.png)
[![Sudah onboarding HP](../modul/hrd/referensi-mockup/p104/sudah-hp.png)](../modul/hrd/referensi-mockup/p104/sudah-hp.png)
[![Hari Libur HP](../modul/hrd/referensi-mockup/p104/sudah-libur-hp.png)](../modul/hrd/referensi-mockup/p104/sudah-libur-hp.png)
[![Pengajuan kosong laptop](../modul/hrd/referensi-mockup/p104/sudah-pengajuan-kosong-laptop.png)](../modul/hrd/referensi-mockup/p104/sudah-pengajuan-kosong-laptop.png)
[![Popup Absen pulang laptop](../modul/hrd/referensi-mockup/p104/popup-pulang-laptop.png)](../modul/hrd/referensi-mockup/p104/popup-pulang-laptop.png)
[![Popup Absen pulang HP](../modul/hrd/referensi-mockup/p104/popup-pulang-hp.png)](../modul/hrd/referensi-mockup/p104/popup-pulang-hp.png)
[![Popup Absenkan teman laptop](../modul/hrd/referensi-mockup/p104/popup-absenkan-teman-laptop.png)](../modul/hrd/referensi-mockup/p104/popup-absenkan-teman-laptop.png)
[![Popup Absenkan teman HP](../modul/hrd/referensi-mockup/p104/popup-absenkan-teman-hp.png)](../modul/hrd/referensi-mockup/p104/popup-absenkan-teman-hp.png)

**File sumber HTML:** [beranda-crew.html](../modul/hrd/referensi-mockup/p104/beranda-crew.html) (GitHub hanya menampilkan kode sumbernya; unduh untuk melihat; `#sudah`, `#libur`, `#pengajuan-kosong`, `#pulang`, `#teman`).

## Selesai bila

Semua butir di atas berjalan untuk peran Crew (dan Owner/Manager/HRD yang tertaut sebagai Team Outlet); migrasi berurutan dan lulus tes SQL; `DEV-P104.md` dan `QA-P104.md` terisi (daftar pemakai menu "Absen", bukti per layar dan peran, tes gagal-lalu-lulus, hal yang belum terbukti); Design hub diperbarui; CI cabang hijau; laporan memuat commit per butir.
