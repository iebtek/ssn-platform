# P19: Runner GitHub dipakai saat laptop penuh, tanpa cadangan menit

> Dibuat PM 7 Des 2026, keputusan Owner (chat). Alat CI, bukan aplikasi. Cabang `codex/p19` dari `origin/main`. Tanpa `apps/`.

Masalah: `scripts/ci/pilih_runner.py` menyisihkan cadangan ±1.000 menit (855 pemilih + 147 per run hosted, dan job pemilih run lain ikut dihitung sebagai run hosted). Akibatnya dengan 403/1.500 menit terpakai pun CI selalu dipaksa antre di laptop.

## Aturan baru (Owner)
- Laptop kosong dan tidak ada antrean → laptop (tetap).
- Kedua laptop penuh **atau** ada antrean → **runner GitHub**, selama menit bulan ini **< 1.500**. Tanpa cadangan per run dan tanpa cadangan pemilih; hapus penghitungan `hosted`.
- Menit ≥ 1.500, atau billing/API tidak tersedia → laptop (tetap). Bila habis, Owner memilih: fokus laptop atau berlangganan fitur runner GitHub. Tidak ada perubahan kode untuk itu.
- Tampilkan di ringkasan pemilih: menit terpakai, alasan pilihan.

## Selesai bila
- Tes `scripts/ci/` diperbarui: laptop kosong → laptop; penuh/antre → github; ≥ 1.500 → laptop; API gagal → laptop; `CI_RUNNER=github` tetap memaksa.
- Perbarui komentar konstanta; hapus yang tak terpakai. Jangan mengubah batas waktu job atau alur lain di `ci.yml`.
- Tulis `docs/modul/platform/DEV-P19.md` dan `QA-P19.md`. Commit dan push cabang.
