# P17b: Panel pantau, baris Runner 3, progres CI main, tampungan bug

> Dibuat PM 7 Des 2026. Owner menyetujui kedua pratinjau (1 A). Mulai **setelah P17 digabung ke `main`**. Cabang `codex/p17b` dari `origin/main`. Tidak menyentuh `apps/`.
> **Acuan visual wajib** (100% sama, lebar 31 dan 37 kolom):
> - `docs/brief/referensi-runner3/pratinjau-runner3.html` (bagian CI, 5 keadaan Runner 3)
> - `docs/brief/referensi-runner3/pratinjau-tasks-main.html` (kartu TASKS, 5 keadaan)

## Program
`~/Documents/claude-project/alat-pm/pantau-codex.py` (di luar repo; Python standar, tanpa paket tambahan). Salinan akhir ikut di-commit ke `docs/brief/referensi-papan-tugas/pantau-codex.py` sebagai jejak tinjauan, seperti P16. Simpan cadangan `pantau-codex.py.bak-20261207` sebelum mengubah.

## 1. Baris Runner 3 (GitHub) di bagian CI
- Selalu satu baris: `Runner 3 <status>` di kiri, `GH <menit>/1500m` di kanan dengan warna redup. Status yang dipakai:
  - `– off`: repository variable `CI_LIMPAH` bukan `on`. Baca lewat `gh api repos/iebtek/ssn-platform/actions/variables/CI_LIMPAH`; kalau 404, anggap off. Menit tidak ditampilkan, cukup `GH`.
  - `○ standby`: sakelar on dan tidak ada job Ubuntu yang berjalan.
  - `● <kode>`: ada job CI `in_progress` dengan label `ubuntu-24.04`. Tampilkan bilah progres dan baris langkah seperti Runner 1/2 (pakai `baris_progres`/`progres_ci` yang sudah ada). Persentase tidak ditaruh di kanan baris Runner 3 karena tempat itu dipakai untuk menit.
  - `! limit` (merah): menit ≥ 1.500.
- Nama cabang dipendekkan menjadi kode tugas: ambil `brief` dari `agents.json` bila cabangnya cocok. Kalau tidak cocok, buang awalan `codex/` lalu potong dengan `…` supaya tetap muat.
- **Menit:** `gh api /users/iebtek/settings/billing/usage?year=..&month=..`, jumlahkan `product=actions`, `unitType=minutes`, simpan ke cache 10 menit (`sekali(...)`). Kalau gagal dibaca (scope `user` belum ada atau API menolak), tampilkan `GH ?/1500m` dan **jangan** berhenti atau melambat. Owner akan menjalankan `gh auth refresh -h github.com -s user` saat tugas ini mulai. Tulis di DEV apakah angka benar terbaca.
- Kalau runner GitHub tidak bisa dideteksi dari data job yang sudah diambil `ci_laptop()`, tambahkan seperlunya tanpa menambah panggilan API tiap detik (pakai cache yang sama).

## 2. Progres CI main di kartu TASKS
- Tahap **Main** berarti "sudah digabung **dan** CI main lolos":
  - Sudah digabung, CI main berjalan atau antre: `◐Main` kuning, `▸ CI main  <persen>%`, bilah, lalu `ETA … · ~Nm left` (bentuk sama dengan `▸ CI` cabang). Saat antre: `▸ CI main queued`.
  - CI main gagal: `✗Main` merah, `▸ CI main failed`.
  - CI main lolos: `✓Main`, lalu tahap Stg seperti sekarang (`◐Stg ▸ deploying to Staging`).
- CI main yang dimaksud adalah run CI `main` pertama yang **memuat** commit gabungan tugas itu (pakai `leluhur()` yang sudah ada). Kalau dua tugas digabung dalam satu push, keduanya menampilkan bilah yang sama.
- Commit dokumen dengan `[skip ci]` di atas gabungan tidak boleh membuat tugas terlihat macet. Kalau run CI yang memuat gabungan sudah lolos, Main = ✓.

## 3. Judul kartu dan tampungan bug
- `daftar_brief()` saat ini hanya mengenali `# P17: judul`. Dukung juga `# P17 — judul` (tanda pisah panjang). Judul diambil dari teks sesudahnya, dipotong sampai pemisah berikutnya seperti aturan yang sudah ada.
- **Diganti 7 Des:** bug kecil kini kartu sendiri di `papan.json` (`BUG-n`) dan rincian di `docs/brief/bug/`; baris tampungan di bawah ini **tidak dibuat**. Teks lama: `docs/brief/kumpulan-bug.md` (dan berkas lain di `docs/brief/` yang tidak diawali kode tugas `P…`) **tidak** tampil sebagai kartu. Sebagai gantinya, di dasar TASKS tampil satu baris: `Bug kecil ditampung` di kiri (redup) dan jumlahnya di kanan (oranye). Jumlah = banyaknya judul `## <angka>.` di berkas itu. Kalau 0 atau berkas tidak ada, baris tidak tampil.

## Tes
- `python3 -m py_compile` panel. Unit test kecil di `alat-pm/` (unittest standar, boleh menambah ke `tes_papan.py` atau berkas baru `tes_pantau.py`) untuk:
  - empat keadaan Runner 3: off, standby, running, limit, ditambah menit gagal dibaca;
  - lebar 31 dan 37 kolom tidak terpotong untuk semua keadaan di kedua pratinjau;
  - tahap Main: berjalan, gagal, lolos, dua tugas satu run, `[skip ci]` di atas gabungan;
  - judul `—` dan `:`;
  - hitung bug kecil 0/1/3.
- Rekaman terminal 31 dan 37 kolom untuk QA, disandingkan dengan tangkapan kedua pratinjau.
- Ukur CPU dan memori panel selama 2 menit seperti P16, dan pastikan jumlah panggilan GitHub tidak naik lebih dari satu per 10 menit untuk data billing/variabel.

## Kriteria selesai
1. Tampilan sama dengan kedua pratinjau di lebar 31 dan 37 kolom.
2. Semua tes lulus. DEV menyebut apakah angka menit benar terbaca.
3. `docs/modul/platform/DEV-P17b.md` dan `QA-P17b.md` ditulis, salinan program di-commit, cabang di-push, laporan dikirim.
