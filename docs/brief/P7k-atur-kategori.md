# P7k · Atur kategori Bahan Baku (data asli)

> Brief PM, 28 Nov 2026. Keputusan owner PRD 173. Agent: C#3, cabang `codex/p7k` dari `origin/main` terbaru, worktree `.worktrees/p5`.

## Acuan
- Mockup: `docs/modul/produksi-ck/referensi-owner-p8r-b/mockup-ringkasan-kategori.html` bagian "Nomor 3" (layar 1–5).
- Tabel yang sudah ada: `ck.kategori(id, nama, jenis)` dengan nama unik tanpa beda huruf besar/kecil; dirujuk `ck.bahan.kategori_id` dan `ck.produk.kategori_id`.

## Lingkup
1. **Migrasi baru** (`supabase/migrations/2026112900xxxx_ck_atur_kategori.sql`). Semua RPC memakai `ck.periksa_akses()` seperti `ck_simpan_bahan`:
   - `ck_kategori_daftar(jenis)` mengembalikan id, nama, dan **dipakai**. Dipakai = jumlah bahan/produk yang merujuk, termasuk yang nonaktif atau terhapus.
   - `ck_kategori_tambah(nama, jenis)` menolak nama kembar dengan pesan jelas. Nama maks 30 karakter.
   - `ck_kategori_ubah(id, nama)`: nama baru langsung berlaku di semua pemakai, karena relasinya lewat id.
   - `ck_kategori_hapus(id)` **ditolak bila dipakai > 0**, dengan pesan "Dipakai N bahan. Pindahkan dulu ke kategori lain."
   - Isian lama `kategori_baru` di `ck_simpan_bahan` tetap jalan, supaya impor tidak rusak.
2. **Komponen bersama** `apps/web/app/central-kitchen/_bersama/atur-kategori.tsx` (izin khusus `_bersama`).
   - Popup sesuai mockup:
     - kotak nama + tombol "Tambah";
     - tabel Nama kategori · Dipakai · Aksi, dengan ikon pensil dan sampah (U17);
     - ubah nama langsung di baris;
     - ikon hapus pudar + keterangan bila masih dipakai;
     - konfirmasi hapus bila tidak dipakai;
     - tombol Selesai.
   - Komponen hanya menerima data dan fungsi (tanpa panggilan Supabase di dalamnya), supaya bisa dipakai juga oleh Acuan Produksi.
3. **Form Bahan Baku** (`bahan-baku/form.tsx`): pilihan "+ Kategori baru" diganti "Atur kategori…" di paling bawah daftar, yang membuka popup di atas. Setelah popup ditutup, daftar kategori di form diperbarui.

## Tes
- **SQL**: hapus kategori yang dipakai ditolak; hapus yang tidak dipakai berhasil; ubah nama tercermin di bahan; nama kembar ditolak.
- **Playwright** (chromium 360 dan 1280): buka Atur kategori, tambah, ubah nama, hapus yang tidak dipakai, coba hapus yang dipakai (ikon nonaktif, keterangan tampil); axe lolos.

## Kriteria selesai
`pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. Tes baru lolos. `DEV-P7k.md` dan `QA-P7k.md` berisi tangkapan 360 dan 1280. Push cabang, laporan singkat, berhenti. CI cabang dijalankan PM setelah owner OK.

## Di luar lingkup
Kategori Produk asli (menunggu integrasi fase 2). Prototipe Acuan Produksi memakai komponen sendiri dengan data contoh (C#1).
