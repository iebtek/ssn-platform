# P16: Papan tugas kanban di terminal

Keputusan Owner 6 Des 2026 (sesi grilling, semua 1 A kecuali GitHub = manual). Alat PM, bukan aplikasi. Tidak memakai AI sama sekali saat berjalan (0 token). Cabang `codex/p16` (worktree p4).

## Acuan tampilan (wajib ditiru)

- Pratinjau yang disetujui Owner: `docs/brief/referensi-papan-tugas/pratinjau-papan-tugas.py` (jalankan untuk melihat warna). Tata letak, warna kalem 256 warna, garis kiri kartu, judul kolom tebal + jumlah, kolom terpilih bergaris bawah, bilah tombol dan keterangan warna di bawah: **sama persis**.
- Tempat: satu tab terminal layar penuh (`referensi-papan-tugas/tab-terminal-penuh.png`, ±190 × 42). Lebar kolom menyesuaikan lebar terminal. Bila terminal < 120 kolom, tampilkan 3 kolom sekaligus dan ←→ menggeser jendela kolom.

## Letak berkas

- Program: `~/Documents/claude-project/alat-pm/papan-tugas.py` (di samping `pantau-codex.py`, di luar repo). Python standar saja, tanpa paket tambahan.
- Data PM: `~/Documents/claude-project/alat-pm/papan.json` (dibuat oleh P16, isi awal di bawah).
- Backlog: `docs/backlog.md` di repo (sudah ditulis PM, baca formatnya, jangan ubah isinya).
- Sebelum mengubah `pantau-codex.py`, salin ke `pantau-codex.py.bak-20261206g`.
- DEV/QA: `docs/modul/platform/DEV-P16.md`, `QA-P16.md` di cabang. Salinan akhir program ikut di-commit ke `docs/brief/referensi-papan-tugas/papan-tugas.py` dan `pantau-codex.py` sebagai jejak tinjauan.

## Kolom dan sumber data

| Kolom | Isi | Sumber |
|---|---|---|
| **Backlog** | Ide yang Owner tunda | `docs/backlog.md`. Kartu: judul, modul, tanggal, tanda `bug` bila jenisnya bug |
| **To Do · minggu ini** | Sudah di-ACC Owner, agent belum mulai | `papan.json` → `todo`. Kartu: kode, judul, modul, agent rencana. Garis kuning + "N hari" bila `sejak` > 7 hari |
| **WIP** | Brief yang sedang dipegang agent di `agents.json` dan belum OK | Tahap `Agent·Push·CI·Main·Stg` + baris **"Giliran: Owner/PM/Agent"** + lama di kolom |
| **Blocked** | Tertahan | `papan.json` → `blocked` (alasan + giliran, diisi PM). Tanda otomatis tambahan: agent bertanya, kena limit Codex, atau CI cabang merah 2× → kartu WIP pindah ke Blocked dengan alasan otomatis |
| **Stag** | OK Owner di Staging, menunggu rilis | kode di `tugas-ok.json` yang belum ada di `papan.json` → `prod`. Kode di `papan.json` → `kelompok` digabung jadi satu kartu (mis. "Menunggu rilis v1.0 · 120 tugas"), Enter membuka isinya |
| **Prod/Done** | Sudah naik Prod | `papan.json` → `prod`. Belum `dites` = "Prod · menunggu tes" (garis oranye, giliran Owner); `dites: true` = Done. Hanya 7 hari terakhir + "+N lebih lama"; `s` membuka riwayat lengkap |

Giliran WIP: hitung dengan logika yang sama seperti `pantau-codex.py` fungsi status tugas (agent jalan = Agent; tunggu CI/tinjau/gabung = PM; tunggu uji Staging = Owner). **Pakai ulang fungsinya** (impor modul lewat `importlib`), jangan menyalin logika. Modul kartu: dari jalur `docs/modul/<modul>/` yang paling sering disebut di brief, cadangan "Umum".

Isi awal `papan.json`:
```json
{
  "todo": [],
  "blocked": [],
  "prod": [],
  "kelompok": { "Menunggu rilis v1.0": ["<semua kode tugas-ok.json kecuali P14z2, P14z3, P0g, antrean>"] }
}
```
Format butir: `todo` `{kode, judul, modul, agent, sejak}`, `blocked` `{kode, alasan, giliran, sejak}`, `prod` `{kode, versi, tanggal, dites}`. Berkas rusak/hilang → papan tetap tampil dengan pesan satu baris, tidak berhenti.

## Pembaruan

- Berkas di laptop (brief, `agents.json`, `tugas-ok.json`, `papan.json`, `backlog.md`, git lokal) dibaca ulang **tiap 5 detik**.
- **GitHub hanya manual**: tombol `r` (status CI cabang, Migrasi Staging). Saat dibuka, pakai hasil terakhir yang tersimpan di berkas tembolok (boleh berbagi dengan panel). Kepala menampilkan jam pembaruan GitHub terakhir. Jangan memanggil `gh` otomatis.
- Tombol: ←→ pilih kolom, ↑↓ gulir kolom, Enter buka brief kartu (`open`), `f` filter modul berputar (Semua → CK → Finance → HRD → Platform/Alat PM), `s` riwayat Done, `r` perbarui GitHub, `q` keluar. Kembalikan terminal normal saat keluar atau Ctrl+C.

## Panel samping (`pantau-codex.py`)

- Tambah tahap **Prod** sesudah OK: `✓Agt ✓Psh ✓CI ✓Main ✓Stg ✓OK ○Prod`.
- OK = kode ada di `tugas-ok.json` (✓). Stg sukses tapi belum OK = ◐ oranye "waiting owner test on Staging" (seperti sekarang).
- Prod = ✓ bila `prod` berisi kode itu dan `dites`; ◐ oranye "live in Prod, waiting owner test" bila belum dites; sesudah OK dan belum Prod: keterangan "OK on Staging, waiting Prod release".
- Panel tetap memeriksa GitHub otomatis seperti sekarang. Tampilan lain jangan berubah.

## Cara uji dan kriteria selesai

- `python3 -m py_compile` kedua program. Tes kecil `alat-pm/tes_papan.py` (unittest standar) untuk: pemilahan kolom dari data contoh, kartu kelompok, To Do lewat 7 hari, Blocked otomatis, Prod belum/sudah dites, papan.json rusak, lebar terminal 80/120/190.
- Rekam tampilan nyata 190×42 dan 100×30 (tanpa kode warna) ke QA-P16, jalankan dengan data asli saat ini: P14z2/P14z3/P0g di Stag, kartu kelompok v1.0, Backlog dari `docs/backlog.md`, P16 sendiri di WIP.
- Ukur pemakaian: CPU rata-rata dan memori selama 2 menit (`ps`), dan pastikan tidak ada pemanggilan `gh` tanpa tombol `r` (catat cara membuktikannya).
- Panel samping: bukti teks P14z3 (✓OK ○Prod + keterangan) dan tugas yang masih tunggu uji Owner.
- Tanpa data pribadi/email di tangkapan.
- Commit dan push cabang `codex/p16`, lalu lapor ke PM: commit, hasil uji, hambatan. Cabang ini tidak mengubah `apps/`.
