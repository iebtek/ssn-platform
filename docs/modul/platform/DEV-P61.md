# DEV P61 — Antrean menunggu aba-aba Owner

Panel AGENT QUEUE mendahulukan butir siap jalan. Di masing-masing kelompok, butir
urgent tetap mendahului butir biasa, lalu diurutkan menurut `antre_sejak`.
Hanya nilai boolean `tunggu_aba: true` yang menandai butir tertahan. Barisnya
memakai label redup “tunggu aba-aba Owner” tanpa tanda `!`. Judul menghitung
`waiting` dan `paused` dari seluruh antrean. Empat baris teratas dan
penanda `+N more` tetap mengikuti pola panel.

Dari audit alat PM, hanya `pantau-codex.py` yang membentuk dan mengurutkan
antrean dari `antre_sejak`. `cek-pm.sh`, `ringkas_pm.py`, `pantau_agent.py`,
`papan-tugas.py`, `tunggu-agent.sh`, dan `ambil-agent.sh` tidak memilih butir
berikutnya dari antrean itu. P61 cukup mengubah tampilan kotak AGENT QUEUE.

Skrip dan tes P61 dipasang di `alat-pm/` dan disalin di
`docs/brief/referensi-papan-tugas/`.
