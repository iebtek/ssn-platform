# P83 · Data contoh di Staging (cabang `codex/p83`)

**Tujuan:** layar Jadwal, Absensi, Gaji, dan Finance di Staging punya isi saat Owner uji end-to-end per menu.

**Keputusan Owner (13 Des 2026):** uji di Staging; Wallet tiruan dan WhatsApp hanya sampai tautan terbuka; putaran pertama cukup akun Owner (putaran Crew menyusul); data contoh harus bisa diulang. Di-lock Owner: `LOCK P83`.

**Keadaan sekarang:** database Staging hanya ditulis dari GitHub Actions (`SUPABASE_STAGING_DB_URL`). Pola yang sudah ada: `.github/workflows/wallet-staging.yml` dan `scripts/finance/pasang-wallet-staging.py` (`koneksi_db`; ref Staging dari `scripts/auth-staging/supabase/config.json`, `remotes.staging`). Belum ada pengisi data contoh. Pakai ulang penjaga itu, jangan menulis penjaga kedua yang berbeda.

## Butir (satu commit per butir)

1. **Skrip `scripts/data-contoh/`** dengan tiga aksi: `cek`, `isi`, `hapus`. Hanya jalan ke ref Staging yang tercatat; ref Prod dan alamat lain ditolak sebelum tersambung. `isi` dan `hapus` satu transaksi: gagal berarti tidak ada yang berubah.
2. **`isi`.** Sekitar 12 orang, "Karyawan contoh 01" dst., dua per tempat (00 Central Kitchen dan Outlet 01–05). Jadwal dan absen **1 November s.d. 12 Desember 2026**. Kasus yang harus ada: telat ringan, telat berat, telat lebih dari 5 kali sebulan, lembur Outlet (per hari) dan CK (per menit), izin atau sakit, banding menunggu, foto belum dicek, serta SPV atau Wakil SPV. PM menunda skenario Freelance dan pembeda satu karyawan tanpa rekening ke tugas lanjutan. Dijalankan berulang tidak membuat data dobel; hanya menambah yang belum ada, tidak menimpa data contoh yang sudah diubah Owner saat uji. Outlet yang tidak aktif di Staging dilaporkan dan dilewati, bukan diaktifkan.

   **Pengecualian Staging khusus P83 (keputusan PM):** skrip boleh menyimpan versi jadwal contoh lewat SQL mulai 1 November 2026 untuk lokasi aktif yang belum punya versi berlaku pada atau sebelum tanggal itu. Lokasi yang punya versi lebih baru tetap boleh diisi. Versi yang sudah ada tetap berlaku mulai tanggalnya dan tidak disentuh. Daftar anggota versi contoh hanya berisi Karyawan contoh. Aturan simpan jadwal aplikasi tetap berlaku untuk pengguna. Sebelum dipakai, uji bahwa jadwal karyawan di luar daftar tetap `NULL`, pemeriksaan absen tidak menambahkan `di_luar_jadwal`, dan jam kerja serta hitungan karyawan asli tetap sama. Jika berubah, berhenti dan minta keputusan PM. `hapus` membuang versi contoh atau melaporkannya bila terkunci. `cek` melaporkan per kode lokasi apakah versi contoh berlaku dan sampai kapan.

3. **`hapus`.** Hanya baris yang dibuat alat ini (dikenali dari penanda atau ID tetap, bukan dari kemiripan nama). Hapus riwayat untuk pengajuan ber-ID P83 dan putusan foto atau hari milik karyawan contoh dalam rentang kalender P83, sebelum menghapus pengajuan atau absen yang terkait. Pada Seblak Berkah, hapus catatan review sebelum hasil voucher contoh yang belum dibayar dan bebas dari rujukan transfer maupun audit salin rekening. Pertahankan catatan yang dikunci aplikasi, termasuk slip terbit, periode ditutup, dan bukti transfer. Trigger tetap aktif. Laporkan jenis dan jumlah yang dihapus atau dipertahankan.
4. **`cek`.** Jumlah data contoh per jenis, dan apakah tarif serta pengaturan yang dibutuhkan Periode gaji November dan Desember **terisi atau kosong**. Yang kosong hanya dilaporkan, tidak diisi. Bila periode yang akan diisi sudah ditutup, `isi` berhenti tanpa mengubah apa pun. Untuk November dan Desember 2026, `cek` memperkirakan jumlah karyawan lama yang akan berubah keanggotaannya dalam rekap atau daftar calon Tidak tampil. `isi` membandingkan hasil yang sama sebelum dan sesudah pengisian dalam satu transaksi. Bila ada dampak, `isi` menampilkan jumlah per bulan dan membatalkan seluruh pengisian kecuali `izinkan_terdampak` bernilai `true`.
5. **Workflow `.github/workflows/data-contoh-staging.yml`.** `workflow_dispatch`, pilihan aksi (bawaan `cek`), hanya dari `main`, grup `concurrency` sama dengan migrasi Staging, pemilihan runner sama dengan `wallet-staging.yml`. Input boolean `izinkan_terdampak` bawaan `false`, hanya untuk `isi`. Orchestrator memakai `true` setelah Owner setuju.
6. **Tes di CI** pada Supabase lokal: `isi` dua kali menghasilkan jumlah yang sama; `hapus` tidak menyentuh baris yang sudah ada sebelumnya; dengan tarif uji, hitungan gaji November tidak kosong; penjaga menolak ref selain Staging. Uji juga bahwa pengisian batal utuh bila ada karyawan lama terdampak tanpa izin, berjalan dan melaporkan jumlah dengan izin, serta berjalan biasa bila dampaknya nol.

## Aturan aman

- **Repo dan log Actions terbuka untuk umum.** Keluaran hanya jumlah dan status. Jangan mencetak nama orang, email, nominal tarif, rekening, atau alamat database.
- Data jelas fiktif. Nomor HP dan rekening tidak valid; bila email wajib, pakai `@contoh.invalid`. Tidak membuat akun login dan tidak menautkan ke akun asli.
- Data dan pengaturan yang sudah ada di Staging tidak diubah (termasuk versi jadwal, tarif, dan omzet). Bila data contoh tidak bisa masuk tanpa mengubahnya, **berhenti dan tanya**.
- Tidak ada efek keluar: tanpa panggilan Wallet, WhatsApp, atau pemberitahuan/lonceng ke akun asli. Periksa trigger pada tabel yang ditulis.
- Siapkan gambar polos bertanda CONTOH tanpa wajah di `hrd-absensi` lewat Storage API sebelum transaksi `isi`. Pakai pola nama berkas aplikasi dengan prefix UUID khusus P83. `cek` hanya melaporkan jumlah gambar tersedia atau kurang. Setelah transaksi `hapus`, buang hanya berkas dengan prefix P83 yang sudah tidak dirujuk.
- Keputusan Owner 13 Des 2026 (2 A): pada `isi` dan `hapus`, workflow mengambil kunci server melalui Management API memakai secret `SUPABASE_ACCESS_TOKEN`. Ref wajib cocok dengan Staging di repo sebelum ada sambungan. Langkah yang sama memasang `add-mask` sebelum memakai kunci hanya untuk unggah dan hapus selfie P83. Kunci tinggal di memori proses. Log, berkas, artefak, dan `GITHUB_ENV` tidak memuat kunci. `cek` memakai database saja.
- Data harus memenuhi aturan yang sama dengan alur aplikasi; pakai fungsi aplikasi bila bisa.
- Tidak ada berkas di `supabase/migrations/` atau `supabase/seed.sql`, tidak ada perubahan `apps/` atau skema. Bila ternyata perlu, berhenti dan tanya.
- Agent **tidak menjalankan** workflow dan tidak tersambung ke Staging atau Prod. Orchestrator yang menjalankan setelah gabung.

## Selesai bila

- Butir 1–6 ada, CI cabang hijau.
- `docs/modul/hrd/DEV-P83.md` dan `QA-P83.md`: daftar kasus dan cara memastikannya, apa yang tidak bisa dihapus, dan pengaturan apa yang diperiksa `cek`.

## Cara uji Owner

1. Staging, HRD › Gaji › Periode gaji, pilih November 2026: Total TF 1 terisi dan tabel Temuan punya angka.
2. Rekap absen November: ada Karyawan contoh dengan telat dan lembur.
3. HRD › Jadwal: Karyawan contoh terlihat di tab Outlet yang sebelumnya belum punya jadwal. Untuk Outlet yang sudah punya jadwal, lihat versi contoh lewat Riwayat versi bila Outlet itu memenuhi syarat pengisian.
4. Finance › Transfer karyawan: pilih November 2026 dan cek daftar calon transfer dari hasil rekap bila tarif tersedia. Semua Karyawan contoh tertahan karena rekeningnya kosong. Jangan tandai voucher Seblak Berkah milik Karyawan contoh sebagai dibayar.
5. Bila `cek` atau `isi` menunjukkan ada karyawan lama terdampak, jangan pilih **Tutup periode** untuk November atau Desember selama data contoh masih ada. Penutupan bisa menyembunyikan karyawan tersebut dari web. Hapus data contoh dulu.
