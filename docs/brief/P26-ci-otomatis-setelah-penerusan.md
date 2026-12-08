# P26: CI jalan otomatis setelah agent hasil penerusan push, dan panel tidak salah baca "bertanya"

> PM 9 Des 2026, ACC Owner (1 A). Alat PM (tanpa `apps/`, tanpa Staging). Cabang `codex/p26` dari `origin/main`. Berkas alat di `~/Documents/claude-project/alat-pm/`; salin hasil ke `docs/brief/referensi-papan-tugas/` seperti P21h/P25.

**Tujuan:** CI merah sudah diteruskan ke agent otomatis, tetapi setelah agent push tidak ada yang menjalankan CI dan PM tidak diberi tahu, sehingga cabang diam sampai Owner menegur (BUG-11, 9 Des).

## Lingkup
Pakai ulang fungsi di `pantau_agent.py` (`penerusan`, `tunggu_ci`, `status_agent`, `laporan_baru`).

1. `tunggu-ci.sh`: setelah meneruskan CI merah ke agent, tunggu agent itu selesai. Bila ada commit baru di origin cabang, jalankan CI cabang (`gh workflow run CI --ref <cabang>`) dan lanjut memantau run baru itu dalam proses yang sama, sehingga notifikasi ke PM baru keluar di hasil akhir. Batas penerusan tetap 2 kali per cabang.
2. Bila agent selesai tanpa commit baru, bertanya, atau gagal: keluar dengan pesan jelas (TANYA / GALAT) supaya PM mendapat notifikasi.
3. Jangan memicu CI ganda: bila sudah ada run untuk commit itu, pantau run tersebut.
4. Panel dan `cek-pm.sh`: agent `Siaga` tidak boleh tampil "Asking/bertanya" karena membaca laporan tugas lama (contoh: C#2 setelah P25 dilepas). Status "bertanya" hanya untuk tugas yang sedang dipegang.
5. Tes ramping dengan data tiruan (tanpa GitHub atau Codex sungguhan), termasuk: merah → diteruskan → push → CI dipicu sekali; tanpa commit → TANYA; agent Siaga dengan laporan lama → SIAGA. Jangan ubah `agents.json`, `papan.json`, `tugas-ok.json` saat menguji. Ganti skrip aktif sekali setelah tes lulus (cadangan `.bak-p26`); pemantau yang sedang berjalan tidak boleh terganggu.
6. `docs/modul/platform/DEV-P26.md` dan `QA-P26.md`.

## Kriteria selesai
Tes lulus, skrip aktif di `alat-pm/`, commit dan push cabang. PM menjalankan CI dan menggabung.
