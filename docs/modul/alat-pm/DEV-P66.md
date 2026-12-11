# DEV P66 · Siapkan tugas agent

Kode sumber ada di salinan alat PM yang dilacak Git, di `docs/brief/referensi-papan-tugas/`. Setelah penggabungan, PM memasang `siapkan-tugas.sh`, `pantau_agent.py`, dan `papan-tugas.py` ke folder alat PM. Papan dan skrip berbagi pola kode yang sama.

- Tugas baru memakai worktree dari `agents.json` bila tercatat. Jalur bawaan C#1, C#2, C#3 berturut-turut `.worktrees/p3`, `.worktrees/p4`, dan `.worktrees/p5`. Kode kartu dicocokkan tanpa membedakan huruf besar dan kecil. Nama cabang memakai huruf kecil.
- Skrip memeriksa agent, worktree, brief di `origin/main`, kartu To Do, dan cabang yang sudah ada sebelum berpindah cabang. Pengambilan agent memakai kode dan kunci yang sama dengan `ambil-agent.sh`. Papan dibaca lagi sesaat sebelum perubahan kartu.
- Jika proses gagal dibuka atau keluar dengan kode galat tanpa laporan, commit baru, atau tanda limit, skrip memulihkan penugasan dan antrean kartu. Cabang yang sudah sempat dibuat tetap tersedia untuk diperiksa. Hasil dari giliran yang sudah berjalan, termasuk pertanyaan dan limit, diteruskan ke pemantau gabungan.
- `--lanjut` memakai sesi dan cabang yang aktif untuk agent. Jam mulai diperbarui agar laporan lama tidak terbaca sebagai jawaban baru. Commit awal tugas tetap menjadi pembanding untuk pemantau.
- Log dan laporan mengikuti nama berkas di `/tmp/ssn-pantau/`. Proses Codex selesai dulu, lalu pemantau `tunggu-tugas` melanjutkan alur agent dan CI dalam perintah latar yang sama.

## Usulan teks untuk PM

### Pengganti paragraf Alat agent di CLAUDE.md

**Alat agent (P66)**. Setelah mengecek gerbang izin yang berlaku, jalankan `bash ../alat-pm/siapkan-tugas.sh 'C#2' P66 docs/brief/P66-siapkan-tugas.md "Siapkan tugas" 'orchestrator#1'` dalam satu perintah `run_in_background` dari akar repo utama. Tambahkan `--catatan "teks PM"` bila ada. Untuk menjawab agent di cabang yang masih dipegang chat PM, jalankan `bash ../alat-pm/siapkan-tugas.sh --lanjut 'C#2' "Jawaban PM"` dengan cara yang sama. Sebelum melanjutkan manual, cek apakah `tunggu-ci.sh` sudah meneruskan CI merah ke agent (maksimal dua kali per cabang). Pemantau gabungan memberi satu laporan agent dan CI jika tugas selesai, dan memberi kabar saat agent bertanya, macet, atau kena limit. Sesudah tugas tuntas, lepas agent lewat `bash ../alat-pm/lepas-agent.sh 'C#2'`. Gunakan `tunggu-ci.sh` untuk CI cabang `main` setelah gabung. Kelola status penugasan lewat skrip.

### Butir untuk pm-mulai

- **Alat agent (P66)**. Cek gerbang izin yang berlaku. Dari akar repo utama, luncurkan `bash ../alat-pm/siapkan-tugas.sh '<C#n>' <kode> <brief> "<judul>" "<chat>" [--catatan "<teks>"]` lewat satu `run_in_background`. Untuk menjawab agent yang masih dipegang chat ini, cek penerusan CI otomatis dulu, lalu pakai `bash ../alat-pm/siapkan-tugas.sh --lanjut '<C#n>' "<pesan>"` lewat satu `run_in_background`. Kedua perintah sudah menjalankan pemantau gabungan. Setelah tugas tuntas, gunakan `lepas-agent.sh`. Pakai `tunggu-ci.sh` untuk CI `main` setelah gabung.

## Sisa untuk PM

Pasang tiga berkas alat setelah penggabungan. Pakai usulan di atas untuk memperbarui CLAUDE.md dan pm-mulai bersama memori PM. Cek peluncuran lewat `run_in_background` saat ada tugas yang sudah diizinkan.
