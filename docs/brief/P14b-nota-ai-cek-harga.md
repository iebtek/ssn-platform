# P14b: foto nota + AI baca harga + cek harga (v1.2 tahap 2)

> Dibuat PM 4 Des 2026. Dasar: `docs/modul/finance/PRD.md` bagian 2, 3, 4 (M1–M3), 5.1, 5.2, 5.6, 6, 7 (ACC owner 3 Des) dan P14a (peran Purchasing, sudah di `main`). **Hanya ke Staging; Prod tidak tersentuh.** Tahap berikut: P14c (Finance, termin, jatuh tempo, pembayaran, Wallet).
> Acuan tampilan 100%: `docs/modul/finance/referensi-mockup/mockup-finance.html` layar **0, 1, 2, 3d (DIPILIH OWNER), 4, 5**. Layar 3b/3c tidak dipakai (opsi yang ditolak). Kolom/teks "Jatuh tempo" dan "Tunai" di layar 1–2 **belum** dibuat (P14c).
> Kebijakan data (T3 PRD, dicek PM 4 Des): Ketentuan Komersial Anthropic melarang pelatihan model dengan isi API; isi API dihapus otomatis dalam 30 hari.

## Tujuan
Inventory memotret nota supplier saat membuat Faktur. AI membaca harga dan jumlah tiap baris. Faktur yang cocok langsung **Siap dibayar**; yang beda masuk kartu **Perlu cek harga** untuk Purchasing (Setujui / Ubah harga). Harga modal mengikuti harga yang disetujui.

## Lingkup

### 1. Foto nota
- Bucket privat baru `ck-nota` (pola `ck-terbuang-foto`: kompres di peramban, batas ukuran, RLS sesuai peran yang boleh membuat/melihat Faktur).
- Faktur maks **5 foto** (PRD 5.6). Kamera HP atau pilih berkas. **Wajib minimal 1 foto sebelum Final**, ditegakkan di server (RPC Final menolak dengan pesan Indonesia), bukan hanya tombol.
- Faktur Final yang sudah ada sebelum migrasi ini: status pembayaran **Siap dibayar** dengan tanda "tanpa nota" (data lama, tidak diminta foto).

### 2. Status pembayaran Faktur (PRD bagian 3)
- Kolom baru `status_bayar` di Faktur: `menunggu_baca`, `perlu_cek`, `siap_bayar` (nilai `lunas` disiapkan untuk P14c, belum dipakai). Terpisah dari status stok; stok tetap masuk saat Final seperti sekarang.
- Void Faktur tetap seperti sekarang untuk semua status pembayaran di tahap ini.

### 3. AI baca nota
- **Edge Function Supabase** memanggil Claude **Haiku 5.5** (`claude-haiku-5-5`) dengan gambar nota, keluaran JSON terstruktur per baris: nama barang, jumlah, satuan, harga satuan, subtotal, plus total nota dan tingkat yakin.
- Kunci API dibaca dari rahasia server `ANTHROPIC_API_KEY`. **Owner yang memasang kunci**; agent tidak meminta, menulis, atau mencatat kunci. Kunci tidak pernah tampil di aplikasi atau log.
- **Mode contoh** (wajib untuk lokal dan CI, dipakai bila kunci tidak ada): fungsi mengembalikan hasil tetap dari berkas contoh di repo, supaya tes tidak memanggil API sungguhan dan tidak berbiaya.
- **Faktur dari PO**: dibaca **setelah Final** di belakang layar (status `menunggu_baca`). Bila gagal (kunci tidak ada, API sibuk, foto buram), Faktur masuk **Perlu cek harga** dengan alasan "Nota belum terbaca", dan Purchasing punya tombol **Baca ulang**.
- **Faktur tanpa PO**: dibaca **saat foto diunggah di form**. Kolom harga terisi dengan tanda "dari nota". Baris yang tidak terbaca dibiarkan kosong dan bisa diisi manual (layar 2 kanan).
- Hasil AI disimpan apa adanya di tabel terpisah (`ck.faktur_baca_nota`: baris, waktu, model), tidak menimpa harga Faktur.
- Beberapa foto = satu nota yang dijumlahkan. Barang nota yang bukan milik PO ini diabaikan, bukan "tidak terbaca" (PRD 5.6).

### 4. Pencocokan (fungsi domain)
- Mencocokkan baris nota ke baris Faktur (nama barang + satuan) dan menentukan status ditulis sebagai **fungsi murni di `packages/domain`** dengan tes contoh angka. AI hanya membaca; keputusan cocok/beda ada di fungsi ini.
- Masuk **Perlu cek harga** bila: harga nota ≠ harga Faktur (selisih berapa pun), jumlah nota ≠ jumlah diterima, atau ada baris Faktur yang tidak cocok/tidak terbaca. Selain itu **Siap dibayar**.
- Jumlah nota hanya informasi; stok tetap mengikuti jumlah diterima.

### 5. Kartu dua tab di Faktur Pembelian (layar 3d)
- Satu kartu: tab **PO belum difakturkan** (yang sudah ada) lalu tab **Perlu cek harga**. Angka besar + segmen: **Lama** (> 2 hari, merah), **Harga beda**, **Tidak terbaca**. Lencana jumlah di tiap tab. Tab terakhir dan buka/tutup diingat per perangkat.
- Inventory tidak punya tab Perlu cek harga → kartu biasa tanpa tab seperti sekarang.
- Tabel daftar Faktur: kolom **Pembayaran** sesudah Status + filter **Pembayaran** di BilahFilter (PRD 5.6). Kolom Jatuh tempo menunggu P14c.

### 6. Layar Cek harga (layar 4 laptop, 5 HP)
- Foto nota bisa diperbesar (laptop di samping tabel; HP di atas). Tabel: Barang · Diterima · Jml nota · Harga PO/Faktur · Harga nota · Selisih %. Baris beda ditandai.
- **Setujui**: harga Faktur tetap → Siap dibayar.
- **Ubah harga**: harga benar per baris (bawaan = harga nota), **alasan wajib** bila berbeda dari harga nota → Siap dibayar.
- Hak: Owner, Manager, Purchasing (pakai pemeriksa peran P14a), ditegakkan di RPC. Inventory tidak melihat tab, tombol, maupun rute ini.
- Riwayat keputusan di `ck.faktur_cek_harga` (siapa, kapan, keputusan, alasan, harga lama → baru per baris).
- Bilah bawah HP **wajib memakai `BilahAksi`** (P14t; aturan di `AGENTS.md`).

### 7. Harga modal
- Ubah harga menghitung ulang harga modal **memakai putar ulang mutasi yang sudah ada** (keputusan CK 124, sama seperti Void/Faktur mundur). Riwayat Harga Beli mencatat harga baru. HPP yang sudah dibekukan tidak berubah.

## Wilayah berkas
`supabase/migrations/` (migrasi baru), `supabase/functions/` (fungsi baca nota + berkas contoh), RPC Faktur yang terdampak, `packages/domain` (pencocokan), `apps/web/app/central-kitchen/faktur-pembelian/` dan form Faktur, tes `supabase/tests/p14b_*.test.sql`, `tests/p14b-*.spec.ts`, `docs/modul/finance/DEV-P14b.md`, `QA-P14b.md`.

**Cabang**: `codex/p14b` dari `main` terbaru. P14t (komponen `BilahAksi`) sedang menunggu CI; bila belum ada di `main` saat mulai, rebase ke `main` setelah P14t digabung, sebelum push akhir.

## Uji
- **SQL** `p14b_nota_cek_harga.test.sql`: Final tanpa foto ditolak; matriks peran × aksi (Setujui, Ubah harga, Baca ulang) untuk owner, manager, purchasing, inventory; perpindahan status; ubah harga menghitung ulang harga modal dengan contoh angka (kencur PO Rp40.000 → nota Rp45.000); alasan wajib saat beda dari nota.
- **Domain**: tes pencocokan (cocok semua, harga beda, jumlah beda, baris tidak terbaca, barang PO lain di nota yang sama diabaikan, beberapa foto dijumlahkan).
- **Playwright** Chromium 360/1280 + WebKit 360, AI mode contoh: Inventory Faktur dari PO dengan foto → Final → Perlu cek harga; Purchasing membuka tab, Ubah harga dengan alasan → Siap dibayar; Faktur cocok langsung Siap dibayar; Faktur tanpa PO terisi "dari nota"; Inventory tidak melihat tab dan rute Cek harga.
- Regresi semua spes Faktur, PO, Bahan Baku, Stok, P14a, P14t.
- Tangkapan layar 360 dan 1280 tiap layar mockup → `docs/modul/finance/qa-screenshot/p14b/`, bersebelahan dengan bagian mockup yang sama.

## Kriteria selesai
Semua uji lulus, full `supabase test db` lulus, typecheck/lint/build, `DEV-P14b.md` (+ cara owner memasang kunci di Staging langkah demi langkah tanpa menyebut nilai kunci, + "Sisa untuk PM") dan `QA-P14b.md`. Commit, push `codex/p14b`, lapor singkat, berhenti.
