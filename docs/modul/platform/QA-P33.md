# QA P33 — Agent mengikuti brief yang dipegang

| Cek | Hasil |
| --- | --- |
| P32 dengan cabang P30, P30 dengan cabang P30 | Lulus. Kepemilikan mengikuti brief. |
| BUG-n dan brief bertahap, brief kosong atau tidak dikenal | Lulus. Nama berkas menghasilkan kode yang tepat. Cabang dipakai sebagai cadangan. |
| Dua kartu berbagi cabang | Lulus. Panel ringkas menulis `C#3 working P32`. Pada panel 188 kolom, P32 ada di ONGOING TASK dengan C#3 serta tanda Push dan CI dari `codex/p30`. P30 tidak menampilkan C#3 di panel maupun papan. |
| Ringkasan PM | Lulus. Bukti main untuk C#3 mengikuti gabungan P32 meskipun hasil main P30 berbeda. |
| Data aktif | Data C#3 menghasilkan P32 pada `codex/p30` dan `ps` menemukan proses yang sesuai. Render dengan penugasan asli dan sesi tiruan menghasilkan `C#3 working P32`. Isi log sesi dan tab panel yang sedang terbuka belum diuji langsung. |

Kompilasi Python, pemeriksaan sintaks `cek-pm.sh`, dan 69 tes Python lulus. Pengujian memakai data lokal tanpa layanan aplikasi atau CI.
