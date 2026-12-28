# DEV-P179 · Data contoh gaji

## P179-D · Pemilihan periode dengan absen sah

- Cek Staging 52280556729 melaporkan 4 karyawan terdampak dan 24 pindah ke Tidak tampil. Jumlah baris rekap Desember berubah dari 31 menjadi 4.
- P179 kini memilih bulan terbuka terbaru yang sudah punya minimal satu hari hadir sah karyawan asli pada tanggal 7 atau sesudahnya. Tanggal 7 adalah hari terakhir absen contoh. Skrip membaca sumber `p54_masukan` dan memakai `p55_ada_hari_sah`. Karyawan contoh P83, P87, P90, dan P179 tidak dapat memenuhi syarat ini. Bila tidak ada periode yang cocok, `cek` dan `isi` batal dengan alasan `periode_tanpa_absen_sah_memadai`.
- Jadwal, absen, Bonus, tarif, dan batas denda memakai bulan terpilih. Jadwal P179 berakhir dengan versi kosong pada tanggal 8. P179 yang sudah ada tetap memakai bulan tercatat untuk pengecekan, pengisian ulang, dan pembersihan.
- `cek` melaporkan bulan yang dipilih dan menyimulasikan penulisan lalu rollback. `isi` memeriksa ulang sumber saat dibuat. Jika sumber berubah di antara dua aksi, pilihan untuk data contoh baru bisa berubah. Penjaga benturan jadwal, denda, Berkah, alpa, dan tarif tetap berlaku.
- Pembanding memakai Rekap Gaji aplikasi untuk bulan terpilih. Penambahan satu baris contoh wajib menghasilkan `rekap_sesudah = rekap_sebelum + 1`, `karyawan_lama_terdampak=0`, dan `karyawan_pindah_tidak_tampil=0`. Perpindahan ke Tidak tampil sekarang dihitung sebagai dampak.

## Sisa untuk PM

Kelayakan periode terhadap data Staging menunggu hasil `cek` dari Orchestrator. Jalur Owner untuk TF1, TF2, dan payslip tetap menunggu data contoh yang disetujui.

## Catatan implementasi awal

- Workflow manual dari `main` menjalankan `cek`, `isi`, atau `hapus`. Penjaga koneksi mengikuti P83/P90 dan keluaran hanya berisi status serta angka agregat.
- `cek` mensimulasikan `isi` dalam transaksi serializable lalu selalu membatalkannya. ID jadwal simulasi dihitung tanpa mengambil nomor dari sequence. `isi` mengulang pemeriksaan sebelum commit.
- Pembanding memakai rumus Rekap Gaji aplikasi dan membandingkan keanggotaan, rincian angka, denda, calon Tidak tampil, hasil serta proyeksi Berkah, dan alpa harian Outlet 01. Satu karyawan lama berubah sudah cukup untuk membatalkan isi. Jumlah orang sebelum dan sesudah tetap dilaporkan bila simulasi bisa berlangsung.
- Roster asli Outlet 01 harus tersedia pada 1 Desember. Skrip menyalin roster yang berlaku per hari dan hanya memasukkan P179 pada 1–5 serta 7 Desember. Versi pemulihan pada 8 Desember menghentikan pengulangan pola. Jam absen berasal dari jam efektif setiap tanggal dan skema gajinya normal.
- Jika tarif umum kosong, `cakupan_tarif` melaporkan jumlah karyawan lama dalam Rekap yang bisa terkena perubahan tarif. P179 hanya memeriksa tarif dan denda yang berlaku.
- Kolom foto wajib di database. Absen P179 berisi penanda teks bahwa foto belum diunggah. Pemeriksaan foto tetap terbuka.
- `hapus` mempertahankan seluruh rangkaian P179 saat menemukan periode tertutup, pembayaran atau slip, hasil Berkah dari cron, riwayat karyawan, audit salin rekening, atau rujukan lain yang menghalangi penghapusan. Log menampilkan alasan agregat tanpa isi baris. Baris roster asli tetap tersedia.
- Orchestrator membaca hasil `cek` bersama Owner sebelum menjalankan `isi`. Bila hasilnya `dibatalkan` atau tarif kosong, Owner perlu memutuskan perubahan cakupan lebih dulu. Setelah isi, urutan uji Owner tetap Rekap dan Draf, Bonus P55, TF1, TF2 dengan Wallet tiruan, lalu payslip. Desember tetap terbuka.

## Tindak lanjut keputusan Owner 28 Des (opsi 1 B)

- Hasil `cek` Staging menunjukkan `roster_tidak_tersedia` karena Outlet 01 belum memiliki jadwal pada 1 Desember 2026. Skrip P179 tidak lagi mensyaratkan maupun menyalin roster awal.
- `p179_isi.sql` membuat tepat dua versi `hrd.jadwal_outlet_versi` bertanda `[P179] Jadwal contoh` dengan `peran_penyimpan='owner'` dan `disimpan_oleh IS NULL`. Versi `2026-12-01` berisi satu baris `hrd.jadwal_outlet_anggota` khusus `P179-01` dengan pola dari `p179_absen` (`1111110`, aktif masuk pada 1–5 dan 7 Desember, libur 6 Desember). Versi `2026-12-08` dibuat kosong agar pola tidak berulang pada 8–31 Desember maupun bulan berikutnya. Jadwal dan versi yang sudah ada tidak diubah.
- `p179_rekap.sql` dan `p179_banding.mjs` ikut membandingkan jadwal efektif Outlet 01 sepanjang Desember (`hrd.jadwal_efektif_karyawan`), melengkapi perbandingan Rekap gaji, denda, Berkah, dan alpa. Bila ada versi non-P179 sah di antara 2–7 Desember, `p179_keadaan.sql` langsung berhenti sebelum menulis dengan status `dibatalkan` (`karyawan_lama_terdampak`) bila ada karyawan lain, atau `benturan` bila versi tersebut kosong.
- `p179_keadaan.sql`, `p179_hapus.sql`, dan `p179.py` menambahkan kolom agregat `jadwal_tertahan` dan memperbarui `jadwal_bisa_dihapus` agar mendeteksi versi P179 yang berubah, dibatalkan, beranggota lain, di luar tanggal rencana, maupun duplikat, serta rujukan `P179-01` di versi jadwal non-P179. `hapus` menahan seluruh rangkaian P179 dan melaporkan status `tertahan`, alasan `jadwal_berubah` atau `rujukan_asing`, `jadwal_bisa_dihapus=false`, dan jumlah `jadwal_tertahan`. Pada basis data kosong, `hapus` tetap mengembalikan `sudah_kosong` meski periode ditutup.
- `test_p179.py` menerima `SSN_JALUR=2`, `3`, `ci`, dan `ci2`, serta menambah uji jadwal khusus P179, tumpang tindih 1 dan 5 Desember, jadwal lama 10 Desember yang tetap utuh, perubahan denda, dan laporan bagian jadwal yang tidak bisa dihapus.

## Tindak lanjut keputusan Owner 28 Des (opsi 1 A)

- Hasil `cek` Staging berhenti pada `karyawan_lama_terdampak=28` (`rekap_sebelum=31`, `rekap_sesudah=4`) karena aturan aplikasi memindahkan karyawan `wajib_absen` tanpa absen di Desember ke `tidakTampil` begitu bulan memiliki minimal satu absen sah. Sesuai keputusan Owner 1 A, kondisi ini diizinkan dan dilaporkan lewat angka agregat baru `karyawan_pindah_tidak_tampil`.
- `p179_banding.mjs` hanya mengecualikan karyawan lama (`id <> P179-01`) yang berpindah dari `rekap` ke `tidakTampil` saat `awal` belum memiliki karyawan berabsen hadir, karyawan tersebut `wajib_absen=true`, `tampil_di_web=true`, bukan `HO`, tidak punya baris absen (masuk, pulang, atau durasi) maupun pembayaran/TF 1 beku di `sebelum` maupun `sesudah`, serta nilai `berkah`, `alpa`, dan `jadwal` miliknya tidak berubah. Perubahan apa pun pada karyawan yang tetap tampil atau pada karyawan berabsen/berpembayaran tetap membatalkan `isi` dengan `karyawan_lama_terdampak > 0`.
- `p179.py` dan `p179_keadaan.sql` menambahkan kunci agregat `karyawan_pindah_tidak_tampil` ke skema hasil tervalidasi, dan `p179.py` memeriksa kecocokan `rekap_sesudah = rekap_sebelum - karyawan_pindah_tidak_tampil + 1`.
- Pemeriksaan roster Outlet 01 di `p179_keadaan.sql` diubah memakai CTE `tumpang` agar mencakup versi sah non-P179 pada `2026-12-01` sampai `2026-12-08` inklusif (sebelumnya hanya 2–7 Desember) serta versi aktif sebelumnya yang terbawa ke 1 Desember lewat `hrd.jadwal_versi_pada(outlet_id, bulan)` bila versi itu masih memiliki anggota.
