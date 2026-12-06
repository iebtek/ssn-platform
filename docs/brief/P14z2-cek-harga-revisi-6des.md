# P14z2: Cek harga revisi uji 6 Des — animasi baca AI, kata baru, perbedaan nota vs PO, barang di luar PO, pilihan Nota supplier, aturan Batal

> Dibuat PM 6 Des 2026 dari uji owner di Staging (grilling 6 Des, mockup v3 ACC owner 1 A). Hanya ke Staging. Cabang `codex/p14z2` dari `origin/main` (P14y + P14z sudah di `main`).
> **Acuan visual wajib: `docs/modul/finance/referensi-mockup/mockup-cek-harga-v3.html` (layar 1–9).** Buka di browser (Playwright) sebelum mulai dan buat tangkapan banding berdampingan mockup vs aplikasi. Tangkapan owner: `docs/modul/finance/referensi-uji-staging-6des/`. Aturan bisnis: `docs/modul/finance/PRD.md` Q4c, Q7c, Q9b, Q9c, Q9d (6 Des).

## 1. Kata dan ikon (semua layar Cek harga, laptop dan HP)
| Sekarang | Jadi |
|---|---|
| Kolom Harga dipakai | **Penyesuaian Harga** |
| Kolom Jml nota | **Jml di Nota** |
| Kolom Selisih (Rp) | **Selisih dari PO (Rp)** |
| Tombol Setujui harga PO / Setujui harga Faktur | **Pakai Harga PO** / **Pakai Harga Faktur**, ikon dokumen (`FileText`) |
| Tombol Simpan harga | **Pakai Penyesuaian Harga**, ikon centang dalam lingkaran (`CircleCheck`) |
| Siap dibayar: Simpan harga | **Simpan perubahan** (`CircleCheck`) |
| Bilah: Total dipakai | **Total bayar** |
| Petunjuk Alasan | "wajib bila Penyesuaian Harga beda dari harga nota, atau jumlah di nota beda" |

Tambahkan `aksi` baru di `_bersama/tombol-aksi.tsx` bila perlu (mis. `pakai-po` → `FileText`, `setujui` → `CircleCheck`), jangan pakai `simpan` untuk keduanya. Label "Siap dibayar" tetap hijau (owner 10 A).

## 2. Isian Alasan = kotak 3 baris
Alasan di Cek harga dan **Alasan tidak ada nota** di form Faktur memakai `Textarea` 3 baris (pola `_bersama/dialog-konfirmasi.tsx`), lebar penuh, bertanda wajib (*) bila wajib.

## 3. Animasi saat AI membaca nota (layar 1, 1b, 8)
- Tampil di **Cek harga** dan **detail Faktur** selama status `menunggu_baca`: judul "AI sedang membaca nota", 3 langkah (Mengirim N foto nota → Membaca barang, jumlah, dan harga → Mencocokkan dengan PO-…), bilah progres, **perkiraan sisa waktu**.
- Perkiraan = jumlah foto × rata-rata (`selesai_pada − dibuat_pada`) per foto dari 20 baca nota berhasil terakhir di `ck.faktur_baca_nota` (bawaan 10 dtk/foto bila belum ada data). Langkah aktif diperkirakan dari waktu berjalan (tidak perlu status per langkah dari server). Lewat dari 2× perkiraan → kotak kuning "Lebih lama dari biasanya (N detik)" + tombol **Baca ulang**.
- Layar berganti sendiri ke tabel Cek harga / hasil begitu baca selesai (Realtime atau poll ringan 3 dtk, berhenti saat selesai atau layar ditutup).
- Di daftar Faktur status menjadi "Dibaca AI…" dengan ikon berputar. Hormati `prefers-reduced-motion`.
- Tombol bilah dinonaktifkan selama AI membaca.

## 4. Perbedaan nota vs PO di tabel Cek harga (layar 2, 6)
Baris diberi tanda dan warna (kuning = perlu dilihat, merah = harga beda dari PO):
- **Jumlah beda**: tanda "Nota 3 kg · diterima 2,5 kg". Yang dibayar dan masuk stok tetap **jumlah Diterima** (tidak ada kolom penyesuaian jumlah). Alasan wajib.
- **Tidak ada di nota** (barang Faktur tidak ditemukan di nota): tanda "Tidak ada di nota" (beda dari "Tidak terbaca"), Penyesuaian Harga bawaan = harga PO, Faktur Perlu cek harga.
- **Satuan nota beda** (mis. ikat vs kg): tanda "Satuan nota beda (ikat)", Harga nota ditulis per satuan nota, Penyesuaian Harga diketik per satuan PO, Alasan wajib.
- **2 baris di nota** untuk barang yang sama: AI menggabungkan (jumlah dijumlah, harga rata-rata tertimbang), tanda "2 baris di nota, digabung".
- **Keterangan total** di bawah tabel bila Total nota ≠ Total bayar: "Total nota RpX · Total bayar RpY" + kalimat jumlah beda ("Nota menagih 0,5 kg Lengkuas lebih dari yang diterima (Rp9.000)…"). Ongkir/diskon/pajak tidak jadi baris; disesuaikan lewat Penyesuaian Harga.
- Perbarui skema JSON dan prompt `nota-baca` seperlunya (satuan per baris nota, total nota, baris yang tidak cocok ke Faktur), simpan di `hasil`/`kecocokan` apa adanya.

## 5. Barang di nota tapi tidak ada di PO (layar 2, 3, 4; owner 8 B, Q3 A)
- Di bawah tabel: tabel **"Barang di nota, tidak ada di PO ini"** dengan gaya tabel yang sama dengan tabel Cek harga (kepala abu-abu, isi putih, bergaris tepi). Kolom: Barang di nota · Jml di Nota · Harga nota · Bahan Baku · Aksi.
- Barang yang cocok dengan **PO lain yang masih terbuka dari supplier yang sama**: tanda "Ada di PO-…", tanpa tombol (dibayar lewat Faktur PO itu).
- Lainnya: pilih **Bahan Baku** (daftar bahan; AI menyarankan nama yang mirip; bila belum terdaftar, tautan ke tambah Bahan Baku) lalu **+ Tambahkan** (Owner, Manager, Purchasing). Baris masuk tabel Faktur bertanda "Di luar PO · menunggu konfirmasi Inventory", Diterima "—", Harga PO "—", Penyesuaian Harga bawaan = harga nota. Alasan wajib.
- **Inventory konfirmasi** (layar 4, kartu di detail Faktur, HP dan laptop): isi Jumlah diterima → **Konfirmasi** (baru masuk stok, harga modal dihitung, ikut dibayar) atau **Tidak diterima** (baris dihapus dari Faktur, Purchasing diberi tahu lewat notifikasi yang ada bila ada; bila belum ada, cukup tampil di Cek harga).
- Faktur tetap Perlu cek harga sampai semua baris luar PO dikonfirmasi/ditolak; setelah itu status mengikuti keputusan harga Purchasing yang sudah disimpan.
- Domain `packages/domain/src/purchase.ts` saat ini menolak baris yang tidak ada di PO: buat pengecualian khusus baris `sumber = 'luar_po'`. Server menegakkan izin (tambah: Owner/Manager/Purchasing; konfirmasi: Inventory, Owner, Manager) dan mencatat siapa/kapan.

## 6. Pilihan Nota supplier di form Faktur (layar 7)
- Ganti tombol Ada nota / Tidak ada nota dengan **dua tombol pilihan ringkas berbulatan radio** (ikon nota / keranjang), terpilih = garis + latar warna utama tipis. Bawaan **Ada nota**. Satu baris petunjuk di bawah.
- Isian dikumpulkan dalam **satu panel abu-abu** di bawahnya: Tidak ada nota → Alasan (kotak 3 baris, wajib) dan Foto barang diterima (wajib) sejajar dan sama tinggi; Ada nota → Foto nota. Pakai `role="radiogroup"`/`radio`.

## 7. Daftar Faktur (layar 8)
Hapus kartu **Tanpa nota · <bulan>** (`kartu-pemeriksaan.tsx` ±baris 114) beserta data/RPC yang hanya dipakai kartu itu. Label dan filter **Tanpa nota** tetap.

## 8. Aturan tombol Batal di mode ubah (layar 9, semua modul)
- Aturan: tiap layar detail yang sedang diubah punya **Batal** di bilah bawah (urutan [Hapus/Void] · Batal · [Simpan Draf] · Simpan), tombol biasa dengan ikon **✕** (`X`, isi `ikonAksi.batal` yang sekarang `null`). Batal kembali ke **tampilan detail** (baca saja); layar tanpa tampilan detail (Bahan Baku, Supplier, Pembeli) kembali ke daftar. Bila ada isian berubah, tanya dulu **"Buang perubahan?"** (Lanjut mengubah / Buang); tanpa perubahan langsung keluar. Pola acuan: Stok Opname (`stok-opname/isian-stok.tsx` ±295, `layar.tsx` ±574).
- Perbaiki:
  - **Acuan Produksi** mode Ubah (`acuan-produksi/page.tsx` ±262–270): tambah Batal.
  - **Data Karyawan** detail HRD (`head-office/data-karyawan/detail.tsx` ±145): Batal muncul setelah ada isian berubah, mengembalikan nilai tersimpan.
  - **Cek harga** status Perlu cek harga (`layar-cek-harga.tsx` ±239): tambah Batal → kembali ke detail Faktur.
  - **Acuan Packing** mode Ubah (`acuan-packing/page.tsx` ±197): Batal kembali ke detail, bukan ke daftar.
  - Data Karyawan **Kirim ulang** (`detail.tsx` ±126) memakai `aksi: "ubah"` (ikon pensil): ganti ke aksi/ikon kirim.
- Tulis aturan ini di `AGENTS.md` (dekat aturan Bilah aksi P14t) dan tambah bagian **"Tombol bawah"** di halaman design system `/gaya` (`apps/web/app/gaya/`): contoh bilah mode ubah, daftar `aksi` + ikonnya, dan aturan Batal.
- **Tes penjaga** Playwright: untuk tiap layar ber-mode ubah yang memakai `BilahAksi`, tombol Batal ada dan berikon; urutan tombol sesuai aturan (perluas `tests/p12h-tombol-aksi.spec.ts` bila cocok).

## 9. Pencocokan nota ke Faktur oleh AI, bukan nama persis (tambahan 6 Des, temuan FP-20261206-002)
- **Temuan**: nota cetak jelas ("Telur Ayam 10 kg 25.200") terbaca AI dengan baik (log `nota_baca` penyebab `berhasil`, 69 token keluaran), tetapi `cocokkanNota` (`packages/domain/src/nota.ts`) mencocokkan dengan **nama + satuan persis** sehingga "Telur Ayam"/kg tidak cocok dengan "CK-Telur Ayam"/pcs → baris "Tidak terbaca" dan layar menulis "Nota belum terbaca." Ini akan terjadi di hampir semua nota asli (nama Bahan Baku berawalan "CK-", nama supplier beda).
- **Perbaikan**: kirim daftar baris Faktur (id, nama, satuan, jumlah) ke AI di `nota-baca`, minta AI mengembalikan untuk tiap baris nota `faktur_baris_id` yang cocok (atau null), satuan cetak apa adanya, dan tanda bila satuan beda. Server tetap memeriksa id yang dikembalikan memang milik Faktur itu. Pencocokan persis lama tetap dipakai sebagai cadangan (mode contoh, AI tidak mengisi id). Baris nota tanpa pasangan → tabel "Barang di nota, tidak ada di PO ini" (bagian 5); baris Faktur tanpa pasangan → "Tidak ada di nota" (bagian 4).
- **Pesan layar**: bila AI berhasil membaca tetapi ada baris yang tidak cocok, jangan tulis "Nota belum terbaca". Tulis mis. "Nota terbaca. N barang belum cocok dengan Faktur, cek manual." "Nota belum terbaca" hanya untuk penyebab gagal baca (kode P14y).
- Uji: nota tiruan dengan nama berbeda awalan/ejaan ("Telur Ayam" vs "CK-Telur Ayam") dan satuan beda (kg vs pcs) cocok ke baris yang benar dan bertanda satuan beda; id palsu dari AI ditolak server.

## Uji
- Domain/unit: perkiraan waktu baca (rata-rata per foto, bawaan, ambang 2×), penanda baris (jumlah beda, tidak ada di nota, satuan beda, gabung 2 baris), aturan Alasan wajib baru, pengecualian baris luar PO.
- SQL: tambah baris luar PO (izin per peran, tolak barang yang ada di PO terbuka lain dari supplier sama), konfirmasi/tolak Inventory (stok masuk hanya saat konfirmasi, harga modal diputar ulang), status Faktur tertahan Perlu cek harga sampai semua dikonfirmasi, RPC kartu Tanpa nota hilang.
- Playwright Chromium 360/1280 + WebKit 360 (1 worker): animasi baca lalu berganti ke tabel (AI mode contoh), lebih lama → Baca ulang, kata/ikon baru, tanda perbedaan, tambah barang luar PO → konfirmasi Inventory → Siap dibayar, pilihan Nota supplier + panel, kartu Tanpa nota tidak ada, tes penjaga Batal + bilah.
- Tangkapan banding mockup vs aplikasi layar 1–9 (1280, plus 360 untuk layar 1b, 4, 6, 7) → `docs/modul/finance/qa-screenshot/p14z2/`.

## Revisi setelah simpan, disetujui Owner 6 Des

Acuan HP dan laptop adalah `docs/modul/finance/referensi-mockup/mockup-cek-harga-setelah-simpan.html`. Cabang revisi `codex/p14z2-setelah-simpan`, dari `main` yang sudah memuat P14z2. Perubahan ini menyentuh pesan dan bilah tindakan di Cek harga. P14z3 menangani konversi satuan dan kolom harga.

- Sesudah simpan berhasil dan Faktur menjadi Siap dibayar, tetap tampilkan tabel dan Total bayar, satu pesan sukses, serta tombol utama **Lihat Faktur** yang membuka detail Faktur yang sama. Status pesan harus mengikuti hasil simpan sebenarnya, termasuk saat masih menunggu konfirmasi Inventory.
- Saat harga atau Alasan diedit lagi, sembunyikan pesan sukses lama dan tampilkan **Batal** serta **Simpan perubahan**. Pertahankan perlindungan perubahan belum tersimpan. Sesudah batal dikonfirmasi, pulihkan nilai tersimpan. Sesudah simpan ulang berhasil, tampilkan satu pesan dan **Lihat Faktur**. Pertahankan validasi, akses per peran, dan tindakan alur Perlu cek harga.
- Uji urutan simpan → lihat detail Faktur yang sama, serta ubah → batal dan ubah → simpan ulang di HP dan laptop. Periksa total bayar, jumlah pesan sukses, dan tombol. Sertakan tangkapan banding dengan pratinjau dan hasil uji di DEV/QA P14z2. Untuk revisi ini, commit dan push cabang `codex/p14z2-setelah-simpan`.

## Kriteria selesai
Semua uji lulus, typecheck/lint/build, `docs/modul/finance/DEV-P14z2.md` + `QA-P14z2.md`. Commit, push `codex/p14z2`, lapor singkat, berhenti.
