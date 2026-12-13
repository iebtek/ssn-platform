# QA P90 · Data contoh Alur 4

Diuji 14 Desember 2026 pada Supabase lokal jalur 3 dengan akun sintetis. Semua putusan memakai fungsi aplikasi yang biasa dipakai Owner.

| Kriteria | Hasil dan bukti |
| --- | --- |
| 1. Layar Owner tanpa foto | **Lulus** pada Chromium 360 dan 1280 px serta WebKit 360 px. Maintenance menampilkan dua Perlu validasi dan dua Perlu verifikasi. Rincian memuat riwayat tanpa foto. Valid, Tidak valid, Sesuai, dan Belum sesuai tersimpan. Laporan CheckPoint menampilkan dua Perlu dicek, satu Tepat, satu Telat. Rincian bisa dibuka, dan Setujui serta Tolak tersimpan. Alasan kosong menonaktifkan tombol di kedua layar dan ditolak jika fungsi database dipanggil langsung. |
| 2. Workflow manual | **Lulus lokal**. Tes menolak event, ref, sumber workflow, target database, dan percobaan tulis kedua yang salah. Simulasi keluaran PostgreSQL memastikan pesan mentah tidak masuk log. Uji koneksi memeriksa parameter TLS dan CA yang dikirim ke klien. |
| 3. Transaksi dan nomor | **Lulus**. Cek baca saja. Isi menghasilkan 1 karyawan, 4 Maintenance, 4 CheckPoint. Ulang mempertahankan putusan dan lonceng. Bulan terkunci, keadaan parsial, benturan identitas, dan penulis bersamaan ditolak. Galat sesudah penulisan serta jumlah yang sengaja diubah membatalkan seluruh isi. Crew uji membuat laporan biasa sesudah isi dengan nomor berikutnya dari fungsi asli. |
| 4. Efek pengisian | **Lulus**. Setiap akun Owner dan Manager pembanding mendapat empat lonceng. Logistik pembanding mendapat dua setelah Valid dan Belum sesuai. Crew dan Inventory pembanding tetap nol. Tes mencocokkan penerima dan isi, serta memastikan tidak ada lonceng tambahan dan tidak ada perubahan tabel terkait WA, Wallet, Faktur, stok, pengambilan barang, atau Storage. Rekap gaji November–Januari sama sebelum isi, sesudah isi, dan sesudah putusan. Akses tulis Inventory ditolak. |
| 5. Penghapusan | **Lulus**. Data yang sudah diputus beserta lonceng bertaut persis ke dua layar Maintenance terhapus di lokal. Data pembanding dan lonceng dengan tautan yang mirip tetap ada. Jika ada rujukan lain, penghapusan ditahan dengan jumlah. Penghapusan ulang mengembalikan status kosong. |

## Perintah dan hasil

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` selesai dengan kode keluar 0. Tes domain 432 lulus dan 2 dilewati oleh suite. Lint mencatat 3 peringatan di berkas lama.
- `SSN_JALUR=3 python3 -B scripts/data-contoh/test_p90.py -v` lulus 6 tes. Suite ini juga dipanggil oleh job DB di CI yang cakupannya mencakup `scripts/data-contoh/`.
- `SSN_JALUR=3 pnpm jalur build` lulus. `SSN_JALUR=3 pnpm test:e2e:cepat tests/p90-data-contoh.spec.ts` lulus 1 tes. `SSN_JALUR=3 pnpm jalur test --project=chromium-1280 --project=webkit-360 tests/p90-data-contoh.spec.ts` lulus 2 tes.
- Bukti layar terang ada di [qa-screenshot/p90](qa-screenshot/p90/), termasuk daftar, validasi, verifikasi, dan penolakan CheckPoint pada 360 dan 1280 px.

## Belum dibuktikan

Hasil CI GitHub, sertifikat dan koneksi Staging sungguhan, jumlah penerima Staging, login Google sungguhan, dan uji di HP fisik. Workflow Staging belum dipicu. Bukti tanpa foto memakai database dan layar lokal. Uji laporan biasa untuk penomoran memakai metadata foto sintetis yang ikut dibatalkan dalam transaksi lokal.
