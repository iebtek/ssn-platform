# BUG-70 · Popup: X di kanan atas, tanpa tombol teks Tutup ganda

**Status:** Draf · belum Lock (18 Des 2026). **Modul:** UI lintas modul. **Asal:** temuan uji P121 (#569) dan permintaan `/ui-hub` popup Pengajuan saya (#575).

**Tujuan:** semua popup yang boleh ditutup punya cara tutup yang sama dan jelas (X di kanan atas), sehingga Crew dan staf tidak bingung antara "Tutup" dan "Batal".

## Temuan Owner
- "Tidak pernah ada tombol tutup di popup. Kalau mau menutup harus klik Batal." Contoh: popup "Sudah diambil" punya tombol teks **Tutup** di kanan atas dan **Batal** di bawah, rancu.
- #575: masukkan popup Pengajuan saya ke Hub.

## Tangkapan
![Popup Sudah diambil, Tutup dan Batal sekaligus](../../modul/ui/referensi-kumpulan-bug/batch-18des/ui-579-popup-sudah-diambil.png)

## Keputusan Owner (3 A, 18 Des 2026)
Konsep A: popup yang bisa ditutup punya **X di kanan atas** (36 px, radius 8) dan aksi di bawah (Batal / aksi utama). Tombol teks "Tutup" di kanan atas dihapus. Hanya-lihat: X tanpa footer ganda. Escape setara tutup saat boleh; fokus kembali ke pemicu. Fokus awal formulir/konfirmasi di Batal; hanya-lihat di X. **Pengecualian:** proses yang sungguh tidak bisa dihentikan tidak menampilkan X/Batal dan mengabaikan Escape hanya selama berlangsung; kamera memakai "Tutup kamera" miliknya sendiri (jangan menambah X kedua).

## Acuan kode (`origin/main` 2550aa2d)
- `packages/ui/src/components/dialog.tsx` (X bawaan, `showCloseButton`). Tombol X bawaan 16 px; usulan area klik 36 px.
- 32 berkas memakai `showCloseButton={false}` (hitungan `git grep -c`): mis. `_finance/dialog-bukti.tsx`, `_finance/dialog-tindakan-wallet.tsx`, `_hrd/absensi/{kamera,teman}.tsx`, `_hrd/pratinjau-foto.tsx`, `central-kitchen/_bersama/{dialog-kirim-wa,atur-kategori}.tsx`, `head-office/ambil-barang/layar.tsx`, `head-office/periksa-foto/*`, `outlet/pengajuan-saya/bersama.tsx`. **Jangan menghapus sakelar massal**; audit per popup.
- Popup "Sudah diambil": `head-office/ambil-barang/layar.tsx` (mode "Sudah diambil").

## Hasil diminta
1. Audit semua pemakai `Dialog`/`AlertDialog`/lembar HP/popover (63 berkas memakai `DialogContent`): daftar tiap popup, jenis (formulir, hanya-lihat, konfirmasi/keputusan, kamera, proses), dan keputusan (X, pengecualian + alasan). Tulis tabel di DEV.
2. Terapkan konsep A. Hapus tombol teks "Tutup" ganda. Pertahankan alur tertahan (simpan berjalan), fokus pemicu, dan hak per peran.
3. Hub: tambahkan aturan tutup popup (X wajib, fokus awal per tujuan, alasan pengecualian) dan popup Pengajuan saya sebagai contoh. Sesuai aturan, Hub diperbarui di tugas ini.

## Tidak termasuk
Mengubah isi/validasi popup, menghapus tombol Batal, menggabung popup berbeda fungsi, kamera selain pengecualian di atas.

## Cara uji Owner
Buka Pengambilan barang → Sudah diambil, Pengajuan saya, Pembayaran karyawan (bukti), Absenkan teman. Tiap popup: ada X di kanan atas, tidak ada Tutup ganda, X dan Batal sama-sama menutup, Escape menutup, fokus kembali ke tombol pemicu. HP 360 dan laptop 1280.

## Mockup
Disetujui: [`mockup-popup-tutup.html`](../../modul/ui/referensi-mockup/batch-18des/draf/mockup-popup-tutup.html) konsep A, catatan [`-catatan.md`](../../modul/ui/referensi-mockup/batch-18des/draf/mockup-popup-tutup-catatan.md).
![Formulir A laptop](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/popup-a-form-kosong-1280-terang.png)
![Formulir A HP](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/popup-a-form-kosong-360-terang.png)
![Pratinjau A](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/popup-a-pratinjau-1280-terang.png)
![Konfirmasi A](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/popup-a-konfirmasi-1280-terang.png)
![Proses (pengecualian) A](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/popup-a-proses-1280-terang.png)

## Dependensi dan bukti
Komponen bersama: uji semua pemakai (bukti per layar dan peran, 1280×720 dan 360×800, terang/gelap, layar pendek 360×520). Tes Playwright: gagal sebelum perbaikan, lulus sesudahnya. DEV/QA di `docs/modul/ui/`.
