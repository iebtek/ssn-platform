# P40 — Tes ujung ke ujung: Kompensasi sampai tercatat di Wallet

> Owner ACC 10 Des 2026 ("1a buat test end to end"). Tugas teknis: hanya tes, tidak mengubah aplikasi. Agent C#2, cabang `codex/p40` dari `main` (sudah memuat P36 dan P37).

**Tujuan:** kiriman Kompensasi ke Wallet menyangkut uang. Sekarang bagian-bagiannya hanya dites terpisah: RPC/SQL di `supabase/tests/p37_wallet.test.sql`, pekerja `kerjakanWallet` dengan Wallet tiruan di `tests/p37-wallet.spec.ts`, dan layar dengan respons tiruan. Belum ada satu tes yang membuktikan seluruh rangkaian tersambung, padahal sambungan antarbagian itulah yang paling mungkin putus diam-diam saat modul lain berubah.

## Lingkup

Satu alur di database lokal CI yang nyata, tanpa mencegat RPC aplikasi:

1. Crew mengajukan Kompensasi lewat layar (`apps/web/app/outlet/kompensasi`, `pengajuan-saya`).
2. Pengajuan disetujui dan bukti TF dicatat sesuai alur P37 (`head-office/kompensasi`, `verifikasi-pengajuan`) dengan peran yang berwenang menurut PRD-M2.
3. Kompensasi masuk antrean kiriman Wallet di database.
4. Pekerja `wallet-kirim` mengambil antrean itu dan mengirim ke **Wallet tiruan** (`scripts/finance/wallet-tiruan.mjs`), bukan Wallet asli.
5. Cek akhir:
   - Wallet tiruan menerima **tepat satu** record dengan akun outlet sesuai pemetaan, kategori induk **Beban Karyawan**, nominal negatif sesuai pengajuan (awal Rp40.000), dan catatan memuat nomor pengajuan.
   - Status di database dan di layar Kompensasi menunjukkan sudah tercatat.
   - Menjalankan pekerja sekali lagi **tidak** membuat record kedua.
6. Satu jalur gagal: Wallet tiruan menolak atau putus, lalu status di layar menampilkan galat atau menunggu sesuai DEV-P37, dan coba lagi tidak menggandakan record.

Pakai pola yang sudah ada: `tests/p14c-3-kirim-wallet.spec.ts` (handler Edge dengan `Deno` tiruan), `tests/p37-wallet.spec.ts`, fixture login peran di `tests/`. Jalankan cukup di satu profil (`chromium-360`) bila alurnya tidak bergantung ukuran layar, supaya CI tidak bertambah lama. Target tambahan waktu CI di bawah 1 menit.

## Batas berkas

- Boleh: `tests/`, `scripts/finance/` (tiruan atau pembantu tes), `supabase/tests/`, `docs/modul/hrd/DEV-P40.md`, `docs/modul/hrd/QA-P40.md`.
- **Tidak boleh**: `apps/`, `supabase/migrations/`, `supabase/functions/`, `packages/`. Bila tes menemukan bug aplikasi, jangan diperbaiki. Laporkan dengan baris pertama **TANYA** beserta bukti (langkah, hasil, yang diharapkan), lalu tandai tes itu `test.fixme` dengan alasan.
- Tidak memakai Wallet asli, kunci asli, atau data pribadi.

## Kriteria selesai

- Tes baru lulus 3 kali berturut-turut di lokal, dan tidak ada tes lain yang ikut berubah perilakunya.
- `pnpm` lint, typecheck, unit, dan tes SQL lulus.
- DEV-P40 mencatat rangkaian yang dibuktikan, cara menjalankan, dan durasinya.
- Satu commit per butir, push `codex/p40` (`git push -u origin codex/p40`).
- Laporan akhir: baris pertama SELESAI/TANYA/TERHALANG, commit, tes yang dijalankan.
