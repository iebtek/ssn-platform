# P7r · Uji runner laptop

| Pemeriksaan | Bukti |
| --- | --- |
| Sintaks workflow | `rhysd/actionlint` 1.7.12 lulus untuk `ci.yml` dan `staging.yml`. Di keempat job yang diubah, `CI_RUNNER=github` memilih `ubuntu-latest`. Nilai `laptop` dan nilai kosong memilih label `self-hosted, macOS, ARM64, ssn`. Pemicu tetap push `main` dan khusus CI juga manual. |
| Bash bawaan macOS | Langkah Playwright dijalankan lewat `/bin/bash` 3.2.57. Daftar kosong diteruskan sebagai cakupan penuh, nama dengan spasi tetap menjadi satu argumen, dan kode gagal dari Playwright diteruskan ke workflow. |
| Pemeriksaan dasar | Tes pemilih cakupan dan pengaman Auth dengan data contoh, instalasi dari lockfile, typecheck, lint, tes unit, dan build lulus. |
| Database CI | Migrasi dari database kosong, 376 pemeriksaan SQL, perbandingan fixture CK, dan uji dua Faktur bersamaan lulus. Port API dan database CI adalah 60401 dan 60402. |
| Port di tes browser | Simulasi awal menemukan tiga tes dengan daftar port lokal lama. Tes P4, P5, dan P7f sekarang juga menerima port CI dengan pemeriksaan loopback yang sama. Pembersihan setelah percobaan pertama menyisakan nol kontainer CI dan status jalur agen tetap sama. |
| Playwright tiga proyek | Uji ulang seluruh cakupan di Chromium 360, Chromium 1280, dan WebKit 360 mencatat 208 lulus, 5 dilewati, dan 0 gagal. Skenario tambahan “alamat kosong” lulus 3/3. |
| Isolasi Supabase | `supabase status` membuktikan jalur 1 tetap hidup dengan ID kontainer database yang sama sebelum dan sesudah percobaan awal. Jalur 2 dan 3 tetap mati. Pada percobaan penuh, jalur 1 hidup pada awal dan akhir dengan ID berbeda. Perintah simulasi hanya memulai dan menghentikan proyek `ssn-ck-jalur-ci`. Kedua percobaan menyisakan nol kontainer CI. |
| Pemisahan produksi | `cadangan.yml`, `prod.yml`, dan `uji-pulih.yml` tetap sama. Pemanggilan manual CI di runner laptop melewati job cadangan, yang memakai runner GitHub. |

## Audit aksesibilitas WebKit

Pada simulasi awal, dua skenario P8b di WebKit 360 macOS gagal saat membuka **Atur Kemasan** dalam tema terang dan gelap. Axe melaporkan `aria-command-name` pada dua tombol internal yang menjaga fokus VoiceOver. Keduanya gagal lagi saat P8b diuji sendiri.

Audit P8b kini menunggu animasi selesai dan mengecualikan hanya `[data-base-ui-focus-guard][role='button']`, mengikuti `bf7cc2a`. Pemeriksaan axe pada elemen lainnya tetap berjalan. Pengecualian diterapkan di tes P8b saja.

Simulasi ulang penuh di laptop memakan **6 menit 33 detik**, dengan cache browser, dependensi, dan sebagian build sudah tersedia. Acuan brief untuk CI GitHub sekitar **16 menit**. Angka simulasi belum mengukur checkout, penyiapan Actions, atau antrean runner. Supabase jalur CI dihentikan dan tidak ada kontainer CI tersisa.

Workflow CI yang benar-benar dijalankan oleh layanan runner, durasi dari GitHub Actions, dan migrasi Staging belum diverifikasi. PM menjalankan CI cabang setelah runner **Idle**. Migrasi Staging diuji setelah penggabungan ke `main`. Run dengan `CI_RUNNER=github` tidak dijalankan untuk menghemat jatah menit.
