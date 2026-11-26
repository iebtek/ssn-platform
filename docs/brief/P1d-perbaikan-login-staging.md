# Brief P1d — Perbaikan setelah uji login Google pertama di Staging

> Dari PM, 26 Nov 2026. Untuk Codex **C#2**, **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p1d` dari `main`. Worktree: `.worktrees/p1d`.
> Berjalan paralel dengan C#3 (P0f, `.github/workflows/**` dan `scripts/auth-staging/**`). Jangan mengubah kedua jalur itu, `supabase/**`, atau `packages/domain/**`.

## Latar
Owner berhasil masuk dengan Google sungguhan di `https://stag.sngroup.workers.dev` sebagai Owner (undangan di `ssn-staging`, Auth dipasang oleh workflow P1c). Ada dua masalah di layar setelah masuk (tangkapan owner: `docs/modul/platform/referensi-login-profil/setelah-login-staging.png`):

1. Alamat setelah kembali dari Google menjadi **`/masuk/%2C`** (ada koma di ujung), bukan `/masuk/` lalu diteruskan ke area kerja.
2. Karena alamatnya tidak dikenal, layar menampilkan breadcrumb **Central Kitchen › Beranda Central Kitchen** dengan pesan **"Halaman ini bukan untuk peranmu"**, padahal Owner berhak atas semua area.

## Lingkup
1. **Cari penyebab koma.** Periksa alur `masukGoogle` (`packages/db/src/client.ts` boleh diubah bila penyebabnya di sana), penanganan callback di `apps/web/app/masuk/akses.tsx`, dan nilai `uri_allow_list` Auth Staging (daftar dipisah koma, ditulis oleh `scripts/auth-staging/apply.py`; jangan ubah skrip itu, cukup laporkan bila penyebabnya di sana). Tulis penyebabnya di DEV.
2. **Perbaiki** supaya setelah masuk pengguna selalu sampai ke halaman asal atau area kerja pertama yang boleh dibuka, tanpa karakter sisa di alamat. Alamat callback yang aneh (mis. `/masuk/,`, `/masuk/%2C`, garis miring ganda) dinormalkan.
3. **Alamat yang tidak dikenal** tidak boleh dianggap "bukan untuk peranmu". Tampilkan halaman 404 sederhana bergaya B dengan tautan ke area kerja pengguna. "Bukan untuk peranmu" hanya untuk halaman yang memang ada tetapi bukan hak perannya.
4. **Tes Playwright**: callback dengan alamat berakhiran koma atau `%2C` berakhir di area kerja yang benar. Alamat tak dikenal menampilkan 404, bukan pesan peran. Owner tetap melihat semua area.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. CI hijau di `codex/p1d`.
- [ ] Penyebab koma dijelaskan di `docs/modul/produksi-ck/DEV.md` (bagian P1d), beserta bukti.
- [ ] Tidak menyentuh jalur yang dilarang di atas.
- [ ] Laporan singkat. Setelah digabung, owner menguji ulang login di Staging.
