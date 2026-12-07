# P21e: Kotak ONGOING TASK di panel layar penuh

> PM 8 Des 2026, ACC Owner (1 A, 2 B). Alat PM, bukan aplikasi. Cabang `codex/p21e` dari `origin/main`. Tanpa `apps/`.
> **Acuan visual wajib:** `~/Documents/claude-project/alat-pm/pratinjau-ongoing-task.html` (susunan, kolom, warna, urutan). Data di mockup hanya contoh.

1. `alat-pm/pantau-codex.py`, tampilan layar penuh (`render_penuh`): tambah kotak **ONGOING TASK** selebar layar, di bawah AGENT QUEUE + CI. Tampilan sempit tidak berubah.
2. Isi: satu baris per tugas yang **belum OK Owner** dan **sudah mulai** (minimal tahap Agent berjalan/selesai), termasuk tugas yang agentnya sudah Siaga (mis. sudah di Staging, menunggu uji Owner). Tugas Done (Prod dan dites) tidak tampil. Brief lama yang tidak pernah dikerjakan tidak tampil.
3. Kolom: kode (tebal), judul (Cmd+klik = brief, garis bawah hanya pada teks judul), chip modul (warna chip modul yang sudah ada), agent (`—` bila tidak dipegang), 7 tahap (`status_tugas`, singkatan Agt/Psh), keterangan (warna sesuai status; link Staging bisa diklik bila menunggu uji Owner), lama berjalan di kanan.
4. Urut: giliran Owner (oranye) dulu, lalu yang berjalan, lalu yang gagal. Maks 8 baris, sisanya "+n more". Ekor judul kotak: "n berjalan". Kosong: "No open tasks".
5. Kotak PAPAN diringkas jadi **satu baris** (To Do, Blocked, Staging menunggu rilis Prod). Kotak GILIRAN KAMU boleh dihapus karena isinya pindah ke ONGOING TASK (baris oranye dengan link).
6. Tidak boleh terpotong pada 188 × 49 dalam keadaan paling ramai (3 agent jalan, antrian agent 4, CI QUEUE 4, ONGOING 8 + "+n more"). Data kosong atau `gh` gagal: panel tetap jalan.
7. Panel Owner memuat ulang sendiri saat berkas berubah: kerjakan di **salinan**, ganti berkas asli sekali setelah tes lulus. Cadangkan dulu (`.bak-p21e`). Jangan ubah `papan.json`, `tugas-ok.json`, `agents.json`.
8. Tes ramping di `tes_pantau.py`; `py_compile` dan tes lulus. Tempel render asli 188 × 49 di QA. Salin hasil ke `docs/brief/referensi-papan-tugas/`. Tulis `docs/modul/platform/DEV-P21e.md` dan `QA-P21e.md`. Commit dan push cabang.
