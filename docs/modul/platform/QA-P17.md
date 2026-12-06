# QA P17 — C#2, jalur 2

| Kriteria brief | Hasil | Bukti |
|---|---|---|
| 1. Batas waktu | Lulus cek workflow | `actionlint` lulus untuk CI dan Migrasi Staging. Batas `check` 35 menit, `pilih-runner` 3 menit, tiga job Staging 2/7/4 menit. Job bukti cadangan mewarisi batas 35 menit dari workflow yang dipanggil. |
| 2. Langkah 0 | Lulus di GitHub | [Run 47675517901](https://github.com/iebtek/ssn-platform/actions/runs/47675517901). Satu job Ubuntu lulus dalam 6 detik. |
| 3. Sakelar kosong | Lulus cek workflow, CI penuh cabang belum diuji | Saat kedua variabel kosong, pemilih dilewati dan label `check` tetap `self-hosted, macOS, ARM64, ssn`. `ci`/`ci2` tetap ikut jalur runner. Variabel `CI_RUNNER`, `CI_LIMPAH`, dan `CADANGAN_RUNNER` tidak muncul saat dicek. |
| 4. Pemilih dan dua run | Unit lulus, verifikasi GitHub menunggu CI cabang | `python3 -m unittest discover -s scripts/ci` lulus 12/12 termasuk 9 skenario pemilih. Semua laptop sibuk, laptop kosong, runner offline, antrean nyata, pemakaian 1.500 atau lebih, respons rusak, kegagalan API, dan prioritas override tercakup. `node --test scripts/ci/playwright-ci.test.mjs` 7/7. Eksekusi skrip tanpa secret menulis `runner=laptop`, sedangkan override menulis `runner=github`. |
| 5. Laporan dan panduan | Selesai | [DEV-P17.md](DEV-P17.md) memuat log tiap percobaan, izin minimum beserta referensi, langkah Owner, perkiraan menit Ubuntu, dan batas bukti. |
| 6. Pemeriksaan lokal dan push | Lulus lokal | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` lulus. `git diff --check` bersih. Cek diulang tanpa cache. Build Turbopack sempat macet dalam sandbox, lalu lulus dalam 8,45 detik saat diulang dengan izin lokal. Supabase jalur 2 dihentikan dengan penyimpanan data. |

## Verifikasi PM di GitHub

Jalankan kedua perintah bergantian setelah run pertama selesai. CI membatalkan run yang lebih lama jika keduanya berjalan bersamaan di cabang yang sama.

1. `gh workflow run ci.yml --ref codex/p17`. Pastikan `pilih-runner` dilewati, `check` berjalan di runner laptop, dan bukti cadangan hijau.
2. `gh workflow run ci.yml --ref codex/p17 -f uji_ubuntu_p17=true`. Pastikan `pilih-runner` mencatat **Runner: github** dan `check` berjalan di Ubuntu. Cek start Supabase/Docker jalur `ci`, tes database, Playwright Chromium 360/1280 dan WebKit 360, serta bukti cadangan.

Run manual Ubuntu menguji jalur eksekusi penuh dengan override. Pembacaan API billing dan runner dengan token asli belum diuji. Setelah Owner memasang secret dan menjalankan limpahan, cek ringkasan `pilih-runner` untuk memastikan kedua API memberi data. CI penuh kedua jalur belum dinyatakan hijau karena sesi berhenti setelah push. Tes layar cepat dan tangkapan 360/1280 tidak dijalankan karena tidak ada perubahan layar atau spec.
