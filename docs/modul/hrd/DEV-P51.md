# DEV P51 · Freelance

## Keputusan Owner

- Shift 07.55–16.00 menghasilkan Rp44.500. Rumus Sheet J/K/R memakai Rp5.500/jam, membulatkan ke Rp500 terdekat, dan membatasi waktu dibayar 12 jam per shift. Kurang dari 1 jam tetap dihitung dengan peringatan.
- Shift dicatat menurut Outlet kerja dari sesi Crew. Setelah shift ditutup, Crew bisa mulai shift lain. Pengiriman ulang memakai UUID yang sama. Kunci database mencegah dua shift terbuka bersamaan untuk satu subjek. Tanggal WIB dipakai untuk tampilan dan pengelompokan.
- HRD boleh mengisi jam pulang manual atau menolak shift tanpa jam pulang. Setelah ditolak, shift lepas dari indeks yang menjaga satu shift terbuka per subjek. Crew dapat mulai shift baru.
- HRD memeriksa selfie di Periksa foto P48. Persetujuan Freelance dari awal sampai akhir tuntas diuji setelah P48 berjalan.
- Finance membaca daftar siap bayar P57. P51 tidak membuat lonceng atau transaksi Wallet.

## Data dan akses

- `hrd.freelance` menyimpan registri privat. `hrd_daftar_freelance(data)` dari sesi Crew menegakkan normalisasi dan kendala unik. `hrd_cari_freelance()` mengembalikan nama lintas Outlet, status dan jam dari Outlet Crew, serta aksi yang sah. Nomor dan data bayar tetap di tabel privat.
- `hrd_catat_freelance(data)` mencatat masuk atau pulang. Untuk masuk, `id` kiriman juga menjadi `shift_id`. Untuk pulang, `shift_id` merujuk shift yang terbuka di Outlet kerja. Server menyimpan pelaku, waktu, lokasi, alasan bila perlu, dan rujukan bukti. Kiriman offline menyimpan jam HP dengan batas 72 jam. Pulang offline kedaluwarsa mengarahkan Crew ke HRD untuk isi jam pulang. Kiriman masuk kedaluwarsa mengarahkan Crew ke HRD untuk memeriksa catatan.
- `hrd_putus_shift_freelance(p_shift,p_setuju,p_catatan)` khusus HRD. Persetujuan memerlukan jam pulang, dua hasil foto OK dengan jejak pemeriksa, dan data bayar lengkap. Putusan menyimpan akun, waktu, catatan, serta nominal yang disetujui. Owner dan Manager dapat membaca daftar HRD.

- `hrd_isi_pulang_freelance(p_shift,p_pulang,p_alasan)` khusus HRD dan hanya berlaku pada shift terbuka. Jam pulang harus sesudah masuk dan paling lambat jam server saat ini. Alasan wajib, maks. 500 karakter. Audit menyimpan akun HRD, waktu pengisian, dan alasan. Jam pulang manual ditandai di daftar. Perhitungan tetap dibatasi 12 jam. Status menjadi Menunggu HRD dan persetujuan tetap mensyaratkan bukti foto masuk serta pulang yang telah diperiksa.
- Penyimpanan jam shift memeriksa irisan terhadap shift lain yang memiliki jam lengkap dan belum ditolak HRD, lintas Outlet. Saat masuk, cek apakah jam masuk jatuh di dalam shift yang telah ditutup. Saat pulang, termasuk pulang manual, cek seluruh rentangnya. Waktu akhir satu shift boleh sama dengan waktu awal shift berikutnya. Pencatatan dan perubahan waktu diserialkan per subjek. Jika pulang Crew beririsan, shift tetap terbuka dan pesan mengarahkan Crew ke HRD.
- Registri memakai kunci pencarian nomor e-wallet agar bentuk 62 dan 08 setara. Ejaan penyedia mengabaikan spasi dan tanda hubung. Crew dapat memilih **E-wallet lainnya** untuk penyedia yang belum tercantum. Formulir dan RPC memakai awalan lokal untuk nomor e-wallet baru. Nomor lama tetap bisa ditemukan untuk deteksi ganda. Nomor bank tetap dibandingkan dengan digit yang disimpan.

## Kontrak P48 dan P57

- P48 membaca `hrd.foto_shift_freelance` di server. Satu baris per bukti, dipasangkan dengan `shift_id` dan `jenis`. Objek berada di bucket privat `hrd-absensi` dengan jalur `<akun>/freelance/<id-kiriman>.jpg`. Sesi HRD dapat meminta tautan sementara ke foto yang tertaut.
- RPC Periksa foto milik P48 menulis `hrd.freelance_absen.status_foto` (`ok` atau `ditolak`), `diperiksa_oleh`, `diperiksa_pada`, dan `catatan_foto`. Dalam transaksi, kunci `hrd.freelance_shift` lebih dulu dan periksa putusan HRD sebelum mengubah foto, supaya hasil review dan persetujuan konsisten. P54 memakai tanggal shift dan jalur foto untuk retensi.
- P57 membaca `hrd.freelance_siap_bayar` di server. `id` adalah identitas tagihan per shift. `outlet_id` adalah Outlet kerja untuk Wallet. Nominal sudah disetujui HRD. RPC `hrd_freelance_siap_bayar()` untuk Owner/Finance menampilkan empat digit akhir saja. P57 menetapkan `dibayar_pada` dalam transaksi pembayaran dan dapat mengosongkannya melalui alur pembatalan miliknya. Status **Sudah dibayar** dan daftar siap bayar membaca kolom itu.
- Migrasi P51 memakai `20261214005100` sampai `20261214005109`, setelah P49 `20261214004900`. P53 belum menambah migrasi saat diperiksa. Tanda tangan RPC dihasilkan dari Supabase lokal. Hanya entri P51 yang disalin karena cadangan lokal menyimpan perbedaan skema modul lain.

## Acuan layar

- Daftar Crew mengikuti pola Absenkan teman untuk pencarian, tabel beku, dan aksi ikon. Daftar HRD mengikuti Verifikasi pengajuan untuk filter dan dialog putusan. Posisi pencarian dan pagination Crew diperiksa terhadap Supplier.
- Formulir memakai Stepper P46, isian Data Karyawan, pilihan penyedia dari saran Apps Script, dan bilah aksi P46. Duplikat ditandai pada isian terkait. Setelah pendaftaran, kamera langsung dibuka dengan nama subjek.
- Kamera dan ringkasan mengikuti P46. Bukti dikompres di browser. Setelah kirim, satu hasil Tercatat menunjukkan status dan Outlet kerja. Tombol Ke daftar freelance memakai bilah bersama. Antrean perangkat mengikuti pola P46 dengan penyimpanan terpisah per akun.

## Integrasi P49 dan P53

- Merge biasa dari `origin/main` pada `cc38012c` menyatukan menu **Jadwal** dan **Freelance** di grup HRD Head Office. Jadwal Crew tetap di menu **Absensi**, dan Freelance Crew tetap lewat pintasan **Absen → Freelance**. Aturan peran, akses halaman, dan RPC tetap sama seperti pada paket asal.
- Seluruh 157 versi migrasi pada cabang gabungan terpasang pada proyek lokal kosong di port jalur 3. Hasil generate dibandingkan dengan tipe gabungan untuk 22 RPC terkait Jadwal/Freelance. Semua cocok.

## Perlu keputusan Owner

- Konfirmasi bahwa shift **Ditolak HRD** yang sudah memiliki jam pulang tidak menghalangi pencatatan ulang untuk waktu yang sama. Pada mode malam, P51 mengecualikan shift ditolak dari cek irisan. Penolakan final dan daftar siap bayar hanya menerima shift yang disetujui.

## Sisa untuk PM

- Koreksi rekening salah ketik dicatat untuk P57.
- Uji persetujuan dari layar Periksa foto setelah P48 tersambung. P57 menyambungkan bukti transfer dan Wallet serta menetapkan status dibayar. Uji retensi foto mengikuti P54.
