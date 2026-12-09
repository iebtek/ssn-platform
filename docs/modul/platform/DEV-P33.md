# DEV P33 — Agent mengikuti brief yang dipegang

- Panel, papan, dan ringkasan `cek-pm.sh` memakai `kode_tugas_agent` dari `pantau_agent.py`. Kode bisa ditulis langsung atau diambil dari nama berkas brief, termasuk `BUG-n`. Bila kode kosong atau tidak dikenal dari brief dan papan, nama cabang menjadi cadangan.
- Identitas tugas dan bukti Git diproses terpisah. C#3 memegang P32 pada `codex/p30`, sehingga panel dan WIP menampilkan C#3 hanya di P32. Push, commit, dan CI cabang P32 tetap dibaca dari `codex/p30`. Bukti gabung ke main di ringkasan PM dicari berdasarkan P32.
- ONGOING TASK menyertakan tugas yang sudah dipegang meskipun belum ada commit baru. Papan mengabaikan label agent lama di To Do bila agent itu sudah memegang brief lain. Cache status papan menyimpan kode brief agar status dari tugas lama pada cabang yang sama tidak terbawa.
- Skrip referensi ada di `docs/brief/referensi-papan-tugas/`. Buka ulang tab panel atau papan yang sudah berjalan untuk memuat skrip aktif terbaru.
