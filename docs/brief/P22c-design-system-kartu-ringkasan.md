# P22c: Terapkan design system kartu ringkasan ke 7 kartu

> PM 8 Des 2026 (chat Broadcast). ACC Owner (1 A, 2 A, 3 A). Cabang `codex/p22c` dari `origin/main`. Hanya Staging. Tanpa perubahan database.

**Tujuan:** semua kartu ringkasan di aplikasi tampil dan berperilaku sama (gradasi merah, tabel, status, aksi), supaya Owner tidak menemukan lagi kartu yang beda gaya dan agen berikutnya punya satu acuan.

**Acuan wajib (kebenaran tunggal):**
- Aturan: `docs/panduan/desain-kartu-ringkasan.md` (aturan 1 sampai 12).
- Visual: `docs/panduan/referensi-kartu/desain-kartu-ringkasan.html` (buka dan bandingkan tiap layar, laptop dan HP, terang dan gelap). Gambar acuan Owner untuk gaya tabel: `docs/modul/hrd/referensi-revisi-p22/`.
- Gaya tabel dalam kartu = gambar acuan Owner: judul kolom abu, **kolom pertama tebal**, tinggi baris 40 px, label status berikon, aksi teks merah tanpa kotak.

## Kartu yang diubah (7)
| Menu | Berkas | Jenis |
|---|---|---|
| CK › Faktur Pembelian | `central-kitchen/faktur-pembelian/kartu-pemeriksaan.tsx`, `purchase-order/kartu-po-belum-difaktur.tsx` | tab |
| CK › Faktur Pembelian (tanpa hak cek harga) | `kartu-po-belum-difaktur.tsx` | tanpa tab |
| Head Office › Data Karyawan | `head-office/data-karyawan/ringkasan-onboarding.tsx` | tab |
| CK › Log Produksi | `central-kitchen/log-produksi/kartu-produksi.tsx` | tanpa tab |
| CK › Stok Opname | `central-kitchen/stok-opname/kartu-opname-hari-ini.tsx` | tanpa tab |
| Head Office › Pembayaran Supplier | `_finance/kartu-jatuh-tempo.tsx` | tanpa tab |
| Head Office › Laporan Pembayaran | `_finance/laporan-pembayaran.tsx` (bagian kartu saja) | tanpa tab |

Tidak diubah: kartu angka Beranda CK, ringkasan layar penuh Log Produksi (`log-produksi/layar/page.tsx`), `gridAngka`.

## Lingkup
1. **Latar (aturan 1):** gradasi `bg-linear-to-t from-primary/7 to-card` untuk seluruh kartu, dengan tab maupun tanpa tab. Di Staging kartu Data Karyawan dan tab Faktur sekarang putih karena panel bertab menimpa gradasi dengan `bg-card bg-none`: hapus penimpaan itu supaya gradasi bawaan `KartuRingkasHariIni` terlihat di bawah tab. Pastikan mode gelap.
2. **Satu komponen tabel (aturan 5 sampai 8):** pakai `TabelKartuRingkas` di `_bersama/kartu-ringkas-bertab.tsx`; perluas bila perlu (kolom pertama tebal `font-semibold`, tabel tanpa kolom Aksi, status berupa elemen bebas, tanggal pendek). Pindahkan tabel Log Produksi (`DaftarProduk`), Opname, dan Faktur ke sana. Tidak ada tabel gaya sendiri di dalam kartu.
3. **Daftar kedua (aturan 10):** "Belum dikemas dari hari sebelumnya" di Log Produksi jadi judul kecil berikon + tabel bergaya sama, tanpa kotak kuning. Perilaku tombol Packing tetap.
4. **Kosong (aturan 11):** semua kartu: angka 0, bilah abu penuh, legenda tetap, tanpa kalimat ("Semua PO sudah difakturkan", "Belum ada Rencana Produksi hari ini", "Tidak ada jadwal opname hari ini", dan sejenisnya dihapus). Bila perlu alasan, tulis di keterangan kecil di sebelah judul (mis. "belum ada rencana"). Kartu kosong tanpa panah.
5. **HP (aturan 12):** daftar kartu kecil seragam (nama + status, keterangan, aksi kanan bawah, area sentuh min 36 px). Tombol utama kartu selebar kartu di bawah.
6. **Catatan bawah (aturan 9):** tetap hanya saat kartu dibuka.
7. **Panduan:** bila ada aturan yang ternyata tidak bisa dipenuhi, jangan menyimpang diam-diam: tulis di DEV dan tanya PM.

## Wilayah berkas
- Boleh: berkas di tabel, `_bersama/kartu-ringkas-hari-ini.tsx`, `_bersama/kartu-ringkas-bertab.tsx`, `_bersama/status.tsx`, tes terkait (`tests/p22-onboarding.spec.ts`, `tests/p22b-*.spec.ts`, tes kartu Opname/Produksi/Faktur yang ada; perbarui ekspektasi kalimat kosong), dokumen DEV/QA.
- **Jangan ubah** (sedang diubah P21f di chat HRD): `purchase-order/daftar.tsx`, `_bersama/{pagination,tabel}.tsx`, `data-karyawan/detail.tsx`, `head-office/broadcast/**`, `outlet/**`, `workspace-shell.tsx`, `tests/{p15a-hrd,p15b-hrd-komunikasi,keseragaman-daftar,p21a-team-outlet,p21b-hrd,p3-ui}.spec.ts`. Bila terpaksa, berhenti dan tanya PM.
- Kartu `laporan-pembayaran.tsx`: ubah hanya blok `KartuRingkasHariIni`.

## Aturan UI tetap 2
Tabel kartu memakai komponen kartu (butir 2), tanpa pagination, tanpa pesan sukses ganda.

## Selesai bila
- Tes browser: gradasi terlihat pada kartu bertab dan tanpa tab (cek gaya komputasi latar, bukan putih); kartu kosong tanpa kalimat lama; kolom pertama tabel kartu tebal; tinggi baris 40 px di 1280; tombol utama kartu tetap berfungsi (Layar penuh, Opname sekarang, Packing, Buat faktur).
- Tangkapan 1280 px dan 360 px, terang dan gelap, untuk ketujuh kartu (tertutup dan dibuka), **berdampingan dengan halaman contoh**, di `QA-P22c.md`.
- `docs/modul/hrd/DEV-P22c.md` dan `QA-P22c.md`. Tes terkait lulus. Commit dan push `codex/p22c`.
