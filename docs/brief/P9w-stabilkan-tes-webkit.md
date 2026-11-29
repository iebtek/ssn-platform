# P9w: Stabilkan tes WebKit-360 yang kehabisan waktu

> Dibuat PM 30 Nov 2026 atas persetujuan owner. Untuk **C#3**, cabang `codex/p9w` dari `origin/main` (`.worktrees/p5`, jalur 3).

## Latar
CI main beberapa kali merah karena satu tes di proyek `webkit-360` kehabisan waktu, padahal aplikasinya tidak rusak dan tes yang sama lulus saat diulang. P9s hanya mengulang tes yang gagal karena browser crash. Kehabisan waktu sengaja tidak diulang supaya bug asli tidak tertutup. Kejadian yang tercatat:

| Kejadian | Tes | Gejala |
|---|---|---|
| CI main `ad3623c`, run 46323526470 percobaan 1 | `tests/satuan-bahan.spec.ts:32` "P3 · tambah dan ubah satuan bahan" | `locator.click: Test timeout of 120000ms exceeded` |
| CI main P9r (`ea73e4d`), beban laptop ±35 | `p5-stok` "Detail Stok" / `alur-stok` | timeout |
| CI main 28–29 Nov (2×) | `p5-stok` "Detail Stok", `alur-stok` (sebelum P8h3) | timeout |
| CI main P9a (`9cc8a2d`) | `p3-data-induk` Supplier | goyah, lulus saat diulang |

Pola perbaikan P8h3 untuk Daftar Stok ada di `docs/modul/produksi-ck/DEV-P8h3.md`: tunggu pemuatan selesai, tunggu respons yang tepat, dan pastikan nilai terpasang sebelum klik berikutnya.

## Lingkup
1. **Cari penyebab tiap kejadian.**
   - Baca log CI dengan `gh run view <id> --attempt 1 --log` serta trace/screenshot bila tersedia.
   - Tentukan elemen yang ditunggu dan alasan WebKit 360 tidak kunjung siap: tertutup elemen lain, animasi, dialog belum tertutup, menunggu jaringan, gulir, atau sebab lain.
2. **Perbaiki tes dengan menunggu kondisi yang benar**, mengikuti pola P8h3:
   - Gunakan `expect(...).toBeVisible/toBeEnabled`, tunggu respons, tunggu dialog tertutup, atau `scrollIntoViewIfNeeded` bila perlu.
   - Dilarang: `waitForTimeout`/jeda tetap, menaikkan batas waktu global, `force: true` yang menutupi masalah, atau menambah retries.
3. **Bug aplikasi asli.** Bila penyebabnya ternyata bug aplikasi, misalnya tombol tertutup elemen lain di layar 360 atau dialog tidak tertutup:
   - Jangan diperbaiki di cabang ini.
   - Tulis di DEV bagian "Sisa untuk PM", lengkap dengan berkas:baris dan bukti.
4. **Sapu tes serupa.** Cari tes lain yang memakai urutan rawan yang sama, misalnya klik tombol tepat setelah dialog atau tabel dimuat tanpa menunggu, lalu rapikan dengan pola yang sama. Batasi pada tes P3, P4, dan P5 serta spec alur.
5. **Bukti stabil.**
   - Jalankan tes yang diperbaiki dengan `--project webkit-360 --repeat-each 20 --workers 3`, sambil laptop sedang terbebani (jalankan bersamaan dengan tes lain atau build).
   - Catat jumlah lulus/gagal dan beban laptop (`sysctl -n vm.loadavg`) di QA.

## Di luar lingkup
- Kode aplikasi di `apps/web/app/**` dan `packages/**`.
- Pengaturan retry CI (`scripts/ci/**`) dan batas waktu global di `playwright.config.ts`.
- Tes `log-produksi` dan P9v, yang sedang dikerjakan C#1.

## Wilayah berkas
- `tests/**`, kecuali spec Log Produksi dan P9v.
- `docs/modul/produksi-ck/DEV-P9w.md` dan `QA-P9w.md`.

## Kriteria selesai
- Tiap kejadian di tabel punya penyebab tertulis dan perbaikan, atau dicatat di "Sisa untuk PM" bila itu bug aplikasi.
- `--repeat-each 20` di webkit-360 lulus 100% untuk tes yang diperbaiki, saat laptop terbebani.
- Lint, typecheck, dan spec yang tersentuh lulus di tiga proyek.
- Commit, push, lapor singkat, berhenti.
