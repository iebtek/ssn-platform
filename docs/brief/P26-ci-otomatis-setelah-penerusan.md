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

## Tambahan 9 Des (permintaan Owner): tahap Main di panel salah merah

P21k, P22, dan P22b tampil `✗Main · CI main failed` padahal CI `main` saat tugas itu digabung sudah hijau (P21k: run 48110209784). Penyebab: `ci_main_gabungan` di `pantau-codex.py` memakai run CI `main` **terbaru** yang memuat commit gabungan, sehingga kegagalan gabungan sesudahnya (89c8577, BUG-10) ditimpakan ke semua tugas lama.

Hasil diminta:
1. Tugas yang commit gabungannya sudah pernah termuat di run CI `main` yang **sukses** = `✓Main`, walau ada run sesudahnya yang gagal atau sedang jalan.
2. Belum pernah sukses: `✗` bila run selesai terbaru yang memuatnya gagal; `◐` bila masih jalan/antre. Run `cancelled`/`skipped` diabaikan (bukan gagal).
3. Kegagalan CI `main` yang terbaru tetap tampil di kotak CI (jangan disembunyikan).
4. Semua pemakai fungsi itu ikut benar (panel, papan tugas, status otomatis, `cek-pm.sh`). Tes untuk keempat keadaan di atas.

## Revisi 2 (9 Des, temuan PM): run CI tanpa uji browser dihitung lulus

Gabungan dokumen/alat membuat run CI `main` "success" dengan langkah uji browser dilewati (run 48144450441, 48128727610). Panel memakainya sebagai bukti lulus, sehingga kegagalan nyata (48129783144, `89c8577`) tertutup.

Hasil diminta:
1. Run sukses yang uji browsernya dilewati **bukan bukti** untuk tugas yang gabungan sebelumnya diuji penuh dan gagal. Bukti lulus untuk tugas berisi `apps/`, `tests/`, `supabase/`, atau `packages/` harus run yang benar-benar menjalankan uji.
2. Tugas yang hanya dokumen/alat tetap boleh hijau dari run ringan miliknya sendiri.
3. Kotak CI dan `cek-pm.sh` tidak menampilkan `main` hijau bila run uji penuh terakhir gagal dan sesudahnya hanya run ringan.
4. Tes dengan data tiruan untuk ketiganya; verifikasi dengan data nyata (BUG-10 merah, P21k tetap hijau dari run 48110209784).
