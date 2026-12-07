# QA P19 — Pemilihan runner CI

| Skenario | Hasil lokal |
| --- | --- |
| Laptop online kosong dan tidak ada antrean | Laptop. Ringkasan menyebut kapasitas kosong dan ketiadaan antrean. |
| Kedua laptop sibuk atau ada antrean laptop | GitHub. Tes mencakup antrean Migrasi ketika satu runner kosong dan memastikan ringkasan mencatat alasannya. |
| Pemakaian 403 menit dengan job pemilih GitHub di run lain, serta 1.499,5 menit | GitHub. Kedua kasus gagal pada skrip sebelum P19. |
| Pemakaian 1.500 atau 1.501 menit | Laptop. Status runner tidak perlu diminta. |
| Billing, status runner, atau antrean gagal dibaca | Laptop. Ringkasan memberi kategori galat tanpa isi respons API. Data pemakaian rusak juga memilih laptop. |
| `CI_RUNNER=github` | GitHub tanpa membaca API. Uji skrip sebagai perintah juga memeriksa berkas output untuk override dan kondisi token pemilih belum dipasang. |

Kompilasi Python dan 14 tes `python3 -m unittest discover -s scripts/ci -v` lulus. Data billing, runner, dan antrean berasal dari respons tiruan. Penempatan job di GitHub dan billing akun nyata belum diperiksa. Playwright dan Supabase tidak dijalankan karena P19 mengubah pemilih CI.

Tujuh tes Node untuk utilitas Playwright CI juga lulus. Berikut keluaran pemilih dari respons tiruan saat kedua laptop sibuk.

```text
Runner: github
Menit Actions bulan ini (UTC): 403 / 1500.
Laptop tersedia: 0. Run CI/Migrasi antre: 0, jalan: 0.
Pilih GitHub karena tidak ada runner laptop yang kosong dan pemakaian masih di bawah batas.
```

Typecheck, lint, tes unit repo, dan build statis Webpack juga lulus.
