# P7u · Tes CI stabil (tugas pengisi agent idle)

> Brief PM, 28 Nov 2026, atas arahan owner: agent yang idle diberi tugas lain bila tidak bertabrakan dan hemat jatah. Untuk **C#1**. Cabang `codex/p7u` dari `main`, worktree `.worktrees/p3`, Supabase `ssn-ck-jalur-1`.

## Latar
CI sering merah karena tes "kadang gagal" (flaky). Tes yang sama lalu lulus setelah diulang. Contoh terakhir: WebKit `tests/area.spec.ts` "area HRD" (run 46085613972), dan tiga skenario WebKit saat pengukuran 15b. Tiap kegagalan semu menghabiskan menit CI, jatah agent, dan waktu tunggu owner.

## Lingkup
1. **Inventaris**: baca kegagalan run CI 30 terakhir (`gh run list --workflow CI`, `gh run view <id> --log-failed`). Tabel di `DEV-P7u.md` berisi tes, proyek, pesan galat, berapa kali gagal, dan dugaan sebab (menunggu terlalu cepat, data bersama antartes, animasi, urutan muat).
2. **Perbaiki sebab, bukan gejala**:
   - tunggu kondisi layar yang nyata (tombol aktif, respons permintaan tertentu, teks muncul), bukan `waitForTimeout`;
   - data uji unik per tes;
   - tanpa menaikkan batas waktu global dan tanpa menambah `retries`.

   Bila sebabnya ada di aplikasi (mis. layar sempat menampilkan isi lama), laporkan ke PM dengan bukti. Jangan diubah di brief ini.
3. **Bukti stabil**: jalankan tiap berkas yang diperbaiki **5 kali berturut-turut** di proyek yang dulu gagal (`--repeat-each=5`, satu pekerja), semuanya lulus.

## Wilayah berkas
- Boleh: `tests/**`, kecuali `tests/gaya.spec.ts`, `tests/p5-ui.spec.ts`, dan `tests/p6k-*` (sedang diubah C#2 di `codex/p6k`), dan kecuali `tests/p6g-*` (C#3). `docs/modul/produksi-ck/DEV-P7u.md` dan `QA-P7u.md`.
- Dilarang: kode aplikasi, `playwright.config.ts` (kecuali menambah opsi lokal yang tidak mengubah CI, sebut di DEV), workflow CI.

## Kriteria selesai
1. Tabel inventaris dan perbaikan di `DEV-P7u.md`.
2. Bukti 5× lulus per berkas di `QA-P7u.md`.
3. `pnpm typecheck && pnpm lint` lolos.
4. Matikan Supabase jalur 1, push cabang, laporan singkat, berhenti.
