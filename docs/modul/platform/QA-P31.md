# QA P31 — Peringatan papan dan status agent

| Cek | Bukti |
| --- | --- |
| To Do + tugas mulai atau sudah digabung | Regresi papan dengan Git fiktif dan tes unit tanpa peringatan. |
| To Do + Prod | Tes papan menampilkan satu peringatan pada kartu dan tetap menampilkan giliran Owner. |
| Peringatan lama | Tes tetap mencakup Blocked dan Done alat. |
| Sesi tanpa proses atau dengan proses hidup | Tes dengan cuplikan proses menguji Stopped tanpa Reading code atau Stalled, Working dengan ID yang cocok, dan hasil yang sama di papan serta ringkasan PM. |
| Siaga | Tes membuktikan sesi lama Siaga tidak dibaca. |
| Papan aktif | Dari 14 kartu yang dilaporkan, 13 masih di To Do. Aturan baru tidak mengeluarkan peringatan pada ke-14 kartu. |
| C#3 | `ps` tidak menemukan proses resume untuk sesi tercatat saat diperiksa. Tampilan Stopped diuji dengan log fiktif. Render sesi asli belum diverifikasi karena aturan repo melarang membuka log sesi Codex. |

66 tes Python, kompilasi Python, dan sintaks `cek-pm.sh` lulus. Pengujian ini memakai skrip alat PM tanpa menjalankan layanan aplikasi atau CI.
