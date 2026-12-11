# P64 · Pemantau gabungan: agent → CI → satu notifikasi (cabang `codex/p64`) — C#2

**Tujuan:** setiap kali pemantau selesai, chat orchestrator bangun dan membaca ulang seluruh percakapan, dan itu pemakan token Claude terbesar. Sekarang satu tugas lancar membangunkan PM dua kali: saat agent selesai (lalu PM memicu CI dan memasang pemantau CI), dan saat CI selesai. Owner 11 Des (1 A): cukup satu kali bangun per tugas, kecuali agent bertanya atau macet.

Baca: `docs/brief/referensi-papan-tugas/pantau_agent.py` (fungsi `tunggu_agent`, `status_agent`, `laporan_baru`, `ci_setelah_push`, `tunggu_perbaikan`, `tunggu_ci`, `penerusan`, `main`), `tunggu-agent.sh`, `tunggu-ci.sh`, `tes_pantau_agent.py`. Salinan di repo itu yang diubah; PM yang memasang ke folder alat PM setelah digabung.

## Butir (satu commit per butir)
1. **Perintah baru `tunggu-tugas <agent...>`** dan pembungkus `tunggu-tugas.sh` (pola sama dengan `tunggu-agent.sh`). Perilaku:
   - Menunggu agent seperti `tunggu-agent`.
   - Status `TANYA`, `LIMIT`, `GALAT`, `PERLU CEK PM`, `BELUM TERCATAT`, `SIAGA`: keluar **saat itu juga** dengan keluaran yang sama seperti `tunggu-agent` sekarang (termasuk tunggu kuota untuk `LIMIT`).
   - Status `SELESAI`: bila ujung cabang di origin berbeda dari `awal` dan commit lokal cocok dengan origin, picu CI lewat `ci_setelah_push` (pakai run yang sudah ada untuk commit itu bila ada), lalu tunggu CI dengan logika `tunggu_ci` yang sama, termasuk penerusan otomatis ke agent saat CI merah (maks 2 kali per cabang seperti sekarang). Bila tidak ada push baru atau commit lokal belum dipush: keluar saat itu juga dengan pesan jelas.
   - Keluar **sekali** setelah CI selesai, mencetak: baris status agent + sha, potongan laporan agent (seperti sekarang, maks 1500 karakter), lalu baris hasil CI (`<run> CI <cabang> completed <conclusion>`). Kode keluar 0 bila CI hijau, 2 bila merah/galat/menunggu jawaban PM.
   - Batas waktu total jelas (agent 90 menit seperti sekarang + CI maks 120 menit); saat lewat batas, cetak keadaan terakhir dan keluar.
   - Bila `ci_setelah_push` gagal (giliran agent berubah, penerusan dimatikan, CI belum terlihat), keluar dengan pesan galat tersebut, jangan mencoba ulang diam-diam.
2. **`tunggu-agent` dan `tunggu-ci` tetap ada dan perilakunya tidak berubah** (dipakai kasus lain dan oleh panel).
3. **Tes** di `tes_pantau_agent.py` dengan `gh`/`codex`/git tiruan (tanpa jaringan dan tanpa model): SELESAI + push → CI dipicu sekali → hijau → satu keluaran, kode 0; CI merah → diteruskan → hijau; TANYA → keluar langsung tanpa CI; SELESAI tanpa push baru → keluar langsung; run untuk commit sudah ada → tidak dipicu ulang; batas waktu.

## Wilayah berkas
`docs/brief/referensi-papan-tugas/` dan `docs/modul/platform/` (DEV-P64, QA-P64). Jangan mengubah `CLAUDE.md`, skill, atau berkas di luar repo; PM yang memasang alat dan memperbarui aturan pemantauan setelah digabung.

## Selesai bila
- Tes baru lulus dan semua tes alat pantau yang ada tetap lulus.
- DEV-P64 menyebut cara pakai: `bash ../alat-pm/tunggu-tugas.sh C#n` lewat `run_in_background`, dan kapan tetap memakai `tunggu-ci.sh` (mis. CI `main` setelah gabung).

## Cara uji Owner
Tidak ada di aplikasi. PM memeriksa pada tugas berikutnya: satu notifikasi berisi laporan agent dan hasil CI sekaligus.
