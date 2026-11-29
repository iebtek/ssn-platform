# P8h — Filter berikon sisa menu, kop Snara Food di semua cetak, Kirim ke WA Rencana, tes stabil

> Dibuat PM 29 Nov 2026 (owner 1 A). Lanjutan P8g setelah p8e1/p8g1/p8g2/p8g3 digabung ke `main`.
> Acuan tampilan: `docs/modul/produksi-ck/referensi-owner-p8g/mockup-filter-cetak-wa.html` (layar 1 filter, 2b cetak Rencana, 3–5 Kirim ke WA) dan PRD 190–193. Tampilan = 100% mockup.
> Tiga agent jalan paralel, wilayah berkas terpisah. Semua cabang dari `origin/main` terbaru.

## C#1 — P8h1 Filter Status berikon di Penjualan, Pembeli, Acuan + kop di kartu resep
Cabang `codex/p8h1` (`.worktrees/p3`, jalur 1).
Wilayah: `penjualan-ke-outlet/page.tsx` (hanya bagian filter), `data-pembeli/**`, `acuan-produksi/**`, `acuan-packing/**`, `_bersama/induk.tsx` bila perlu meneruskan properti, `tests/p8h1-*`.

1. **Filter Status** (PRD 190, pola P8g1 di `_bersama/filter.tsx`): ikon + warna `Status`, kotak centang, hitungan per status (`statusBaris`), "Hapus filter".
   - Penjualan: filter Status sudah ada tapi belum meneruskan hitungan; teruskan.
   - Pembeli, Acuan Produksi, Acuan Packing: periksa. Bila tabel punya kolom Status tapi belum ada filter Status, tambahkan filter dengan pola yang sama seperti menu daftar lain. Kolom Status di tabel memakai komponen `Status` (bukan teks polos), sama seperti menu lain.
   - Laporkan per menu: sudah ada / ditambah / tidak ada kolom Status.
2. **Kop Snara Food di cetak kartu resep** (`acuan-produksi/cetak.tsx`): pakai `_bersama/kop-cetak.tsx` yang sudah dipakai cetak PO dan Nota. Isi kartu resep lain tidak berubah (PRD 193 tetap: satu baris per bahan).
3. Jangan ubah `_bersama/filter.tsx` atau `kop-cetak.tsx` kecuali benar-benar perlu; bila perlu, laporkan alasannya (dipakai banyak menu).

## C#2 — P8h2 Kop Snara Food di cetak Log + cetak Rencana, Kirim ke WA di Rencana
Cabang `codex/p8h2` (`.worktrees/p4`, jalur 2).
Wilayah: `rencana-produksi/**`, `log-produksi/**`, `tests/p8b-*`, `tests/p8h2-*`.

1. **Kop Snara Food** di `log-produksi/cetak-log.tsx` dan `rencana-produksi/cetak-rencana.tsx`: ganti kop sementara dengan `_bersama/kop-cetak.tsx` (sama seperti PO/Nota). Isi cetakan lain tidak berubah.
2. **Kirim ke WA di Rencana Produksi** (PRD 192, mockup layar 3–5): pakai komponen bersama `_bersama/kirim-wa.tsx` (`TindakanCetak`, `DokumenWA`) dan `dialog-kirim-wa.tsx` seperti PO dan Nota.
   - Tindakan "Kirim ke WA" di bawah Cetak, hanya untuk status Rencana yang boleh dicetak.
   - Penerima **kosong** (Rencana tidak punya nomor tujuan), pesan bawaan sesuai mockup, bisa diubah.
   - Lampiran PDF = hasil Cetak Rencana yang sama; nama berkas mengikuti pola PO/Nota (mis. `Rencana-<nomor>.pdf`).
   - Log Produksi **belum** diberi Kirim ke WA (PRD 192: menyusul).
3. Jangan ubah `_bersama/kirim-wa.tsx`, `dialog-kirim-wa.tsx`, `pdf-cetak.ts`, `kop-cetak.tsx` kecuali benar-benar perlu; bila perlu, laporkan alasannya.

## C#3 — P8h3 Stabilkan tes goyah Daftar Stok di WebKit 360
Cabang `codex/p8h3` (`.worktrees/p5`, jalur 3).
Wilayah: `tests/p5-stok.spec.ts`, `tests/alur-stok.spec.ts`, berkas bantu tes yang hanya dipakai keduanya, dan `daftar-stok/**` hanya bila akar masalahnya di aplikasi.

Gejala di CI runner laptop (macOS, 3 worker), muncul 2× pada 29 Nov, hanya proyek `webkit-360`, tidak di chromium:
- `tests/p5-stok.spec.ts:298` — heading "Detail Stok" tidak muncul dalam 5 dtk setelah membuka baris Daftar Stok (run 46240899064, cabang p8g2 yang tidak menyentuh Daftar Stok).
- `tests/alur-stok.spec.ts:167` — baris `[C#3] Tepung …` tidak ditemukan di Daftar Stok (sel ke-11 "0") setelah rekap RPC benar (run 46237327930).

Langkah:
1. Ulangi lokal di `webkit-360` dengan beban (mis. `--repeat-each 20 --workers 3`) sampai gejala muncul; catat frekuensinya sebelum perbaikan.
2. Cari **akar masalah**: tunggu data/cache (`cache-ck.ts`) yang belum segar, navigasi sebelum tabel selesai dimuat, pagination/urutan baris, atau perbedaan WebKit. **Jangan** sekadar menaikkan timeout atau menambah `waitForTimeout`; tunggu kondisi yang terukur (respons RPC, baris tampil, indikator muat hilang).
3. Bila akar masalah di aplikasi (mis. layar kosong sesaat yang juga dialami pengguna di Safari HP), perbaiki di `daftar-stok/**` dan laporkan dampaknya untuk pengguna.
4. Bukti selesai: `--repeat-each 20` di `webkit-360` lulus 100% dua kali berturut-turut saat CPU sibuk, dan durasi kedua spec tidak naik lebih dari 10%.

## Semua agent
- Tampilan lain tidak berubah. Ikuti U1–U33. Tes ramping: alur, akses, cek terukur; tampilan dinilai owner di Staging.
- Uji wajib: typecheck, lint, unit, build; `test:e2e:cepat` untuk spec yang berubah di jalurmu; cek 360 px tanpa geser samping.
- Tangkapan 360 + 1280 (C#1, C#2) di `docs/modul/produksi-ck/qa-screenshot/p8h<N>/`. QA/DEV di `docs/modul/produksi-ck/QA-P8h<N>.md` / `DEV-P8h<N>.md`.
- Jangan pakai jalur `ci`/`ci2` (khusus runner CI).
- Commit, push cabang (`git push -u origin codex/p8h<N>`), lapor singkat, berhenti. PM yang menjalankan CI.

## Revisi owner (29 Nov, setelah cek Staging)
Kerjakan di cabang yang sama (`codex/p8h1`, `codex/p8h2`), dari `origin/main` terbaru bila tertinggal. Gambar acuan: `docs/modul/produksi-ck/referensi-owner-p8h/`. Aturan PRD 195–198.

### C#1 — P8h1 revisi
1. **Kartu resep, takaran 1 batch** (PRD 195, gambar 01): kolom 2 batch dan 3 batch dihapus. Tabel: No, Bahan, Takaran (1 batch), Catatan.
2. **Kartu resep, Kemasan jual** (PRD 196, gambar 03): satu baris per kemasan (nama kemasan, isi per kemasan). Sub-baris bahan packing dihapus.
3. **Acuan Packing, Hapus di mode Ubah** (PRD 197, gambar 02): tombol Hapus juga tampil saat detail dibuka lewat ikon Ubah (sekarang hanya di mode lihat). Dialog konfirmasi dan aturan "masih dipakai" sama.
4. **Acuan Packing, Cetak** (PRD 197): tombol Cetak di detail (mode lihat, untuk packing yang sudah tersimpan). A4, `KopCetak` Snara Food, pola kartu resep (`acuan-produksi/cetak.tsx` + gaya cetaknya): judul "Acuan Packing · <nama>", kotak informasi (Kode, Satuan kemasan, Status), tabel komposisi untuk 1 kemasan (No, Bahan, Jumlah, Satuan), kaki Dicetak · peran / Disetujui. **Tanpa harga.** Tidak ada Kirim ke WA.
Wilayah tambahan: `acuan-packing/**`. Tes: perbarui `tests/p8h1-*`.

### C#2 — P8h2 revisi
1. **Kirim ke WA di laptop** (PRD 198, gambar 04): di `_bersama/dialog-kirim-wa.tsx`, perangkat laptop/desktop tidak memakai `navigator.share` (menu bagikan macOS tanpa WhatsApp). Alurnya: PDF diunduh, lalu buka `https://web.whatsapp.com/send?text=<pesan>` (tambah `phone=<62…>` bila nomor terisi dan valid). Nomor kosong **boleh** di laptop (WhatsApp Web menampilkan pemilih chat). Nomor terisi tapi tidak valid tetap ditolak dengan pesan yang ada.
2. HP tetap memakai menu bagikan (berkas PDF + teks). Tentukan "HP" dengan cara yang terukur (mis. `pointer: coarse`), jelaskan pilihanmu di DEV.
3. Di dialog, saat laptop, tampilkan satu baris keterangan kecil di bawah lampiran: "PDF akan terunduh. Lampirkan ke chat di WhatsApp Web." Teks lain tidak berubah.
4. Berlaku untuk PO, Nota, dan Rencana sekaligus (komponen bersama). Pastikan tes PO/Nota yang memakai dialog ini tetap lulus.
Wilayah tambahan: `_bersama/dialog-kirim-wa.tsx`, `_bersama/kirim-wa.tsx`, tes yang memakai Kirim ke WA.

### C#1 — P8h1 revisi 2 (owner 29 Nov)
1. Tombol **Hapus** di bilah Acuan Packing terdorong ke ujung kiri karena `mr-auto`. Hapus kelas itu: tombol merusak menempel di kelompok tombol kanan, urutan `[Hapus] [Batal] [Simpan]` / `[Hapus] [Cetak] [Ubah]`, sama dengan Void di `rencana-produksi/form-rencana.tsx` dan `log-produksi/form-log.tsx` (U31). Gambar `referensi-owner-p8h/05-hapus-terlalu-kiri.png`.
2. Periksa ulang **semua tata letak baru** di P8h1 (bilah Acuan Packing, tombol Cetak di kepala detail untuk Inventory, layar Cetak Acuan Packing) terhadap layar yang sudah ada, sesuai aturan baru AGENTS.md "Contoh dulu sebelum menata". Tulis di DEV layar contoh yang ditiru untuk tiap tata letak. Bila ada yang tidak punya contoh, laporkan ke PM, jangan mengarang.

## C#2 — P8h4 Harga Produk hanya Owner (owner 29 Nov, PRD 199)
Cabang `codex/p8h4` dari `origin/main` (`.worktrees/p4`, jalur 2). Wilayah: `harga-produk/**`, `tests/p8h4-*`.
1. Di menu **Penjualan ▸ Harga Produk**, hanya peran **Owner** yang bisa mengubah Harga Jual. Manager dan Inventory melihat daftar dan harga yang sama, tanpa isian/tombol ubah (hanya-baca).
2. Contoh pola yang ditiru (aturan AGENTS.md "Contoh dulu sebelum menata"): `acuan-packing/page.tsx` `bolehUbah` (peran dari `useAkses`), lalu tampilan hanya-baca seperti Acuan Packing untuk Inventory. Jangan membuat pola tampilan baru; sebut layar contoh di DEV.
3. **Harga per baris di Nota Penjualan** hanya bisa diubah **Owner dan Manager**. Untuk Inventory, kolom harga di baris Nota hanya-baca dan terisi dari Harga Jual (contoh pola hanya-baca: kolom/teks angka biasa seperti baris yang tidak bisa diubah di layar lain; sebut contohnya di DEV). Wilayah tambahan: bagian kolom harga baris di `penjualan-ke-outlet/page.tsx` (C#1 mengubah bagian filter di cabang `codex/p8h1`; gabungkan `origin/main` sebelum push bila P8h1 sudah masuk).
4. Tes: Harga Produk — Owner bisa mengubah, Manager dan Inventory tidak melihat isian ubah. Nota — Owner dan Manager bisa mengubah harga baris, Inventory tidak. Sesuaikan `tests/p8f-penjualan.spec.ts` dan `tests/p8g3-kelompok-wa.spec.ts` yang masih mengubah harga sebagai Inventory. Cek 360 px.
5. Catat di DEV bahwa RLS fase 2 harus membatasi tulis harga ke Owner (PRD 199).

### C#1 — P8h1 revisi 3: tes `p8a-acuan.spec.ts:147` stabil di WebKit 360
Skenario "Owner menyimpan Packing, mengaktifkan resep, dan mencetak tanpa modal" gagal 3× di CI (batas 120 dtk terlampaui / browser tertutup) pada cabang berbeda. Gabungkan `origin/main` dulu (berisi P8h3 dan P8h2).
1. Ukur durasinya di `webkit-360` dengan beban (`--repeat-each 10 --workers 3`). Cari langkah yang lambat atau menunggu tanpa syarat terukur.
2. Pecah skenario panjang itu menjadi beberapa tes mandiri (mis. simpan Packing, aktifkan resep, cetak kartu resep), masing-masing menyiapkan datanya sendiri. **Jangan** menaikkan batas waktu.
3. Bukti: `--repeat-each 10` WebKit 360 lulus 100% dua kali, durasi tiap tes jauh di bawah 120 dtk. Catat di QA-P8h1.
