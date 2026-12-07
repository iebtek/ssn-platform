# QA P14c-3 — CA database Wallet Staging

[Run pasang 47816427408](https://github.com/iebtek/ssn-platform/actions/runs/47816427408) berhenti pada tahap TLS database. Kode lama memakai CA sistem saat workflow tidak mengirim CA. Supabase mendokumentasikan CA database dari dashboard untuk `verify-full`. Konfigurasi yang kurang ini sesuai dengan gejala di log. Koneksi Staging dengan CA baru belum diuji. [Panduan SSL Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement#a-note-about-postgres-ssl-modes)

- Sembilan tes Python Finance lulus. Aksi database menolak CA kosong sebelum menghubungi layanan, `verify-full` memakai jalur CA dari workflow, dan **matikan** tetap tersedia tanpa CA.
- Lima simulasi blok Bash workflow lulus dengan isi tiruan. Berkas mempertahankan isi multibaris, berizin `0600`, dan dihapus saat proses sukses atau gagal. Tidak ada isi yang tercetak.
- Supabase Staging dan Wallet asli tidak dihubungi dalam pengujian.
