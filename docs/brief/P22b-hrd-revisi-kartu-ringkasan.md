# P22b: Revisi uji P22: kartu ringkasan seragam, kartu Onboarding, tombol Template SPK

> PM 8 Des 2026 (chat Broadcast). Keputusan Owner 8 Des: 1 A–6 A, 8 B (dikerjakan sekarang). Cabang `codex/p22b` dari `origin/main`. Hanya Staging. Tanpa perubahan database.

**Tujuan:** kartu ringkasan di tiap menu harus terlihat dan berperilaku sama, supaya pengguna tidak belajar ulang dan temuan tampilan yang sama tidak muncul lagi.

**Baca dulu:** `docs/panduan/desain-kartu-ringkasan.md` (wajib). Gambar di `docs/modul/hrd/referensi-revisi-p22/`.

## Lingkup

### 1. Komponen bersama kartu ringkasan
- Buat `central-kitchen/_bersama/kartu-ringkas-bertab.tsx`: baris tab (tab diingat, panah kiri/kanan), pembungkus bergradasi, tabel di dalam kartu (laptop) + daftar (HP), tautan aksi, dan catatan bawah. Ambil bentuknya dari `RingkasanFaktur` dan `KartuPOBelumDifaktur`.
- Dipakai `faktur-pembelian/kartu-pemeriksaan.tsx`, `purchase-order/kartu-po-belum-difaktur.tsx`, dan `data-karyawan/ringkasan-onboarding.tsx`. Props `RingkasanFaktur` tidak berubah (pemanggilnya sedang diubah cabang lain).
- Tampilan tab "PO belum difakturkan" **tidak boleh berubah**. Tab "Perlu cek harga" mengikuti gaya tabel dan aksi yang sama.

### 2. Kartu Data Karyawan
- Latar putih di seluruh kartu seperti Faktur (`1-kartu-onboarding-staging.png` salah: ada pink). Ralat PM 8 Des: versi awal brief ini menulis "gradasi di seluruh kartu", itu keliru.
- Peringatan "Belum ada SOP" **hanya saat kartu dibuka**, jadi catatan bawah: `Belum ada SOP "Ikut onboarding" untuk Head Office · Atur di Dokumen`. Bila lebih dari satu kelompok, gabung dalam satu catatan.
- Tabel kedua tab mengikuti Faktur (`2-tabel-faktur-dibuka.png`):
  - Status dari `_bersama/status.tsx` (tambahkan varian di sana, hapus `Lencana` lokal): Lewat 5 hari (segitiga, merah), Menunggu HRD (jam, kuning), Menunggu karyawan (jam, biru), Segera keluar · tgl (jam, kuning), Sudah keluar · tgl (tanda larangan, abu).
  - Tanggal pendek: "20 Nov".
  - Aksi teks merah tanpa kotak: "Buka" dan "Tandai tidak perlu" (HP: "Tidak perlu"). Dialog dan perilakunya tetap.
- Kosong (`4-pengganti-kosong.png`): hapus kalimat "Semua posisi sudah ada penggantinya". Tampil angka 0, bilah abu penuh, legenda; bilah dan legenda tidak bergeser saat pindah tab; kartu tidak bisa dibuka. Berlaku untuk kedua tab.

### 3. Kartu Onboarding di detail karyawan (`langkah-onboarding.tsx`)
Samakan dengan `3-detail-onboarding-mockup.png` (mockup yang di-ACC, layar `a-detail` dan `a-detail-sop`); kondisi sekarang `3-detail-onboarding-staging.png`.
- Langkah selesai: bulatan berlatar hijau muda dengan centang kecil, ukuran sama dengan bulatan nomor.
- Judul kolom, ukuran judul, jarak antar kolom, dan tinggi baris mengikuti mockup ("tercentang otomatis" huruf kecil).
- Langkah baca tanpa dokumen: **tanpa kotak kuning**. Baris kecil di bawah nama diganti `Belum ada SOP "Ikut onboarding" untuk <kelompok>` (atau Peraturan SN), dan di kanan tombol kecil **Atur dokumen**.
- Keadaan selesai 7/7, dialog, dan hak akses tidak berubah.

### 4. Dokumen (`head-office/dokumen/page.tsx`)
- Hapus tombol **Template SPK** di kanan atas (`5-dokumen-template-spk.png`). Kategori "Template" di tabel dan filter tetap, sinkron dan pembuatan SPK tidak berubah.

## Aturan UI tetap 2
Satu hasil aksi = satu pesan. Tabel di dalam kartu ringkasan memakai komponen kartu di butir 1 (bukan `TabelCK`) dan tanpa pagination.

## Wilayah berkas
- Boleh: berkas yang disebut di atas, `_bersama/kartu-ringkas-hari-ini.tsx` dan `status.tsx`, `tests/p22-onboarding.spec.ts`, tes baru, dokumen DEV/QA.
- **Jangan ubah** (sedang diubah P21f di C#3): `data-karyawan/detail.tsx`, `purchase-order/daftar.tsx`, `_bersama/{pagination,tabel}.tsx`, `head-office/broadcast/**`, `outlet/**`, `workspace-shell.tsx`, `tests/{p15a-hrd,p15b-hrd-komunikasi,keseragaman-daftar,p21a-team-outlet,p21b-hrd,p3-ui}.spec.ts`. Bila salah satunya terpaksa harus berubah, berhenti dan tanya PM.

## Selesai bila
- Tes browser: catatan SOP tersembunyi saat kartu tertutup dan tampil saat dibuka; tab kosong tidak bisa dibuka dan tanpa kalimat lama; tombol Template SPK tidak ada; tes kartu Faktur yang sudah ada tetap lulus.
- Tangkapan 1280 px dan 360 px (data contoh): kartu Data Karyawan tertutup, dibuka (dua tab), kosong, berdampingan dengan kartu Faktur; kartu Onboarding berdampingan dengan mockup.
- Tulis `docs/modul/hrd/DEV-P22b.md` (termasuk kartu ringkasan lain yang belum memakai komponen bersama, sebagai "Sisa untuk PM") dan `QA-P22b.md`. Commit dan push `codex/p22b`.
