# Brief P0b — 3 alternatif design system dari template nyata

> Dari PM, 26 Nov 2026. Untuk Codex (desainer + developer + QA), **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p0b` (dibuat dari `codex/p0` commit `3bbaa3a`). Worktree: `.worktrees/p0b`.

## Latar
Kerangka P0 (monorepo, CI, Supabase lokal, `packages/domain`, `packages/db`) sudah lolos tinjauan PM dan **tetap dipakai**. Yang ditolak owner adalah tampilannya: opsi A–E di `/gaya` dinilai "AI slop" karena gayanya dikarang dari kata sifat dan CSS buatan sendiri (kotak ikon berwarna di tiap kartu, judul serif, latar krem, grafik bergradasi).

Prinsip P0b: **salin, jangan mendesain.** Tiap alternatif mengikuti satu template open source yang sudah jadi, selengkap dan semirip mungkin. Kamu hanya mengganti teks, kolom, dan data ke istilah CK.

## Tiga alternatif (sumber wajib)
| Opsi | Sumber | Demo | Lisensi |
|------|--------|------|---------|
| A | `satnaing/shadcn-admin` (Vite) | https://shadcn-admin.netlify.app/ | MIT |
| B | `Kiranism/next-shadcn-dashboard-starter` (Next.js 16) | https://dub.sh/shadcn-dashboard | MIT |
| C | shadcn/ui resmi: blok `dashboard-01` + contoh `tasks` | https://ui.shadcn.com/blocks · https://ui.shadcn.com/examples/tasks | MIT |

Catat commit SHA sumber yang kamu salin di `DEV.md`. Simpan berkas lisensi tiap sumber di repo.

## Lingkup
1. Hapus opsi A–E lama, `apps/web/app/gaya/preview.css`, dan eksperimen `/gaya/stok/`. Kerangka dan tes yang masih relevan tetap.
2. Rute: `/gaya/` (halaman pilihan berisi 3 tautan + tangkapan kecil), `/gaya/a/`, `/gaya/b/`, `/gaya/c/`. Tiap opsi punya kerangka navigasinya sendiri **persis seperti template** (sidebar, header, versi HP).
3. Di tiap opsi, tiga layar dengan **data contoh yang sama** (satu berkas data bersama, istilah dari PRD bagian 2.3 dan Lampiran C):
   - **Beranda CK**: salin halaman dashboard template (kartu angka + grafik + daftar/tabel ringkas). Isi: nilai stok, bahan di bawah minimum, PO terbuka, faktur bulan ini, pembelian 30 hari.
   - **Daftar Stok**: salin halaman tabel data template (toolbar cari + filter, tabel, pagination, menu aksi baris). Kolom: nama bahan, kategori, stok, satuan, harga modal, status.
   - **Form Faktur Pembelian**: template tidak punya form faktur; susun **hanya** dari komponen form dan pola halaman form milik template itu sendiri (sebut berkas acuannya). Isi: supplier, tanggal, nomor; baris barang (bahan, jumlah, satuan, harga, subtotal; tambah/hapus); total; simpan draf, simpan final dengan konfirmasi (simulasi di layar).
4. Kode tiap opsi boleh terpisah per folder (mis. `apps/web/app/gaya/a/`). Setelah owner memilih, opsi pemenang dipindah ke `packages/ui` di P1, opsi lain dihapus.
5. Sumber Vite (opsi A): salin komponen dan halaman, ganti router-nya dengan `next/link`. Jangan menambah TanStack Router. Tetap ekspor statis (tanpa fitur server Next.js).
6. Bagian template di luar 3 layar (login, chat, billing, pengaturan, dsb.) tidak disalin. Mode gelap dimatikan.

## Aturan anti-slop (diperiksa PM)
- Tiap berkas layar diawali komentar satu baris: sumber + jalur berkas asal. `DEV.md` memuat tabel **layar → berkas sumber** per opsi.
- Warna, font, radius, bayangan, ukuran = **bawaan template**. Dilarang mengarang palet, font, atau hiasan baru.
- Dilarang membuat berkas CSS sendiri di luar token tema bawaan template.
- Dilarang menambah elemen yang tidak ada di template: kotak ikon berwarna, gradasi, judul serif, emoji, pita/badge hiasan, ilustrasi.
- Boleh menyimpang dari template hanya untuk: bahasa Indonesia, istilah CK, format Rupiah/angka bertitik (`packages/domain`), dan memperbaiki luapan di 360 px. Tiap penyimpangan dicatat di `DEV.md` beserta alasannya.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos; hasil build statis, ketiga opsi bisa dibuka dari hasil build.
- [ ] Tiga opsi × tiga layar tampil di 360 px dan 1280 px tanpa luapan mendatar (kecuali pembungkus gulir yang disengaja).
- [ ] **Bukti kemiripan**: untuk tiap opsi, tangkapan 1280 px demo asli (dashboard dan tabel) berdampingan dengan hasil SSN. Simpan di `docs/modul/produksi-ck/qa-screenshot/p0b/`.
- [ ] Tangkapan 360 px dan 1280 px per opsi per layar di folder yang sama.
- [ ] Playwright di CI menjalankan Chromium **dan WebKit** (360 px), termasuk alur cari/filter stok dan tambah/hapus baris + simpan final faktur.
- [ ] Kontras teks lolos pemeriksaan axe.
- [ ] Tidak ada kunci, email, atau data pribadi di repo. Berkas lisensi sumber tersimpan.
- [ ] `DEV.md` (versi alat baru, SHA sumber, tabel layar → sumber, daftar penyimpangan) dan `QA.md` (kriteria → bukti, yang tidak teruji) diperbarui untuk P0b.
- [ ] CI hijau di `codex/p0b`.

## Di luar lingkup
Login Google, tabel database CK, Cloudflare, Prod, menu CK sungguhan, mode gelap.

## Cara menjalankan Codex (untuk owner)
PM sudah menyiapkan worktree. Buka **chat Codex baru**:
```
cd ~/Documents/claude-project/ssn-platform/.worktrees/p0b
codex --add-dir ~/Documents/claude-project/ssn-platform/.git
```
Setujui hanya perintah yang butuh internet (`pnpm install`, `git clone`/unduh template, buka demo untuk tangkapan, `git push`, `gh run`).
Kalimat pertama ke Codex: `Kerjakan docs/brief/P0b-tiga-alternatif-dari-template.md sesuai AGENTS.md. Tulis pemahaman dan pertanyaanmu dulu, lalu tunggu jawaban sebelum mengubah berkas.`
