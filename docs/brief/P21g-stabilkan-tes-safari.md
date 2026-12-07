# P21g: Stabilkan tes Safari layar HP yang goyah

> PM 8 Des 2026, ACC Owner (1 A). Cabang `codex/p21g` dari `origin/main`. **Tanpa `apps/`**: hanya `tests/**`, `playwright.config.*`, `.github/workflows/**`, `scripts/**`. Bila penyebabnya ternyata bug di aplikasi, **berhenti dan lapor PM** dulu (perubahan `apps/` butuh uji Owner).

**Tujuan:** CI main dan cabang tidak lagi gagal acak, supaya tidak perlu diulang 2–3 kali dan Owner tidak menunggu.

1. Kumpulkan tes yang gagal/flaky dari CI `47907338960` (tiga percobaan) dan `47899266960`, serta 10 run CI terakhir di `main` (`gh run view --log-failed`). Yang sudah terlihat: `p7k-atur-kategori`, `bug-1-kirim-wa`, `bug-6-cek-harga`, `p13e-po-belum-difaktur`, `p14b-nota-cek-harga`, `p14c-1-pembayaran`, `keseragaman-daftar`, `p8b-produksi`; hampir semua `webkit-360`.
2. Cari penyebab per tes (menunggu keadaan yang salah, `waitForTimeout`, urutan data antar tes, animasi, batas waktu terlalu ketat). Perbaiki dengan menunggu keadaan yang benar; **jangan** melemahkan pemeriksaan, menghapus tes, atau sekadar menaikkan retry.
3. Periksa beban laptop: runner CI berjalan bersama agent. Bila jumlah worker Playwright untuk webkit terlalu tinggi, usulkan angka yang aman di DEV (boleh diubah di konfigurasi).
4. Bukti: tiap tes yang diperbaiki lulus berulang lokal (`--repeat-each=10` untuk webkit-360). PM menjalankan CI cabang 2 kali; target tanpa tes flaky dari daftar di atas.
5. Tulis `docs/modul/platform/DEV-P21g.md` (daftar tes, penyebab, perbaikan) dan `QA-P21g.md`. Commit dan push cabang.
