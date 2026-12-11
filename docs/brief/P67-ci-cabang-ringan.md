# P67 · CI cabang lebih ringan + runner GitHub (cabang `codex/p67`)

> orchestrator#1, 11 Des 2026. Owner 2 A (tugas teknis) dan "prioritaskan karena urgent" (11 Des malam). Tugas teknis: tidak mengubah tampilan, aturan bisnis, atau data. Tidak menyentuh `apps/` kecuali tes.

**Tujuan:** CI cabang sekarang 60–120 menit dan sering merah karena tes yang tidak terkait cabang (mis. `p5-stok` gagal di P46 dan P59) atau kehabisan waktu, sehingga agent dan Owner menunggu berjam-jam. CI cabang cukup menguji yang terkait perubahan; uji penuh tetap di `main`.

## Fakta awal (dicek PM)
- `scripts/ci/checks.py` sudah memilih spec per cabang lewat `pilih_spec`, tetapi **kembali ke uji penuh** begitu ada satu jalur yang tidak dipetakan di `AREA` (komentar "Perubahan bersama dan jalur lain yang belum dipetakan diuji penuh"). Contoh: CI P46 `48798934263` menjalankan `p5-stok`, `p37`, `p36`, `p15b`, padahal P46 hanya Absen.
- Durasi CI cabang terakhir: P46 67 m (merah), P59 87 m, P66 63 m, P52 42–85 m. `main` 106 m.
- Satu CI memakai 2 runner laptop sekaligus (`check` + `WebKit (laptop)`), jadi hanya 1 CI yang jalan pada satu waktu.
- Tes yang sering gagal saat runner sibuk: `p5-stok.spec.ts:34`, `p15a`, `p15b-hrd-komunikasi.spec.ts:112/193`, `p36-maintenance.spec.ts:43`, `p37-pengajuan.spec.ts:48/168`.

## Butir (satu commit per butir)
1. **Ukur dulu:** untuk cabang P46, P52, P59 (ambil dari riwayat git `origin/main`), catat jalur mana yang memicu uji penuh dan spec apa yang terpilih. Tulis tabelnya di DEV.
2. **Pemetaan lebih rapat di `checks.py`:** petakan folder `apps/web/app/<modul>/…`, `supabase/migrations/…`, dan `supabase/tests/…` ke spec yang relevan (pakai pola nama `tests/pN*`/nama modul yang sudah ada). Jalur bersama yang benar-benar bersama (`packages/ui`, komponen `_bersama`, `package.json`, lockfile, workflow) tetap uji penuh. Migrasi baru menjalankan tes SQL penuh (pgTAP murah) + spec modul terkait, bukan seluruh browser. Tambah kasus di `scripts/ci/test_checks.py` untuk P46/P52/P59 di atas.
3. **`main` tetap penuh** (perilaku sekarang dipertahankan dan dites).
4. **Tes goyah:** perbaiki penyebab goyahnya tes di daftar fakta awal (tunggu kondisi yang benar, bukan menaikkan batas waktu atau `retry`). Bila penyebab tidak bisa dipastikan, catat buktinya di DEV, jangan dilewati diam-diam.
5. **Saklar runner GitHub (disiapkan, belum dinyalakan):** keputusan Owner: setelah repo public, CI pindah ke runner GitHub standar, **1 runner laptop tetap sebagai cadangan**. Pastikan `vars.CI_RUNNER == 'github'` menjalankan seluruh CI (cabang + `main` + `staging.yml`) di `ubuntu-24.04` dengan shard yang sesuai (runner public 4 vCPU/16 GB; batas paket gratis 20 job paralel), dan ada cara memakai laptop sebagai cadangan bila runner GitHub gagal. Jangan mengubah variabel repo; PM yang menyalakan setelah repo public. Tulis langkah menyalakannya di DEV.
6. Perbarui `docs/modul/platform/` (DEV-P67, QA-P67) dengan durasi sebelum/sesudah dari CI cabang ini.

## Tidak termasuk
Mengubah visibilitas repo, variabel/rahasia GitHub, runner terdaftar, atau tes yang menguji perilaku bisnis (isi asersi tidak dilemahkan).

## Selesai bila
`test_checks.py` lulus, CI cabang `codex/p67` hijau, dan untuk perubahan satu modul (contoh P46) CI cabang hanya menjalankan spec modul itu + spec bersama. Laporan akhir maks 15 baris.
