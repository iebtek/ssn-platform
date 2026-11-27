# Perbaikan "Memuat…" tanpa akhir + animasi memuat (28 Nov 2026)

> Dikerjakan **C#1** di `codex/p3`. Owner menemukan layar Stok Opname di Staging terus menampilkan "Memuat dokumen…" (`docs/modul/produksi-ck/referensi-owner-tinjauan-28nov/5-memuat-terus.png`). PM tidak bisa mengulanginya pada tab baru (permintaan ±85 ms), jadi dugaan kuat: kunci autentikasi supabase-js (Web Locks / `navigator.locks`) tertahan setelah tab lama di latar belakang, sehingga semua permintaan menunggu tanpa batas. Laporan serupa: supabase-js issue #2013, #1594, panduan Supabase "Why is my supabase API call not returning". Kode kita juga tidak punya batas waktu (`useDaftar` di `_bersama/induk.tsx`, dan pola serupa di P4/P5).

## Cara mulai
`git fetch origin && git merge origin/main`. Perubahan `apps/web/app/gaya/workspaces.ts` yang belum di-commit dari langkah 15 (menyembunyikan menu Contoh gaya) **jangan ikut di-commit** di putaran ini; biarkan tetap belum di-commit.

## Pekerjaan
1. **Kunci autentikasi**: perbarui `@supabase/supabase-js` ke versi stabil terbaru bila aman (sebut versi lama → baru dan alasannya di DEV-P3.md). Di `packages/db/src/client.ts`, beri opsi `auth.lock` berupa kunci dalam satu tab dengan **batas tunggu ±5 detik** (setelah lewat, jalankan tetap), bukan menunggu selamanya. Jelaskan risikonya (penyegaran token bersamaan antar-tab) dan kenapa dapat diterima.
2. **Saat tab kembali aktif** (`visibilitychange` → visible) setelah ≥ 60 detik di latar: segarkan sesi dulu, lalu muat ulang data layar yang sedang tampil.
3. **Batas waktu semua pengambilan data CK**: 15 detik per permintaan (mis. `AbortSignal.timeout` lewat opsi `global.fetch` klien, atau pembungkus di `useDaftar` dan pemuat lain di P4/P5). Coba ulang otomatis **sekali**; bila tetap gagal, tampilkan kotak galat sesuai mockup: judul "Data belum berhasil dimuat", teks "Koneksi lambat atau terputus. Data Anda aman.", tombol **Coba lagi**. Galat database biasa (mis. AKSES_DITOLAK) tetap tampil seperti sekarang, tidak dicoba ulang.
4. **Animasi memuat pilihan owner = C** (mockup `referensi-owner-tinjauan-28nov/5b-mockup-animasi-memuat.html`, bagian C): garis merah tipis berjalan di tepi atas area konten + **kerangka tabel berkilau** (kepala tabel asli, 5 baris abu dengan lebar bervariasi, lencana status berbentuk pil) menggantikan teks "Memuat dokumen…" / "Memuat…" di semua daftar dan detail CK. Satu komponen bersama di `_bersama/`. Warna dari token tema, terang dan gelap; animasi berhenti bila `prefers-reduced-motion`. Kerangka mengikuti U19 (tepi 16 px).
5. **Tes**: Playwright yang (a) menahan permintaan > 15 detik lewat `page.route` → muncul kotak "Coba lagi", klik → data tampil; (b) memalsukan kunci tertahan (mis. `navigator.locks.request` yang tidak pernah dilepas sebelum klien dibuat) → data tetap tampil ≤ 6 detik; (c) kerangka tampil saat permintaan ditunda dan hilang saat data datang. Unit test untuk kunci berbatas waktu.

## Wilayah
`packages/db/**`, `package.json`/`pnpm-lock.yaml` (hanya untuk pembaruan supabase-js), `apps/web/app/central-kitchen/**` (pemuat data dan tampilan memuat saja, tanpa mengubah tata letak lain), `tests/**` (spec baru `tests/memuat-*.spec.ts` + penyesuaian tes yang menunggu teks "Memuat"), `docs/modul/produksi-ck/{DEV,QA}-P3.md`, `qa-screenshot/p3/`.

## Kriteria selesai
- `rg 'Memuat dokumen…|Memuat…' apps/web/app/central-kitchen` hanya tersisa di teks `sr-only`/aksesibilitas kerangka.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` + seluruh Playwright lolos sekali (klien bersama berubah).
- Tangkapan layar terang dan gelap 1280 + terang 360 untuk: kerangka di satu daftar, kotak "Coba lagi".
- Matikan Supabase jalur 1, push `codex/p3`, laporan singkat dengan link pratinjau, berhenti.
