# DEV P63 — Sesi Codex per brief

`ambil-agent.sh` mencetak `Sesi: <nomor>` setelah berhasil mengambil giliran.
PM memakai nomor itu saat menjalankan `codex exec resume`. Cabang baru membuat
sesi dengan model dan effort dari `ARGUMEN_MODEL_AGEN`. Proses berjalan di
worktree agent dengan akses baca saja, stdin tertutup, dan prompt yang hanya
meminta jawaban “siap”.

`agents.json` menyimpan peta `sesi_cabang` per agent. `ambil` memilih sesi dari
peta atau membuat sesi baru. `lepas` mempertahankan peta dan mencatat sesi
lama milik cabang yang masih dipegang, termasuk saat agent pertama kali
dilepas setelah pembaruan. Untuk entri lama yang sudah Siaga dan tidak punya
catatan cabang, sesi lama tidak dapat dipetakan. Giliran berikutnya membuat
sesi baru. Panel dan penerus CI tetap memakai kolom `sesi`.

Kunci giliran melindungi pemilihan sesi dan penulisan data. Data baru ditulis
setelah pembuatan sesi berhasil. Batas 120 detik, status keluar gagal, atau
keluaran tanpa sesi yang selesai membuat `ambil` berhenti tanpa mengubah
`agents.json`. Pesan kegagalan tidak menyalin keluaran mentah CLI.

`codex --version` di laptop menunjukkan `codex-cli 0.173.0`. Bantuan CLI
mengonfirmasi `--json` menghasilkan satu objek per baris. Kode sumber versi
tersebut mengonfirmasi ID untuk melanjutkan sesi berasal dari `thread_id`
pada event `thread.started`, dan `turn.completed` menandai jawaban selesai.
Pemeriksa izin otomatis menolak probe model nyata karena berpotensi memakai
layanan eksternal. Pengujian perilaku menggunakan executable tiruan dengan
format dari sumber resmi.
[Sumber event Codex CLI 0.173.0](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/exec/src/exec_events.rs)

PM memasang salinan referensi ke `alat-pm/` setelah digabung.
