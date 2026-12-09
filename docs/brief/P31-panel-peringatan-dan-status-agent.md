# P31: panel tidak salah memperingatkan, dan status agent memeriksa proses yang benar-benar hidup

> PM 9 Des 2026, ACC Owner ("1a", sesudah usulan PM). Alat PM (tanpa `apps/`, tanpa Staging). Cabang `codex/p31` dari `origin/main`. Berkas alat ada di `~/Documents/claude-project/alat-pm/`; salin hasil ke `docs/brief/referensi-papan-tugas/` seperti P26.

**Tujuan:** Owner menegur dua tampilan panel yang salah (9 Des): "C#3 working / Reading code 5%" padahal tidak ada proses agent, dan "14 catatan status berbeda" padahal papan benar. Panel yang salah membuat Owner tidak percaya pada panel.

## Fakta yang sudah diperiksa PM
1. **"catatan status berbeda"** berasal dari `status_berkas` di `pantau-codex.py`. Ke-14 catatan berjenis sama: "To Do masih tercatat" (P22, P22b, P22c, P24, P21a, P21b, P21f, P21k, BUG-7, BUG-8, BUG-12, BUG-13, P30, dan P18). Aturan kerja kita: tugas yang sudah ACC **tetap di To Do sampai rilis Prod** (lalu pindah ke `prod`). Jadi kartu To Do untuk tugas yang cabangnya sudah jalan atau digabung **bukan** kesalahan. Yang benar-benar salah hanya tugas yang sudah ada di `prod` tetapi masih di `todo` (kasus P18, sudah dirapikan PM).
2. **"C#3 working 5%" lalu "stalled?"**: sesi C#3 dihentikan paksa (tidak ada catatan `task_complete`), jadi `status_agent` menganggap `mulai > selesai` berarti masih bekerja. Tidak ada pemeriksaan bahwa proses `codex exec resume <sesi>` benar-benar hidup.
3. **"Staging 136"** = `len(ok - prod.keys())`: semua tugas OK Owner yang belum rilis Prod, termasuk seluruh sejarah sejak awal. Angkanya benar menurut definisinya. Hanya labelnya membingungkan. Jangan mengubah tampilan ini di P31 (menunggu keputusan Owner).

## Lingkup
Pakai ulang fungsi yang ada (`status_berkas`, `status_agent`, `keadaan`, `pantau_agent.py`).

1. `status_berkas`: hapus peringatan "To Do masih tercatat" untuk tugas yang cabangnya sudah mulai atau digabung dan belum ada di `prod`. Ganti dengan peringatan hanya bila kode yang sama ada di `todo` **dan** di `prod` (kartu basi). Peringatan "Blocked masih tercatat" dan "Done alat perlu dicek" tetap.
2. `status_agent` dan tampilan kotak agent: bila sesi tampak bekerja tetapi **tidak ada proses `codex exec resume <sesi>` yang hidup** (cek lewat `ps`), tampilkan "○ Stopped" (bukan Working atau Stalled?), dan baris kegiatan tidak memakai tebakan "Reading code N%". Bila prosesnya hidup, perilaku lama tetap. Agent berstatus Siaga tidak berubah.
3. `cek-pm.sh` dan `papan-tugas.py` memakai logika yang sama bila mereka menampilkan keadaan agent atau peringatan itu.
4. Tes ramping dengan data tiruan (tanpa GitHub atau Codex sungguhan): (a) todo + mulai tanpa prod = tanpa peringatan; (b) todo + prod = peringatan; (c) sesi tanpa `task_complete` dan tanpa proses = Stopped; (d) sesi tanpa `task_complete` dengan proses hidup = Working; (e) Siaga tetap Siaga. Verifikasi dengan data nyata: setelah perubahan, panel tidak lagi menampilkan "catatan status berbeda" untuk kartu di atas, dan C#3 tampil Stopped.
5. Jangan ubah `agents.json`, `papan.json`, `tugas-ok.json`, atau berkas milik agent lain. Jangan mengubah tata letak atau label panel selain teks "Stopped".
6. `docs/modul/platform/DEV-P31.md` dan `QA-P31.md`.

## Kriteria selesai
Tes lulus, skrip aktif di `alat-pm/`, hasil disalin ke `docs/brief/referensi-papan-tugas/`, commit dan push cabang. PM menjalankan CI dan menggabung (cabang tanpa `apps/`).
