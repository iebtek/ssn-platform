# QA P63 — Sesi Codex per brief

54 tes alat PM lulus. Tes P63 menjalankan skrip dari worktree Git sementara
dengan executable `codex` tiruan.

| Kriteria | Bukti lokal |
| --- | --- |
| Cabang baru membuat sesi baru | Dua cabang menghasilkan dua nomor sesi. Tes memeriksa worktree, argumen model dan effort, serta nomor yang dicetak oleh `ambil-agent.sh`. |
| Revisi memakai sesi lama | Setelah `lepas` dan pindah cabang, mengambil kembali cabang pertama memilih sesinya tanpa pemanggilan Codex tambahan. |
| Sesi lama tetap terlacak | `lepas` menyimpan sesi milik agent aktif lama meski peta belum ada. |
| Kegagalan atomik | Kode keluar gagal, nomor sesi tidak valid, dan timeout 120 detik mempertahankan isi berkas agent persis seperti sebelum perintah. |
| Pengambilan bersamaan | Hanya satu dari dua proses memperoleh giliran dan membuat sesi. |
| Penerus CI | Tes tetap memeriksa model, effort, dan nomor dari kolom `sesi`. |

Typecheck, lint, unit, dan build lulus. Build lulus setelah lock dari percobaan
pertama yang tersendat dilepas.

Probe dengan model nyata tertahan oleh pemeriksa izin otomatis. Format
keluaran dikonfirmasi dari bantuan CLI dan sumber resmi versi terpasang.
Pemasangan alat PM dan verifikasi saat brief berikutnya tetap dilakukan PM
setelah cabang digabung.
