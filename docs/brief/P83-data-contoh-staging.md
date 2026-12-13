# P83 · Data contoh di Staging (cabang `codex/p83`)

**Tujuan:** layar Jadwal, Absensi, Gaji, dan Finance di Staging punya isi saat Owner uji end-to-end per menu.

**Keputusan Owner (13 Des 2026):** uji di Staging; Wallet tiruan dan WhatsApp hanya sampai tautan terbuka; putaran pertama cukup akun Owner (putaran Crew menyusul); data contoh harus bisa diulang. Di-lock Owner: `LOCK P83`.

**Keadaan sekarang:** database Staging hanya ditulis dari GitHub Actions (`SUPABASE_STAGING_DB_URL`). Pola yang sudah ada: `.github/workflows/wallet-staging.yml` dan `scripts/finance/pasang-wallet-staging.py` (`koneksi_db`; ref Staging dari `scripts/auth-staging/supabase/config.json`, `remotes.staging`). Belum ada pengisi data contoh. Pakai ulang penjaga itu, jangan menulis penjaga kedua yang berbeda.

## Butir (satu commit per butir)

1. **Skrip `scripts/data-contoh/`** dengan tiga aksi: `cek`, `isi`, `hapus`. Hanya jalan ke ref Staging yang tercatat; ref Prod dan alamat lain ditolak sebelum tersambung. `isi` dan `hapus` satu transaksi: gagal berarti tidak ada yang berubah.
2. **`isi`.** Sekitar 12 orang, "Karyawan contoh 01" dst., dua per tempat (00 Central Kitchen dan Outlet 01–05). Jadwal dan absen **1 November s.d. 12 Desember 2026**. Kasus yang harus ada: telat ringan, telat berat, telat lebih dari 5 kali sebulan, lembur Outlet (per hari) dan CK (per menit), izin atau sakit, banding menunggu, foto belum dicek, SPV atau Wakil SPV, Freelance, dan satu orang tanpa rekening. Dijalankan berulang tidak membuat data dobel; hanya menambah yang belum ada, tidak menimpa data contoh yang sudah diubah Owner saat uji. Outlet yang tidak aktif di Staging dilaporkan dan dilewati, bukan diaktifkan.
3. **`hapus`.** Hanya baris yang dibuat alat ini (dikenali dari penanda atau ID tetap, bukan dari kemiripan nama). Catatan yang dikunci aplikasi (mis. slip terbit, periode ditutup, bukti transfer) tidak dipaksa dan trigger tidak dimatikan; laporkan jenis dan jumlahnya.
4. **`cek`.** Jumlah data contoh per jenis, dan apakah tarif serta pengaturan yang dibutuhkan Periode gaji November dan Desember **terisi atau kosong**. Yang kosong hanya dilaporkan, tidak diisi. Bila periode yang akan diisi sudah ditutup, `isi` berhenti tanpa mengubah apa pun.
5. **Workflow `.github/workflows/data-contoh-staging.yml`.** `workflow_dispatch`, pilihan aksi (bawaan `cek`), hanya dari `main`, grup `concurrency` sama dengan migrasi Staging, pemilihan runner sama dengan `wallet-staging.yml`.
6. **Tes di CI** pada Supabase lokal: `isi` dua kali menghasilkan jumlah yang sama; `hapus` tidak menyentuh baris yang sudah ada sebelumnya; dengan tarif uji, hitungan gaji November tidak kosong; penjaga menolak ref selain Staging.

## Aturan aman

- **Repo dan log Actions terbuka untuk umum.** Keluaran hanya jumlah dan status. Jangan mencetak nama orang, email, nominal tarif, rekening, atau alamat database.
- Data jelas fiktif. Nomor HP dan rekening tidak valid; bila email wajib, pakai `@contoh.invalid`. Tidak membuat akun login dan tidak menautkan ke akun asli.
- Data dan pengaturan yang sudah ada di Staging tidak diubah (termasuk versi jadwal, tarif, dan omzet). Bila data contoh tidak bisa masuk tanpa mengubahnya, **berhenti dan tanya**.
- Tidak ada efek keluar: tanpa panggilan Wallet, WhatsApp, atau pemberitahuan/lonceng ke akun asli. Periksa trigger pada tabel yang ditulis.
- Data harus memenuhi aturan yang sama dengan alur aplikasi; pakai fungsi aplikasi bila bisa.
- Tidak ada berkas di `supabase/migrations/` atau `supabase/seed.sql`, tidak ada perubahan `apps/` atau skema. Bila ternyata perlu, berhenti dan tanya.
- Agent **tidak menjalankan** workflow dan tidak tersambung ke Staging atau Prod. Orchestrator yang menjalankan setelah gabung.

## Selesai bila

- Butir 1–6 ada, CI cabang hijau.
- `docs/modul/hrd/DEV-P83.md` dan `QA-P83.md`: daftar kasus dan cara memastikannya, apa yang tidak bisa dihapus, dan pengaturan apa yang diperiksa `cek`.

## Cara uji Owner

1. Staging, HRD › Gaji › Periode gaji, pilih November 2026: Total TF 1 terisi dan tabel Temuan punya angka.
2. Rekap absen November: ada Karyawan contoh dengan telat dan lembur.
3. HRD › Jadwal, tab 01 · Loceret: ada Karyawan contoh.
4. Finance › Transfer karyawan: satu orang tertahan karena rekening kosong.
