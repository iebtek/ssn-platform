# P12j: stabilkan tes WebKit-360 yang goyah (Acuan Packing hak akses)

> Dibuat PM 2 Des 2026 (owner 2 A). Untuk C#1. Cabang `codex/p12j` dari `origin/main`. Tes saja, tanpa ubah perilaku aplikasi kecuali penyebabnya terbukti bug aplikasi.

## Latar
- `tests/p11c-acuan.spec.ts:170` "P11c · batas akses Owner, Manager, Inventory, dan luar CK" gagal di WebKit-360: `locator.click: Test ended` pada klik tombol "Ubah <nama packing>" (baris ±192), run 46866097355 percobaan 1 (lulus di percobaan 2). Juga gagal di CI P12f 46834840146 (WebKit-360, bersama `p11c-acuan:70`).
- Pola sama pernah: `p8b-produksi` WebKit, `p5-stok`, `satuan-bahan` (timeout saat laptop berat).

## Lingkup
1. Cari penyebab pasti (urutan muat data, tombol baru aktif setelah daftar siap, durasi tes terlalu panjang mendekati batas waktu, dsb.). Ukur durasi tes di WebKit-360.
2. Perbaiki dengan menunggu kondisi yang benar (respons data / tombol aktif) atau memecah tes yang terlalu panjang, bukan menaikkan batas waktu global atau menambah retry.
3. Periksa juga `p11c-acuan:70` dengan pola yang sama.
4. Bukti: jalankan spec itu 5× berturut-turut di WebKit-360 saat laptop beban biasa, semua lulus; catat durasi sebelum/sesudah.

## Kriteria selesai
- `DEV-P12j.md` (penyebab, perbaikan, bukti 5×). Commit, push `codex/p12j`, lapor singkat, berhenti.
