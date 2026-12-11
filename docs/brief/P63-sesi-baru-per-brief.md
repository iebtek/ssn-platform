# P63 · Sesi Codex baru per brief (cabang `codex/p63`) — C#3

**Tujuan:** satu sesi agent dipakai terus lintas banyak brief, sehingga riwayat lama ikut dikirim ulang di tiap panggilan dan memakan token. Owner 11 Des (2 A): brief baru memakai sesi baru; revisi pada cabang yang sama tetap melanjutkan sesi cabang itu.

Baca: `docs/brief/referensi-papan-tugas/pantau_agent.py` (fungsi `ambil`, `lepas`, pelanjut CI), `tes_pantau_agent.py`. Salinan itu yang diubah; PM yang memasang ke folder alat PM setelah digabung.

## Butir (satu commit)
1. `ambil` membuat sesi Codex baru bila cabang yang diminta belum punya sesi: jalankan `codex exec` non-interaktif di worktree agent dengan `ARGUMEN_MODEL_AGEN` dan prompt sangat pendek (jangan bekerja, cukup jawab siap), ambil nomor sesi dari keluarannya (cek format `--json` versi CLI yang terpasang, jangan menebak), simpan ke `sesi` di `agents.json`.
2. Simpan peta `cabang → sesi` per agent (mis. `sesi_cabang`) yang bertahan setelah `lepas`. Cabang yang sudah ada di peta memakai sesi lamanya. Untuk data yang ada sekarang: bila agent masih memegang cabang, sesi saat ini dicatat untuk cabang itu.
3. `ambil` mencetak nomor sesi yang harus dipakai, supaya PM memakai nomor itu di `codex exec resume`.
4. Bila pembuatan sesi gagal atau melewati batas waktu (120 detik): `ambil` gagal dengan pesan jelas, agent tetap Siaga, `agents.json` tidak berubah.
5. Panel dan pelanjut CI tetap membaca `sesi` seperti sekarang; jangan mengubah bentuk field yang sudah dipakai.

## Wilayah berkas
`docs/brief/referensi-papan-tugas/` dan `docs/modul/platform/` (DEV-P63, QA-P63).

## Selesai bila
- Tes dengan `codex` tiruan (tanpa memanggil model): cabang baru → sesi baru; cabang sama → sesi lama; gagal/timeout → tidak berubah; `lepas` tidak menghapus peta.
- Tes alat pantau yang ada tetap lulus.
- Satu uji nyata hanya untuk memastikan cara membaca nomor sesi; catat di DEV.

## Cara uji Owner
Tidak ada di aplikasi. PM memeriksa saat brief berikutnya dijalankan: nomor sesi di `agents.json` berganti.
