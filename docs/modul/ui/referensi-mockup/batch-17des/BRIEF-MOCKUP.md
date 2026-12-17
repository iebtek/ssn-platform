# Brief bersama · Mockup batch feedback Owner 17 Des 2026

> Arsip tahap desain. Ketentuan implementasi 18 Des 2026 ada di brief P119–P124. Hanya pilihan tangkapan sintetis dan PDF uji aktif yang disertakan.

**Tujuan:** Owner melihat usulan tampilan yang rapi dan konsisten dengan design system hub sebelum ada tugas implementasi. Ini draf untuk review, bukan izin implementasi.

## Aturan keras
- Tulis hanya di `docs/modul/ui/referensi-mockup/batch-17des/draf/` (HTML) dan `.../draf/bukti/` (tangkapan layar). Jangan menyunting kode aplikasi, tes, migrasi, atau berkas lain di repo.
- Satu berkas HTML per tugas, mandiri (CSS di dalamnya, tanpa jaringan, tanpa CDN). Data sintetis saja: tanpa nama, nomor HP, rekening, email, atau alamat nyata.
- Sebut peran (Owner, HRD, Finance, Logistik), bukan nama orang. Bahasa Indonesia.
- Acuan baca-saja: `origin/main` pada `a4501505`.
  - Hub: `docs/panduan/design-system/` (`index.html`, `tombol-aksi.html`, `tabel.html`, `status.html`, `filter-pagination.html`, `ds.css`), aturan kartu: `docs/panduan/desain-kartu-ringkasan.md`.
  - Tema: `packages/ui/src/theme.css`. Komponen: `apps/web/app/gaya/`, `apps/web/app/central-kitchen/_bersama/`, `packages/ui`.
  - Kode layar sekarang: lihat bagian tugas.
- Gambar asli tidak diterbitkan; gunakan tangkapan sintetis di masing-masing brief.

## Aturan desain (dari `docs/orchestrator/desain.md`)
- Cocokkan warna dengan `theme.css` dan kelas komponen yang aktif, terang dan gelap.
- Bayangan = nilai yang tampil di aplikasi: tombol `shadow-xs`, kartu `shadow-sm`, kartu ringkasan/popover `shadow-md`, popup `shadow-lg`.
- Tombol: ukur terhadap peta tombol hub (sekunder tinggi 36 px, radius 8, font 13, ikon 14), bukan `lg`/44 px. Jangan mengganti bentuk kontrol yang sudah disetujui.
- Tanpa dropdown, tanggal, jam, atau pemilih berkas bawaan browser: pakai komponen hub. Bila komponen belum ada di hub, buat sebagai **draf komponen** dan tandai jelas "usulan untuk Hub".
- Daftar data = tabel bersama (tanpa garis vertikal). Pagination hanya bila baris melebihi ukuran halaman terkecil. HP: tabel melebar ke samping (kolom pertama beku, Status kolom ke-2, Aksi kanan). Satu aksi = satu pesan.
- Kartu ringkasan mengikuti `desain-kartu-ringkasan.md`.
- Setiap layar tampil di laptop (1280×720) dan HP (360). Render sendiri: Chrome headless untuk laptop, emulasi layar Playwright viewport 360 untuk HP. Simpan PNG di `draf/bukti/`. Cek terang dan gelap, status kosong/terisi/teks panjang, fokus, dan pemotongan.

## Hasil per tugas
1. `draf/<nama>.html`.
2. `draf/<nama>-catatan.md`: apa yang berubah dibanding tangkapan acuan, komponen Hub yang dipakai, bagian yang berbeda dari Hub (sebut saja yang berbeda), bukti yang tidak bisa disediakan.
3. Jangan menyatakan "disetujui". Berhenti setelah serah terima; Owner yang me-review.
