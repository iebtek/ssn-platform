# P14c-3: Kirim pembayaran ke Wallet (BudgetBakers) + Coba lagi, diuji dengan Wallet tiruan

> Dibuat PM 7 Des 2026, ACC Owner (1 A). Hanya ke Staging. Cabang `codex/p14c-3` dari `origin/codex/p14c-2` (sudah memuat P14c-1 dan P14c-2). Bila P14c-1/P14c-2 sudah di `main` saat kamu mulai, rebase ke `origin/main`.
> **Aturan bisnis: `docs/modul/finance/PRD.md` bagian 5.5, "Penyesuaian Wallet dari data nyata (7 Des)", dan "Keputusan owner 7 Des".** Tampilan status Wallet sudah ada di mockup v5 (layar 6, 11, 13); jangan buat gaya baru.

## 1. Pengiriman di server
- Edge Function baru `wallet-kirim` (ikuti pola `supabase/functions/nota-baca`: mode `contoh` vs nyata lewat variabel lingkungan, mis. `WALLET_MODE=tiruan|nyata`). Token dibaca dari Vault (`fin.pengaturan_wallet.token_id`) hanya di server; tidak pernah dikirim ke browser, log, respons, atau tangkapan.
- Dipicu setelah pembayaran disimpan (`fin.pembayaran` status `belum_tercatat`) dan saat token baru disimpan Owner (semua yang tertunda dikirim otomatis, urut tanggal bayar).
- **Satu transaksi pengeluaran per pembayaran** ke `POST https://rest.budgetbakers.com/wallet/v1/api/records` (pastikan jalur dan nama field dari dokumentasi resmi BudgetBakers REST API; catat sumbernya di DEV):
  - akun = akun yang dipilih Finance (id akun Wallet dari `fin.wallet_akun_diizinkan`);
  - jumlah = total pembayaran, negatif (pengeluaran), IDR;
  - waktu = tanggal + jam bayar (WIB, dikirim sebagai waktu UTC yang benar);
  - **jenis pembayaran selalu Transfer** untuk Tunai, Transfer, dan QRIS (Owner 7 Des); tipe akun kartu kredit tidak mengubah apa pun;
  - kategori = `ck.supplier.kategori_wallet` (cari id kategori di Wallet menurut nama; bila tidak ditemukan → status Gagal dengan pesan jelas "Kategori … tidak ada di Wallet", jangan membuat kategori);
  - **tanpa label dan tanpa penerima**;
  - catatan = gaya sekarang dari baris Faktur: "Ayam 25kg @50rb; Telur 10kg @30rb · CV Sumber Pangan · FP-…, FP-…" (format rupiah ringkas "@15,5rb").
- **Tidak dobel**: simpan id transaksi Wallet di `fin.pembayaran`; jangan kirim bila id sudah ada. Kunci baris saat mengirim supaya dua pemicu bersamaan tidak mengirim dua kali.
- Status: `belum_tercatat` → `tercatat` (id tersimpan) atau `gagal` (pesan singkat tanpa token). Gagal sementara (429, 5xx, waktu habis) dicoba ulang otomatis dengan jeda bertahap (maks 3 kali); 401/403 → sambungan **Terputus** (penanda di `fin.pengaturan_wallet` + waktu sejak), semua kiriman berhenti sampai token baru. Hormati batas 450 permintaan/jam (baca header `RateLimit-Remaining`).

## 2. Layar
- Laporan Pembayaran (layar 11): tombol **Coba lagi** aktif untuk baris Gagal (Owner, Manager, Finance; Purchasing tidak). Status Tercatat/Gagal/Belum tercatat sesuai mockup.
- Detail Faktur Lunas (layar 6): status Wallet mengikuti data.
- Pembayaran Supplier dan Pengaturan Wallet: kotak kuning "Sambungan Wallet terputus sejak …" saat Terputus; status Tersambung/Belum tersambung/Terputus di layar 13.

## 3. Wallet tiruan
- Server tiruan untuk lokal dan CI (bukan Wallet asli): menjawab daftar akun, kategori, dan pembuatan record; bisa diatur untuk berhasil, 429, 500, waktu habis, 401. Simpan isi kiriman yang diterima supaya tes bisa memeriksa field satu per satu.
- Daftar akun dan kategori tiruan memakai nama contoh (Kasir, Akun B, Akun C; "Bahan Pasar dan Bahan"). Tidak ada nama orang, token asli, atau rekening.
- **Agent tidak memanggil Wallet asli sama sekali.** Mode `nyata` hanya diaktifkan PM untuk tes satu transaksi "TES" setelah cabang ini selesai.

## 4. Kriteria selesai
- Tes (tiruan): isi kiriman sesuai bagian 1 (jenis Transfer, kategori dari Supplier, tanpa label/penerima, catatan, waktu, jumlah negatif); kirim ulang tidak dobel; dua pemicu bersamaan → satu record; 429/500 → coba ulang lalu Gagal; 401 → Terputus lalu token baru → semua tertunda terkirim; Coba lagi per peran; token tidak muncul di respons/log.
- Tes otomatis ramping; `pnpm` typecheck, lint, test, build, SQL, dan Playwright lulus.
- Tulis `docs/modul/finance/DEV-P14c-3.md` (termasuk sumber dokumentasi API dan langkah PM untuk mengaktifkan mode nyata di Staging) dan `QA-P14c-3.md`.

## 5. Bukan lingkup
Pemasukan outlet, transfer antar akun, pelunasan kartu kredit, membuat kategori atau label di Wallet, mengubah tampilan di luar status Wallet.
