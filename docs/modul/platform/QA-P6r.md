# QA P6r · Runner laptop dan cadangan

| Pemeriksaan | Hasil |
| --- | --- |
| Peta port | `node --test scripts/lokal/port.test.mjs` lulus. `ci` dan `ci2` ditolak di luar GitHub Actions. Port lima jalur, fixture, dan kedua Postgres uji pulih berbeda. |
| Lima workflow | YAML berhasil dibaca. Evaluasi ekspresi setiap job membuktikan nilai kosong atau `laptop` memilih Mac dan `github` memilih Ubuntu 24.04. Langkah Bash CI menghasilkan pasangan jalur dan project yang sesuai, termasuk `ci` di GitHub dan penolakan nilai `1` sebagai jalur runner. |
| Dua jalur CI | `ci2` mulai dari basis lokal kosong. Selama pengujian, Postgres dan gateway `ci` yang sudah dipakai runner, `ci2`, dan jalur 1 siap bersamaan pada port API 60401, 60501, dan 60101. `ci2` dihentikan tanpa cadangan dan jalur 1 tetap siap. |
| Cadangan dan pemulihan | `test_flow.py` lulus pada Python 3.9.6 di macOS. Klien PostgreSQL 17.12, age, dan AWS CLI terdeteksi. Dua Postgres Docker berjalan bersamaan pada 57432 dan 57433. Pemulihan lewat 57433 mencocokkan 28 tabel, termasuk Auth. Skenario salah kunci, checksum rusak, jumlah baris berbeda, dan penolakan lain sesuai harapan. Fixture, dua Postgres, dan direktori uji dibersihkan. |
| Cek proyek | Typecheck, lint, unit, build lokal, tes pemilihan cakupan CI, dan tes penjaga Auth lulus. |

Jalur `ci` sudah berjalan saat simulasi, sehingga pengujian mencatat kesiapan bersamaan tanpa mengambil alih runner aktif. CI cabang di runner 1, eksekusi dua job GitHub Actions bersamaan, jadwal malam, dan unggahan R2 nyata belum diverifikasi. Dispatch CI dilakukan PM sesuai brief.
