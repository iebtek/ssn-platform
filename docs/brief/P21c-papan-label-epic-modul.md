# P21c: Papan tugas: label modul dan epic, saring per epic

> PM 8 Des 2026, ACC Owner (1 B, 2 A, 3 A). Alat PM, bukan aplikasi. Cabang `codex/p21c` dari `origin/main`. Tanpa `apps/`.
> **Acuan visual wajib:** `~/Documents/claude-project/alat-pm/pratinjau-label-epic.html`, pilihan **B**.

1. Di `alat-pm/papan-tugas.py`: baris kedua kartu menjadi **label modul** (latar biru) diikuti keterangan yang sudah ada (agent, umur, Prod, dll.). Baris ketiga **label epic** (latar ungu). Kartu tanpa epic tidak mendapat baris tambahan. Berlaku di semua kolom yang menampilkan modul.
2. Sumber epic: kunci `epic` di `papan.json`, bentuk `{"Nama epic": ["P21a", "BUG-7"]}`. PM sudah mengisinya. Kunci tidak ada atau bentuknya salah: papan tetap jalan.
3. Tombol **`e`** menyaring per epic (berputar: Semua → tiap epic), setara tombol `f` untuk modul; keduanya bisa dipakai bersamaan. Tambahkan di bantuan tombol dan tampilkan epic aktif.
4. Label terpotong rapi pada kolom sempit dan saat kartu terpilih (invers) tetap terbaca.
5. Cadangkan dulu (`papan-tugas.py.bak-p21c`). Jangan ubah `papan.json`, `tugas-ok.json`, `agents.json`. Tes ramping di `tes_papan.py`; `py_compile` dan tes lulus. Tempel keluaran render asli di QA.
6. Salin hasil ke `docs/brief/referensi-papan-tugas/`. Tulis `docs/modul/platform/DEV-P21c.md` dan `QA-P21c.md`. Commit dan push cabang.
