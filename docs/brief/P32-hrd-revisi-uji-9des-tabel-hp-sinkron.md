# P32: revisi gabungan temuan uji P30 (9 Des): tabel HP ke samping, status sinkron per baris, galat unduh gambar, kotak total

> PM 9 Des 2026. Satu brief untuk **satu agent** (C#3) di cabang yang sama dengan P30 (`codex/p30`, belum digabung). Butir dikerjakan berurutan, **satu commit per butir**, satu kali CI, satu kali naik Staging. Model dikunci `gpt-6.2-sol`, tingkat berpikir `high` (keputusan Owner 9 Des). Mulai dengan menggabungkan `origin/main` ke `codex/p30` (cabang tertinggal 11 commit) dan selesaikan konfliknya.

**Tujuan:** Owner menguji P30 di Staging dan menemukan beberapa hal (9 Des). Dikerjakan sekali jalan supaya cukup satu putaran CI dan satu uji Staging.

## Aturan yang berlaku (wajib dipatuhi)
- **Aturan UI tetap 2, butir 1–3 dan 5** (`CLAUDE.md`; hub `docs/panduan/design-system/index.html` dan `tabel.html`): daftar = tabel bersama (`TabelCK`); pagination bersyarat; satu hasil aksi = satu pesan; **di HP daftar = tabel melebar ke samping seperti Purchase Order, bukan kartu bertumpuk ke bawah** (Owner menolak kartu, acuan: `docs/modul/hrd/referensi-tabel-hp/136.png` ditolak, `137.png` acuan). Pengecualian: tabel isian di dalam formulir (`KartuBarangHP`) tetap kartu.
- Pola tombol CK terkunci: ghost 32 px, tooltip merah, ikon hanya dari `ikonAksi`. Tanpa gaya atau ikon baru. Setiap perubahan komponen bersama atau peta Status memperbarui halaman hub yang bersangkutan di commit yang sama.
- Tampilan harus sama dengan mockup yang disetujui Owner (butir di bawah menyebut berkasnya). Selisih dengan mockup dilaporkan di `DEV-P32.md`.

## Butir (satu commit per butir)

### 1. Layar baca dokumen: pastikan beda dari sebelumnya
Owner: tampilan layar baca P30 tidak terlihat beda dengan sebelumnya (tangkapan `docs/modul/hrd/referensi-uji-9des/127.png`). Temuan PM dari kode: `apps/web/app/outlet/panduan/page.tsx` memakai `max-w-[720px] mx-auto`, tetapi di tangkapan banner "Yang berubah" selebar penuh dan kartu isi menempel kiri, tidak di tengah 720 px. Judul di dokumen sumber berupa teks tebal biasa, bukan gaya Heading Google Docs, sehingga tidak menjadi 20 px.
Hasil diminta: (a) bandingkan layar sebelum dan sesudah P30 di 360 dan 1280 px, (b) perbaiki bila ada bug tata letak (banner dan isi sama-sama di kolom tengah ≤ 720 px), (c) tulis di `DEV-P32.md` apa saja yang berbeda dari layar lama dan, bila judul tebal biasa tidak bisa jadi judul, katakan terus terang (jangan menebak).

### 2. Enam daftar HRD di HP menjadi tabel ke samping
Broadcast (`head-office/broadcast/page.tsx`), Dokumen (`head-office/dokumen/page.tsx`), Kelola kategori (`head-office/sumber-dokumen/page.tsx`, `dokumen/kategori.tsx`), Data Karyawan (`head-office/data-karyawan/page.tsx`), Panduan Outlet dan Pengumuman Outlet (`outlet/panduan`, `outlet/pengumuman`).
- Pakai `TabelCK` langsung seperti Purchase Order: semua kolom ada, tabel lebih lebar dari layar, kolom pertama beku, Aksi menempel kanan. **Status di kolom ke-2** (urutan kolom laptop ikut berubah, disetujui Owner). Jangan pakai `sembunyiHP` (menyembunyikan kolom total di HP, padahal Owner minta bisa digeser).
- Kolom cari semua daftar berisi petunjuk (mis. Broadcast "Cari judul…").
- Acuan visual: `docs/modul/hrd/referensi-mockup/mockup-broadcast-hp.html` (Broadcast) dan bagian A `mockup-popup-hasil-sinkron.html` (Kelola kategori). Dokumen, Data Karyawan, Panduan Outlet, dan Pengumuman Outlet mengikuti pola yang sama.
- Sel beku dan Aksi pada baris bersorot kuning harus berlatar opak (campuran warna peringatan 30% di atas latar), bukan transparan, supaya isi yang digeser tidak tembus.
- Gaya kartu HRD (`head-office/data-karyawan/kartu-hp.module.css`, bagian kartu di `_hrd/daftar-hrd.tsx`) dihapus **hanya bila** setelah migrasi terbukti tidak dipakai layar mana pun (cek dengan pencarian). Tabel isian formulir (`KartuBarangHP`) tidak disentuh.
- Perbarui hub `tabel.html` bila ada penyimpangan dari yang sudah ditulis PM.

### 3. Kelola kategori: status sinkron terikat ke baris kategori
Permintaan Owner: status dan keterangan galat harus di baris kategorinya. Acuan: bagian A `mockup-popup-hasil-sinkron.html`.
- Kolom **Status sinkron** (kolom ke-2): lencana `Status` (Tersinkron hijau; Gagal merah dengan `TriangleAlert`; Belum diisi abu) + satu baris keterangan kecil ("1 dokumen · 0 file dilewati", atau pesan galat). **Pesan galat dipotong satu baris dengan elipsis; pesan lengkap muncul saat diketuk (HP) atau disorot (laptop)** (keputusan Owner 9 Des, pola teks-terpotong + tooltip yang sudah ada).
  - Catatan teknis dari mockup: `TeksSel` hanya memakai atribut `title`, yang **tidak muncul saat diketuk di HP**. Pesan lengkap di HP butuh pembungkus Tooltip (Radix, membuka lewat sorot/fokus/ketuk) atau popover yang membuka lewat ketuk, memakai gaya `TooltipContent` yang sudah ada (latar merah primary, teks putih 12 px). Pakai komponen yang sudah ada; bila terpaksa menambah pola ketuk, catat di hub (satu baris "Tooltip" di hub, yang belum punya kelas tooltip). Acuan visual keadaan "setelah diketuk": mockup `mockup-popup-hasil-sinkron.html`.
- Kolom **Sinkron terakhir** baru (bisa disembunyikan lewat menu Kolom).
- Baris gagal bersorot kuning tipis (pola `berubah` di `TabelCK`).
- Tambah label **Gagal** (`TriangleAlert`, merah) dan **Belum diisi** (abu, ikon minus) ke peta Status `apps/web/app/central-kitchen/_bersama/status.tsx`, dan perbarui hub `docs/panduan/design-system/status.html`.

### 4. Popup Hasil sinkron dirapikan
Acuan: bagian B `mockup-popup-hasil-sinkron.html`. Kepala: judul + satu baris lencana ringkasan ("2 berhasil · 1 gagal · 3 belum diisi"; hitungan nol tidak ditampilkan); satu baris total; blok peringatan berisi hanya **nama** kategori yang gagal; tautan teks "Lihat status per kategori" menutup popup dan membuka Kelola kategori; satu tombol Tutup merah. Teks "Menyinkronkan kategori…" saat sinkron berjalan dipertahankan. "Google Docs" menjadi "dokumen", "file dilewati" menjadi "dilewati".

### 5. BUG-15: sinkron gambar dari docs.google.com gagal
Rincian: `docs/brief/bug/BUG-15-sinkron-gambar-docs-google-gagal.md`, tangkapan `referensi-uji-9des/126.png`. Penyebab belum terbukti (dugaan: pengalihan alamat atau kurang izin). Ikuti brief BUG-15: ikuti pengalihan hanya ke host Google (maks 3), coba ulang sekali dengan token hanya ke host Google, pesan galat menyebut penyebab singkat (bukan hanya nama server), satu gambar gagal tidak menggagalkan dokumen lain, tes satuan. `supabase/functions/dokumen-sinkron/google.ts` (`unduhGambarGoogle`). Catatan: fungsi server baru terpasang di Staging hanya saat digabung ke `main`; sebutkan di `QA-P32.md` bahwa bukti nyata baru ada setelah gabung.

### 6. BUG-16: kotak "Total nota · Total bayar" di Cek harga
Acuan: `docs/modul/finance/referensi-mockup/mockup-cek-harga-kotak-total.html`, tangkapan `referensi-uji-9des/129.png`. Di `apps/web/app/central-kitchen/faktur-pembelian/layar-cek-harga.tsx` (sekitar baris 445–450): `bg-card` menjadi `bg-warning text-warning-foreground`; angka Rp252.000 dan Rp11.000 masing-masing `<strong>`, kata "Total nota" dan "Total bayar" berat normal. Ikon tetap. Perilaku muncul/tidaknya kotak tidak diubah.

## BUG-14
Tercakup butir 2 (Broadcast jadi tabel ke samping). Kartu BUG-14 ditutup bersama P32.

## Kriteria selesai
- CI hijau, termasuk tes baru: kolom dan urutan tabel, status per baris, pemotongan galat, tes satuan BUG-15, tes tangkapan HP 360 px untuk enam daftar.
- Tangkapan layar 360 dan 1280 px untuk tiap daftar (awal dan setelah digeser) di `docs/modul/hrd/qa-screenshot/p32/`.
- `docs/modul/hrd/DEV-P32.md` dan `QA-P32.md` (sebut selisih dengan mockup dan hal yang tidak terbukti), hub diperbarui, commit dan push `codex/p30`.
- PM menjalankan CI, peninjau kedua, lalu Owner menguji di Staging sebelum gabung.
