# QA P9e — Stabilitas Supplier dan cakupan domain

| Kriteria | Bukti |
| --- | --- |
| Supplier WebKit 360 | **20/20 berturut-turut** dalam 3 menit 24 detik, satu worker, tanpa retry. |
| Pembanding respons lambat | Dengan respons daftar ditahan 6,5 detik, tes lama gagal pada cek baris baru dan revisi lulus. |
| Regresi Chromium 360 | `pnpm test:e2e:cepat tests/p3-data-induk.spec.ts` lulus **5/5**. |
| Gerbang cakupan seluruh sumber domain | `pnpm --filter @ssn/domain test` lolos dengan **99,29% baris**, 94,06% cabang, dan 99,65% fungsi. Laporan mencakup modul akar, `src/produksi/`, dan `src/impor/`. Ambang tetap 90%. |
| Aturan bisnis dan tampilan | Perubahan terbatas pada cara tes menunggu Supplier dan eksekusi tes cakupan. |

Uji browser memakai Playwright di laptop dan Supabase lokal jalur 2. Safari di perangkat fisik dan CI setelah push belum diuji.

Typecheck, lint, unit test, dan build jalur 2 lolos. Perintah pengulangan adalah `SSN_JALUR=2 pnpm jalur test --project=webkit-360 --repeat-each=20 tests/p3-data-induk.spec.ts --grep 'daftar, buat, ubah dan hapus'`.
