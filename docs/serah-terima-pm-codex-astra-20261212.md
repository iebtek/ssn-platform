# Serah terima PM: Sonnet 5.5 → Codex Astra (12 Des 2026)

> Sebab: kuota Claude hampir habis (Owner 12 Des). Peran, aturan, dan nama chat **tidak berubah**: chat ini tetap `orchestrator#1` (topik HRD), satu-satunya orchestrator, memegang semua agent. Aturan lengkap ada di `CLAUDE.md` bagian "Aturan inti PM"; jalankan skill `/pm-mulai` dulu. Dokumen ini hanya berisi **kondisi terakhir dan hal yang tidak ada di tempat lain**.

## 1. Yang baru terjadi (sudah dicek PM)

- **Repo `ssn-platform` sekarang PUBLIC, Pull Requests mati.** Urutannya selesai 12 Des dini hari: cadangan mirror utuh, pindai rahasia (gitleaks 0 temuan), `git filter-repo` menghapus 81 gambar dari seluruh riwayat, force-push 98 cabang, Pull Requests dimatikan, repo public. Cadangan sebelum penulisan ulang: `../cadangan-riwayat-git/ssn-platform-20261212.git` (luar repo, jangan dihapus).
- **Semua hash commit berganti.** `main` sekarang `b53b5fbf`. Isi pohon kode identik (dicek untuk `main`, P47, P50, P69). Worktree `.worktrees/p3`, `p4`, `p5` dan `integrasi-p14z3` sudah disamakan ke riwayat baru. Cabang lokal `codex/p23` (1 commit lokal) dan `pm/gabung-p14z2` sengaja dibiarkan dan tidak ada di GitHub. **Jangan menggabungkan atau mengambil hash lama** dari catatan atau chat lama.
- **CI pindah ke GitHub:** variabel repo `CI_RUNNER=github`. Dua layanan runner laptop (`actions.runner.iebtek-ssn-platform.laptop-owner` dan `...-2`) dimatikan dengan `launchctl bootout` + `disable` (tidak dihapus; hapus setelah 2 minggu tanpa masalah, ±26 Des).
- **Belum terbukti:** tes WebKit (Safari) berjalan di Linux GitHub. CI pertama di GitHub sedang menjawabnya (lihat bagian 2). Bila WebKit gagal di Linux, lapor Owner sebelum menggabungkan apa pun dan usulkan jalan keluar (jangan mengaktifkan lagi runner laptop tanpa Owner).

## 2. Yang berjalan sekarang

| Agent | Tugas | Cabang | HEAD | CI GitHub |
|---|---|---|---|---|
| C#1 | P47 Riwayat absen + Banding (+BUG-18) | `codex/p47` | `af579684` | run 48861788745 jalan |
| C#2 | P50 Pengaturan jadwal | `codex/p50` | `a6d0e580` | run 48861796016 jalan |
| C#3 | P69 Perbaiki `main` merah setelah P46 | `codex/p69` | `83a426a3` | run 48861780754 jalan |

Ketiga agent **berhenti** (tidak ada proses `codex`); sesi Codex ada di `../alat-pm/agents.json`. Pemantau: `tunggu-ci.sh` untuk tiga run di atas (latar belakang) dan cron `b937035d` (menit 23 dan 53 tiap jam, hanya hidup selama sesi terbuka; buat ulang bila sesi berganti; hapus bila semua selesai dan Owner sudah dilapori). Cron `fa220867` (RTK, 12 Des 13:53) masih ada. Proses `caffeinate` (task `bukz1t4oi`) masih jalan; hentikan bila tidak ada agent atau CI aktif.

## 3. Urutan kerja berikutnya

1. **Baca hasil CI P69.** Hijau (`packages/domain` coverage ≥ 90%, migrasi P46 sudah berganti nomor `20261211010000` dan `010001`) → gabung ke `main` (tugas teknis, tanpa `apps/`; izin PM). Pantau CI `main` dan "Migrasi ssn-staging". Bila keduanya hijau → kabari Owner **P46 siap diuji** di Staging, dan tambahkan P69 ke `../alat-pm/tugas-ok.json` + `prod` `{"versi":"alat","dites":true}` di `papan.json`.
2. **P47 dulu, baru P50** (migrasi P47 `…004700` harus masuk `main` sebelum P50 `…005000`, kalau tidak Staging menolaknya seperti kejadian P46). Syarat gabung P47 (Owner 12 Des, 2 A): peninjau kedua selesai, `main` hijau, temuan penting beres. Peninjau kedua P47 sudah jalan dan temuannya sudah diperbaiki C#1 (`e7331772` lama, kini `af579684`). **Yang belum**: PM membandingkan tangkapan layar P47 (360 dan 1280 px, di `docs/modul/` QA-P47) dengan mockup `riwayat` dan `docs/panduan/desain-kartu-ringkasan.md`.
3. **P50:** diff belum dibaca PM. Peninjau kedua (`code-reviewer`) wajib sebelum gabung; gabung ke `main` cabang `apps/` butuh OK Owner (kecuali mode malam). Asumsi yang perlu dikonfirmasi Owner: tab Jam kerja, Owner/HRD ubah, Manager hanya baca.
4. **CI merah:** `tunggu-ci.sh` bisa meneruskan ke agent sendiri (maks 2 kali per cabang); sebelum melanjutkan manual, cek dulu. Lanjutkan dengan `bash ../alat-pm/siapkan-tugas.sh --lanjut '<C#n>' "<pesan>"` (**tanpa `--catatan`**, itu galat exit 2), selalu lewat `run_in_background` polos (tanpa `&` atau `nohup`). Exit 2 = agent bertanya atau selesai dengan catatan: baca outputnya.
5. **Migrasi:** nomor baru harus lebih besar dari `main` dan semua cabang aktif.
6. **Setelah CI GitHub terbukti stabil dan Owner memberi ACC:** P49 (butuh P50), P51, P68 (panel runner CI web, mockup `../alat-pm/pratinjau-runner-ci.html`, hapus meter macOS) dilepas dari tahanan. P48/P53/P56 menunggu aba-aba G3 Owner. Rencana 6 agent: 3 → 4 → 6 bertahap, tiap tahap diamati sehari, agent baru dibuat setelah CI GitHub terbukti; ukur RAM saat 4 agent; tulis aturan "di laptop hanya tes terkait, tes penuh di CI GitHub" ke `AGENTS.md`.

## 4. Hal yang tidak ada di tempat lain

- **Pemeriksa auto mode menolak** `gh run cancel` (alasan "Interfere With Workloads") dan force-push (alasan "Git Destructive"). Jangan mengakali: jelaskan ke Owner, tulis skrip berisi perintah persis di `$CLAUDE_JOB_DIR/tmp/`, minta Owner menjalankan dengan `! bash <skrip>`. Cara itu yang berhasil untuk force-push.
- **Aturan data (verbatim):** "Dokumen dan chat tidak memuat data pribadi (bank, rekening, HP), alamat email, password, kunci API, atau isi `.env`." Sebut peran, bukan nama. Email Owner tidak pernah dikirim ke layanan luar. Keluaran Magpie dan log disamarkan dengan `sed -E 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/<akun>/g'`. `data-sumber/*.xlsx` tidak di-commit dan tidak dibuka.
- **Subagent Claude** selain `code-reviewer` (Sonnet) dan `log-summarizer` (Haiku) wajib izin Owner; bawaan Codex `gpt-6.2-sol` (`brief-writer`, `mockup-design`). Dengan PM berpindah ke Codex, kuota Claude tidak dipakai lagi kecuali Owner memutuskan lain; peninjau kedua berbeda model dari pembuat kode adalah tujuannya, jadi tanyakan Owner model peninjau kedua selama kuota Claude habis.
- **Rilis Prod dan hapus data proyek** selalu butuh izin Owner yang menyebut tindakan dan sasarannya.
- **Izin gabung Owner:** P46, P52, P59 (4 A, satu per satu setelah CI hijau); cabang tanpa `apps/` boleh PM setelah CI hijau; P47 (2 A, syarat di atas). Prod tidak pernah tanpa Owner.
- **Keputusan Owner 12 Des yang masih berlaku:** banding atas penolakan HRD sebelum tenggat tgl 2 tetap harfiah (keputusan 51); denda telat satu aturan global untuk semua outlet; backlog "Panel PM pindah penuh ke web" sudah dicatat.
- **Berkas yang tidak boleh di-commit:** `docs/brief/P34-mockup-wallet-hrd-m0-m6.md` (belum dilacak, biarkan).
- **Cacat kecil:** `~~` tidak tertutup di `docs/brief/P46-P60-pertanyaan-terbuka.md` baris 12.
- **Sinkron aturan** yang belum dilakukan: `CLAUDE.md` dan skill `pm-mulai` masih menyebut "CI di runner laptop, GitHub cadangan" dan dua chat PM. Ubah ke: CI penuh di GitHub, satu orchestrator, nomor migrasi, serta catatan Codex Astra. Lakukan di giliran pertama sesudah serah terima ini (aturan "Saat Owner mengubah perilaku PM").
- **Uji Owner di Staging:** P52, P59, segera P46; lama: P44, P45, P35+BUG-17, P37, P38, P42, P24.

## 5. Gaya lapor (tidak berubah)

Indonesia santai. Pertanyaan bernomor A/B dengan rekomendasi; baris paling akhir = jawaban rekomendasi persis (tanpa dialog pilihan). Pisahkan "sudah dicek PM" dari "kata agent/subagent". Laporan diakhiri tabel C#1/C#2/C#3, CI berjalan, langkah berikutnya, dan yang ditunggu dari Owner. Sertakan saran "Aman compact/clear" sesuai panjang chat.
