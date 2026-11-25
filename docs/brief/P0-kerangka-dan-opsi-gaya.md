# Brief P0 — Kerangka monorepo + 3 opsi gaya tampilan

> Dari PM, 26 Nov 2026. Untuk Codex (desainer + developer + QA). Baca `AGENTS.md` dulu.
> Cabang: `codex/p0`. Worktree: `.worktrees/p0`.

## Tujuan
1. Menyiapkan kerangka proyek yang jadi fondasi semua modul.
2. Membuat **3 opsi gaya tampilan** sebagai halaman asli berisi data contoh, supaya owner memilih satu lewat HP dan laptop.

Belum ada login sungguhan, tabel database CK, atau data asli di P0.

## Lingkup 1 — Kerangka
- pnpm workspace + Turborepo. Pakai versi stabil terbaru tiap alat dan catat versinya di `DEV.md`. pnpm belum terpasang di laptop (Node 26 sudah ada).
- `apps/web`: Next.js App Router, TypeScript, **ekspor statis** (`output: 'export'`), Tailwind. Layar memanggil Supabase langsung (nanti); jangan memakai fitur yang butuh server Next.js (Server Actions, route handler dinamis, middleware).
- `packages/ui`: komponen shadcn/ui yang dipakai bersama + berkas tema (token CSS: warna, radius, font, kepadatan).
- `packages/domain`: TypeScript murni + Vitest. Isi contoh satu fungsi kecil beserta tes (mis. format Rupiah dan angka ribuan bertitik) sebagai pola.
- `packages/db`: klien Supabase (`@supabase/supabase-js`) membaca URL dan anon key dari variabel lingkungan; tipe database dibuat dari skema (perintah `supabase gen types`, boleh masih kosong).
- `supabase/`: `supabase init`, jalankan `supabase start` di Docker lokal untuk membuktikan jalan. Belum ada migrasi tabel.
- Deploy statis ke Cloudflare: siapkan konfigurasi (mis. `wrangler.jsonc` untuk Workers static assets, folder hasil `apps/web/out`). **Penyambungan akun Cloudflare ke repo dilakukan owner**, bukan kamu.
- CI GitHub Actions (`.github/workflows/ci.yml`) untuk tiap push dan pull request: install, typecheck, lint, test, build.
- Playwright di root: satu tes asap yang membuka halaman opsi gaya di 360 px dan 1280 px.
- `.gitignore` (termasuk `.env*` kecuali `.env.example`, `node_modules`, `.worktrees`, hasil build) dan `.env.example` tanpa nilai.
- `README.md`: cara menjalankan lokal dalam bahasa sederhana (pasang pnpm, `pnpm install`, `supabase start`, `pnpm dev`).

## Lingkup 2 — 3 opsi gaya tampilan
Halaman `/gaya` dengan pengalih opsi **A / B / C**. Satu-satunya pembeda antar opsi adalah **tema** (token di `packages/ui`): warna, font, radius, kepadatan baris, bayangan. Struktur layar sama untuk semua opsi supaya adil dibandingkan.

| Opsi | Arah |
|------|------|
| A — Bersih netral | Abu-abu netral, aksen satu warna, ruang lega, font sans modern. |
| B — Hangat | Aksen merah/oranye hangat (nuansa seblak), sudut lebih bulat, tetap mudah dibaca. |
| C — Padat data | Baris rapat, font lebih kecil tapi tetap terbaca, cocok untuk tabel panjang. |

Tema boleh dibuat lewat tweakcn lalu ditempel sebagai token. Kontras teks memenuhi WCAG AA.

Tiga layar contoh di tiap opsi (data fiktif, istilah dari PRD `docs/modul/produksi-ck/PRD.md` bagian 2.2–2.3 dan Lampiran C; acuan isi bukan tampilan: `docs/modul/produksi-ck/referensi-majoo/`):
1. **Beranda CK**: 4 kartu angka (mis. nilai stok, bahan di bawah minimum, PO terbuka, faktur bulan ini) + satu grafik Tremor (pembelian 30 hari).
2. **Daftar Stok**: cari, filter kategori, tabel (nama bahan, kategori, stok, satuan, harga modal, status), pagination. Di HP harus tetap nyaman (tentukan sendiri: kartu atau tabel bergulir, jelaskan alasannya di `DEV.md`).
3. **Form Faktur Pembelian**: kepala (supplier, tanggal, nomor), baris barang (bahan, jumlah, satuan, harga, subtotal; tambah/hapus baris), total, tombol simpan draf dan simpan final dengan konfirmasi.

Plus kerangka navigasi aplikasi (menu samping di laptop, menu yang pas untuk HP) yang sama di tiap opsi.

## Kriteria selesai
- [ ] `pnpm install && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos dari folder bersih.
- [ ] `supabase start` jalan di Docker lokal (sebut versinya).
- [ ] Hasil `pnpm build` berupa berkas statis; `/gaya` bisa dibuka dari hasil build lokal.
- [ ] Opsi A/B/C bisa dialihkan tanpa memuat ulang halaman; ketiga layar tampil di tiap opsi.
- [ ] Tidak ada luapan mendatar di 360 px (kecuali pembungkus gulir yang disengaja); tangkapan layar 360 px dan 1280 px per opsi per layar di `docs/modul/produksi-ck/qa-screenshot/p0/`.
- [ ] CI GitHub Actions hijau di cabang `codex/p0`.
- [ ] Tidak ada kunci, email, atau data pribadi di repo.
- [ ] `docs/modul/produksi-ck/DEV.md` (versi alat, struktur folder, keputusan kecil + alasan) dan `QA.md` (tiap kriteria → bukti; yang tidak teruji).

## Di luar lingkup
Login Google, tabel dan RLS, cadangan R2, deploy Prod, menu CK sungguhan.

## Cara menjalankan Codex (untuk owner)
PM menyiapkan worktree lebih dulu. Lalu di terminal:
```
cd ~/Documents/claude-project/ssn-platform/.worktrees/p0
codex --add-dir ~/Documents/claude-project/ssn-platform/.git
```
`--add-dir` perlu supaya Codex bisa commit (catatan git worktree ada di folder utama). Codex akan minta izin untuk perintah yang butuh internet (`pnpm install`, `git push`, unduhan Docker Supabase): setujui perintah itu saja.
Kalimat pertama ke Codex: `Kerjakan docs/brief/P0-kerangka-dan-opsi-gaya.md sesuai AGENTS.md. Tulis pemahaman dan pertanyaanmu dulu.`
