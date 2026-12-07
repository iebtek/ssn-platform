# P21d: Panel pantau layar penuh dengan antrian agent

> PM 8 Des 2026, ACC Owner. Alat PM, bukan aplikasi. Cabang `codex/p21d` dari `origin/main`. Tanpa `apps/`.
> **Acuan visual wajib:** `~/Documents/claude-project/alat-pm/pratinjau-panel-penuh.html` (susunan, warna, isi). Data di mockup hanya contoh.

1. `alat-pm/pantau-codex.py`: bila terminal lebar (acuan 188 × 49; ambang wajar ±150 kolom) tampil **layar penuh**. Terminal sempit tetap tampilan sekarang.
2. Susunan: judul + tanda cek PM + jam; tiga kotak agent (status, label chat, kode + judul, tahap, kegiatan, bilah progres, ETA); AGENT QUEUE dan CI berdampingan; GILIRAN KAMU dan PAPAN; keterangan simbol.
3. **Label chat** dari kunci `chat` di `agents.json`; kosong = tanpa label.
4. **AGENT QUEUE**: entri `todo` di `papan.json` yang punya `antre_sejak` (ISO, WIB), belum dipegang agent, belum OK. Urut: `urgent: true` dulu, lalu `antre_sejak` terlama. Tampil kode, judul, `chat`, lama menunggu. Maks 4, sisanya "+n more". Kosong: tulis "Empty".
5. **CI**: tiga runner dengan progres, runner GitHub dengan menit terpakai bila aktif, **CI QUEUE** (jenis: tes cabang, tes sesudah gabung, migrasi Staging, lama menunggu; maks 4 + "+n more"; hilang bila kosong), hasil terakhir.
6. **GILIRAN KAMU**: tugas yang menunggu uji Owner beserta link pratinjau yang bisa diklik. Tidak ada: kotak disembunyikan.
7. **Tanpa** bagian kuota AI.
8. Tidak boleh terpotong pada 188 × 49 dalam keadaan paling ramai (3 agent jalan, antrian penuh, CI penuh). Data kosong atau `gh` gagal: panel tetap jalan.
9. Panel Owner memuat ulang sendiri saat berkas berubah: kerjakan di **salinan**, ganti berkas asli sekali setelah tes lulus. Cadangkan dulu (`.bak-p21d`). Jangan ubah `papan.json`, `tugas-ok.json`, `agents.json`.
10. Tes ramping di `tes_pantau.py`; `py_compile` dan tes lulus. Tempel render asli 188 × 49 di QA. Salin hasil ke `docs/brief/referensi-papan-tugas/`. Tulis `docs/modul/platform/DEV-P21d.md` dan `QA-P21d.md`. Commit dan push cabang.
