# QA P47 · Riwayat absen dan Banding

## Hasil otomatis

| Kriteria | Bukti |
|---|---|
| Jam aktual, jam dibayar, toleransi, batas pulang cepat, pembulatan, jam CK per tanggal, Izin dan Lembur | Lulus. 10 tes `jam-absen.test.ts`, 6 tes regresi domain M2, dan dua skenario gabungan di pemeriksaan cakupan. |
| Kru hanya membaca kalender dan Banding sendiri | Lulus lewat panggilan server dengan peran Crew sendiri, Crew lain, dan HRD. Akses langsung ke kejadian P46 dan RPC internal ditolak. |
| Batas tanggal 2 dan 3 WIB, pengajuan ganda, penolakan nyata setelah tenggat, dan periode tertutup | Lulus. 43 cek SQL P47 menguji batas hingga detik terakhir tanggal 2, pergantian tahun, kiriman manual dan tautan Riwayat, periode belum diketahui, serta tutup periode saat pengajuan dan saat putusan. |
| Putusan dan lonceng | Lulus. SQL membuktikan bukti P46 tetap utuh, persetujuan lewat tenggat bertanda TF 2, serta satu pemberitahuan dengan tautan terkait untuk setiap transisi. Putusan ulang tidak menambah pesan. |
| Regresi P46 dan P37 | SQL P46 38/38 dan P37 48/48. P37 dijalankan dalam transaksi uji terisolasi. Dua isi kompensasi sisa uji di jalur 1 sempat menambah hitungan global P37 pada kode P47 dan pada fungsi M2 asli dari `main`. |
| Typecheck, lint, tes paket, build | Typecheck lulus, lint tanpa galat dengan dua peringatan lama di skrip mockup. Vitest 363 lulus, dua dilewati. Pemeriksaan cakupan domain 90,82%. Build Webpack lulus. Turbopack gagal membuka port internal di lingkungan ini. |

Migrasi diuji di Supabase lokal jalur 1. Nomor migrasi P47 `20261213004700` sampai `20261213004703` berada sesudah migrasi terakhir `main` `20261211005902` dan `origin/codex/p50` `20261212005001`.

Regresi tinjauan kedua menegaskan Banding Pulang kosong hari ini ditolak, kemarin diterima, serta input tanggal konteks yang salah mendapat pesan Indonesia. Kasus penolakan sebelum tenggat masih mengikuti keputusan 51.

## Layar 360 dan 1280 px

Playwright P47 lulus 4/4 pada masing-masing Chromium 360, Chromium 1280, dan WebKit 360. Regresi Playwright P37 lulus 5/5 pada Chromium 360. Alur P47 menguji pilihan bulan, gembok, formulir terikat, satu pesan saat kirim, dan tautan lonceng Crew serta HRD. Tes revisi juga memastikan aksi Pulang kosong hanya muncul mulai kemarin, formulir hari ini tidak bisa dikirim, dan pesan sukses tampil sekali sebelum parameter URL dibersihkan.

Riwayat dibandingkan dengan Supplier di lebar 360 dan 1280. Tepi judul, bilah filter, dan tabel relatif sejajar. Riwayat memakai pemilih Periode sebagai filter utama. Pagination memakai komponen dan batas 25 baris yang sama dengan Supplier dan tampil di bawah tabel. Ringkasan berada di antara judul dan filter seperti mockup Riwayat. Tes HP memastikan hanya wadah tabel yang melebar untuk digeser. Tes keseragaman daftar CK lulus 1/1 mencakup 14 menu, setelah Storage lokal dinyalakan untuk fixture foto nota.

| Layar | 360 px | 1280 px |
|---|---|---|
| Riwayat absen | [360](qa-screenshot/p47/riwayat-360.png) | [1280](qa-screenshot/p47/riwayat-1280.png) |
| Riwayat lewat batas | [360](qa-screenshot/p47/riwayat-lewat-batas-360.png) | [1280](qa-screenshot/p47/riwayat-lewat-batas-1280.png) |
| Formulir Banding | [360](qa-screenshot/p47/form-banding-360.png) | [1280](qa-screenshot/p47/form-banding-1280.png) |
| Detail dari lonceng Crew | [360](qa-screenshot/p47/lonceng-crew-360.png) | [1280](qa-screenshot/p47/lonceng-crew-1280.png) |
| Detail dari lonceng HRD | [360](qa-screenshot/p47/lonceng-hrd-360.png) | [1280](qa-screenshot/p47/lonceng-hrd-1280.png) |

## Cara uji Owner di HP

1. Sebagai Crew, buka Team Outlet → Absensi → Riwayat absen. Ganti bulan dan geser tabel mendatar sampai kolom Aksi. Periksa bahwa ringkasan hanya berisi hitungan.
2. Pada contoh Pulang kosong dari kemarin, ketuk ikon Banding. Cek bahwa baris Pulang kosong hari ini belum punya aksi Banding. Periksa tanggal dan pengaju sudah terikat. Isi alasan, kirim, dan lihat status Menunggu banding ketika kembali ke Riwayat.
3. Buka bulan lalu yang melewati tenggat. Cek ikon gembok pada baris yang sebelumnya memenuhi syarat Banding.
4. Sebagai HRD, buka lonceng Banding baru. Pastikan rincian yang dimaksud terbuka. Putuskan pengajuan. Sebagai Crew, buka lonceng Hasil banding dan cek putusan untuk pengajuan yang sama.

## Belum terbukti di lingkungan nyata

- Alpa/Libur dari jadwal produksi P49, hasil Periksa foto dan atribut nyata dari P48, serta status periode yang ditutup lewat P54. SQL memakai pengganti sumber yang berlaku selama transaksi tes saja.
- Label Tukar jadwal tetap menunggu sumber resmi P49. Koreksi TF 2 sudah ditandai di hasil Banding, sedangkan perhitungan/pembayaran memakai P53/P54/P57.
- HP asli, login Google sungguhan, dan hasil uji mundur dengan arsip Sheet asli masih menunggu uji lanjutan.
