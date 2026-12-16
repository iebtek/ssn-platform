# P106 · Pendaftaran Freelance oleh Owner dan tab Komponen Gaji

**Tujuan:** Owner yang berhak mengabsenkan Freelance bisa mendaftarkan orang baru tanpa meminjam akun Crew. Pengguna Komponen Gaji dapat berpindah tab tanpa kehilangan isian tanpa sadar dan kembali ke sub-tab yang dimaksud.

**Keputusan Owner 16 Des 2026:** `LOCK P106` mengonfirmasi penerbitan brief dan pelaksanaan sekarang. 3 A satu paket untuk C#1; 4 A sembunyikan akses Freelance dari layar Absen untuk Manager dan HRD; 5 A Owner boleh mendaftarkan Freelance baru; 5 B jalankan sekarang. Satu cabang `codex/p106`, satu commit per butir termasuk tes dan dokumentasinya, satu push akhir. Dasar: `de445804`, P101/P104/P105 sudah digabung. Baca AGENTS.md, [BUG-68](bug/BUG-68-tombol-freelance-buntu-non-crew.md) dan [BUG-69](bug/BUG-69-tab-komponen-gaji-isian-dan-alamat.md). Gunakan kondisi terbaru di bawah, bukan dugaan lama pada kartu.

## 1. BUG-68 · sisa setelah P104

- Jangan buat ulang tombol. Cek `gaya/workspaces.ts`, `_hrd/absensi/depan.tsx` dan `_hrd/absensi/teman.tsx` di bawah `apps/web/app/`. Uji alur P104: Absenkan teman / freelance → Freelance. Akses wakil sudah Crew/Owner. Buktikan menu, tombol, tautan langsung, cari dan catat tetap sesuai. Manager/HRD tetap tidak boleh memakai alur Outlet ini, termasuk dari alamat langsung dan fungsi server. Jangan cabut akses pengelolaan Freelance di kantor pusat atau absen pribadi.
- Yang belum sesuai: `apps/web/app/outlet/freelance/page.tsx` membatasi Daftar freelance baru ke Crew (termasuk aksi saat tabel kosong). Beri Owner yang memenuhi syarat Outlet yang sama akses ke formulir, simpan dan alur menuju absen masuk seperti Crew. Jangan otomatis mencatat shift.
- Tambahkan satu migrasi baru setelah versi tertinggi (saat brief `20261221010603`, cek ulang sebelum push). Perbarui hanya `public.hrd_daftar_freelance(jsonb)` dari `20261221010500_hrd_freelance_nama_satu_kata.sql` menggunakan pemeriksaan pelaku setara `hrd.p104_pelaku_shift()` seperti cari/catat. Jangan memperluas helper umum, hak tabel atau fungsi lain. Pertahankan keamanan fungsi, pelaku asli, keterkaitan karyawan dan Outlet aktif non-HO dari sesi, validasi, duplikasi, nama satu kata dan seluruh aturan P105. Jangan percaya identitas atau Outlet dari klien. Tanpa akses tambahan bagi akun tak tertaut, anonim, nonaktif atau peran lain. Jangan mengubah migrasi lama.
- Tes pgTAP dan Playwright: sebelum/sesudah untuk Owner dan Crew, penolakan untuk peran lain, akun tanpa tautan, HO dan Outlet nonaktif. Uji tabel kosong dan isi, simpan, pelaku dan Outlet sebenarnya, percobaan duplikat, jalur masuk. Cari ekspektasi lama (termasuk `tests/p97-crew.spec.ts`, P51 dan tes SQL) dan ubah hanya yang digantikan keputusan ini. Pertahankan tes negatif nyata.

## 2. BUG-69 · isian dan riwayat tab

- Reproduksi dengan data sintetis di `apps/web/app/head-office/komponen-gaji/page.tsx`, `pengaturan-gaji/{tarif-gaji,tabel-pengaturan}.tsx`, `seblak-berkah/` serta pengalihan alamat lama. Catat mana yang terbukti. Tab atas memakai `?tab=`, sub-tab Tarif masih state lokal. Jangan menganggap semua perpindahan sudah kehilangan data: sub-tab punya konfirmasi sendiri.
- Untuk Tarif umum dan Per karyawan, jaga isian belum disimpan saat ke Seblak Berkah lalu kembali, termasuk Kembali/Maju browser. Utamakan mempertahankan draf di memori halaman, tanpa simpan otomatis, tanpa penyimpanan lokal permanen dan tanpa popup baru. Pertahankan perlindungan perubahan pada sub-tab dan aturan Batal/Simpan. Jangan buang diam-diam lewat riwayat browser. Pastikan isian Pengaturan Seblak Berkah tidak ikut hilang saat berpindah balik. Jika perlu keputusan UI baru, laporkan dulu. Setelah simpan/batal tidak boleh muncul draf usang. Jangan bocorkan draf antar akun, peran atau periode; jangan izinkan simpan ke periode yang sudah ditutup. Tab tersembunyi tidak boleh menerima fokus, memicu aksi ganda, menutupi tab aktif atau mengganggu gulir.
- Sub-tab masuk alamat `?tab=tarif-gaji&sub=…` dengan nilai stabil, bukan data isian. Navigasi manual, tautan langsung, muat ulang, Kembali/Maju dan pengalihan dari alamat lama harus konsisten. Sub tidak valid → Tarif umum. Jangan menambah riwayat saat konfirmasi dibatalkan. Pertahankan akses sesuai P101 termasuk Finance hanya lewat Transfer karyawan untuk daftar terkait. Jangan ubah izin gaji di server, rumus, tarif atau isi tabel.
- Playwright gagal sebelum/lulus sesudah, termasuk kedua sub-tab, konfirmasi batal/buang, riwayat, simpan satu kali, periode/akun berganti, dan tautan lama. Uji peran pengubah, pembaca dan yang ditolak sesuai akses asli. Buktikan tidak ada penyimpanan saat hanya berpindah tab. Bila dugaan tidak terjadi, catat bukti dan jangan mengubah perilaku yang sudah benar.

## Batas dan bukti

Hanya aplikasi terkait di atas, migrasi pendaftaran, tes, `docs/modul/hrd/DEV-P106.md` dan `QA-P106.md`, serta Design Hub bila aturan tab bersama perlu diperbarui. Ikuti `docs/panduan/design-system/index.html` dan `docs/panduan/desain-kartu-ringkasan.md`. Pertahankan TabelCK/DaftarInduk, pagination bersama hanya di atas ukuran terkecil, HP tabel horizontal (kolom pertama beku, Status kedua bila ada, Aksi kanan, teks panjang satu baris dan dapat dibuka), termasuk kartu terbuka; satu hasil aksi satu pesan. Jangan mengubah komponen bersama. Jika ternyata diperlukan, berhenti untuk perluasan lingkup dan bukti lintas semua pemakai sesuai CLAUDE.md.

Uji lokal saja, data sintetis; jangan sentuh Staging, Prod, sumber asli atau kirim notifikasi luar. Tanpa data pribadi atau rahasia di repo, tangkapan maupun laporan. Verifikasi identitas Git eksplisit untuk publikasi sebelum commit dan metadata sebelum push tanpa mencetak nilainya. Catat berkas, migrasi, cakupan per peran, tes merah/hijau, keterbatasan dan bukti layar laptop 1280×720 dan HP 360, terang/gelap. Cocokkan per bagian dengan acuan P101, termasuk isi tab, tinggi tabel dan keterjangkauan aksi. Jangan melonggarkan tes atau mengubah CI. Jalankan regresi relevan P51/P97/P101/P104/P105, cek tipe dan lint. Jangan gabung sendiri.

## Tangkapan

Kedua temuan dari tinjauan kode, tanpa tangkapan Owner. Lampirkan hasil pengujian sintetis di QA, bukan sebagai pengganti mockup.

## Cara uji Owner

1. Di Staging sebagai Owner tertaut ke Outlet, buka Absenkan teman / freelance → Freelance. Periksa Daftar freelance baru, coba dengan data uji yang diizinkan, pastikan menuju langkah masuk tanpa mencatat shift otomatis. Manager dan HRD tidak melihat pintu masuk ini.
2. HRD → Gaji → Komponen Gaji. Ubah Tarif umum tanpa menyimpan, ke Seblak Berkah lalu kembali. Cek isian dan batalkan. Ulangi dengan Per karyawan. Uji Kembali/Maju serta buka ulang tautan Per karyawan; yang diingat tautannya adalah tab, bukan angka draf.

## Mockup

Tidak ada desain baru. Acuan tab P101, pertahankan tampilan dan kontrolnya:

[![Tarif umum laptop](../modul/hrd/referensi-mockup/p101/tarif-umum-laptop-terang.png)](../modul/hrd/referensi-mockup/p101/tarif-umum-laptop-terang.png)
[![Per karyawan HP](../modul/hrd/referensi-mockup/p101/per-karyawan-hp-terang.png)](../modul/hrd/referensi-mockup/p101/per-karyawan-hp-terang.png)
[![Seblak Berkah HP](../modul/hrd/referensi-mockup/p101/seblak-berkah-hp-terang.png)](../modul/hrd/referensi-mockup/p101/seblak-berkah-hp-terang.png)
