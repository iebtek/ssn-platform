# P30: Dokumen jadi satu menu + layar baca dokumen dibenahi

> Owner 9 Des, mockup di-OK: `docs/modul/hrd/referensi-mockup/mockup-p30-dokumen-satu-menu.html` (acuan visual 100%). Gambar kondisi lama: `docs/modul/hrd/referensi-uji-9des/123.png`. Dasar: `docs/brief/kebutuhan-uji-9des.md`. Cabang `codex/p30` dari `origin/main` **sesudah P29 digabung** (P29 mengubah kedua halaman yang sama). Layar saja, tanpa perubahan database.

**Tujuan:** mengelola dokumen tidak lagi berpindah dua menu, dan membaca dokumen enak dilihat di HP maupun laptop.

## Lingkup
1. **Sidebar:** hapus "Sumber dokumen" dari grup Komunikasi (`apps/web/app/gaya/workspaces.ts`), sisa Broadcast dan Dokumen. Hak akses tidak berubah (Owner, HRD, Manager).
2. **Halaman Dokumen:** header punya tombol **Kelola kategori** (outline) dan **Sinkron sekarang** (merah solid + RefreshCw; satu-satunya tempat Sinkron).
3. **Layar Kelola kategori:** layar detail pola induk/detail CK (`KembaliInduk` "Kembali ke Dokumen"), isinya tabel kategori, Tambah kategori, aksi Ubah. Dialog Ubah/Tambah kategori hasil P29 dipindah apa adanya. Hasil sinkron tetap lewat dialog bersama.
4. **Alamat lama tetap hidup:** `/head-office/sumber-dokumen/` diarahkan ke layar Kelola kategori; tautan "Atur di Sumber dokumen" (`ringkasan-onboarding.tsx:44`, tes p22, p24, p15b, p22b) disesuaikan. Tes yang merujuk path lama diperbarui, bukan dilemahkan.
5. **Layar baca dokumen** (`outlet/panduan/page.tsx`, `_hrd/komunikasi-ui.tsx` `IsiDokumen`): sesuai mockup bagian 4: `KembaliInduk`, judul + meta + status, banner "Yang berubah" gaya CK, kolom baca terpusat maks 720 px (HP penuh), teks 16 px line-height 1,75, heading bagian 20 px tebal, jarak butir daftar 10 px, peluru abu, blok Contoh berlatar lembut, bilah bawah `BilahAksi` dengan "Saya paham" (mati sampai gulir ke akhir, teks petunjuk, keadaan "Konfirmasi tercatat"). Tipografi ini **baru** (CK tidak punya), disetujui Owner 9 Des.
6. **Hub design system:** tambah aturan layar baca (tipografi + bilah konfirmasi), dan perbarui bagian yang menyebut Sumber dokumen sebagai menu.

## Aturan wajib
- Pola CK terkunci: tombol aksi ghost 32 px ikon polos, tooltip merah, hanya ikon `ikonAksi`; jangan buat gaya/ikon baru selain tipografi layar baca di atas. Bila ada yang tak punya acuan, tulis di laporan.
- Aturan UI tetap 1-3 pada layar berisi daftar. HP dan laptop sama penting.
- Tes ramping: alur (menu hanya Dokumen, Kelola kategori buka/kembali, redirect alamat lama, Sinkron hanya satu, baca dokumen dan konfirmasi gulir) di Chromium 360/1280 dan WebKit 360.
- Tangkapan layar ke `docs/modul/hrd/qa-screenshot/p30/`, bandingkan dengan mockup. `DEV-P30.md`, `QA-P30.md`. Commit, push cabang; PM yang menjalankan CI. Laporan maks 15 baris ke `/tmp/ssn-pantau/laporan-C<n>.txt`.
