# BUG-71 · Banner Wallet terputus: "Cara menyambungkan" jadi ikon bantuan

**Status:** Draf · belum Lock (18 Des 2026). **Modul:** Finance. **Asal:** temuan uji P120 (#570).

**Tujuan:** banner Wallet terputus di Pembayaran karyawan memakai pola bantuan yang sama dengan Pembayaran Supplier (ikon bantuan), bukan tautan teks panjang.

## Temuan Owner
"Cara menyambungkan di sini kok tidak dalam bentuk ikon?"

## Tangkapan
![Banner Pembayaran karyawan memakai tautan teks](../../modul/ui/referensi-kumpulan-bug/batch-18des/ui-580-banner-wallet.png)

## Keputusan
Pakai komponen ikon yang sudah ada (`BantuanSambunganWallet`: tombol ikon tanda tanya + popover dua langkah + tautan ke Pengaturan Wallet). Tidak ada mockup baru karena komponennya sudah jalan di Pembayaran Supplier.

## Acuan kode (`origin/main` 2550aa2d)
- `apps/web/app/_finance/status-wallet.tsx`: `WalletTerputus({ sejak, menunggu, tautan, bantuan })`, tautan teks `TautanSambunganWallet` (baris ±29, 72); `BantuanSambunganWallet` (baris ±33-60).
- Pemanggil: `head-office/transfer-karyawan/page.tsx:242` (memakai `tautan={peran === "owner"}`, ini yang ditegur); `head-office/pembayaran-supplier/page.tsx:180-181` (sudah memakai `bantuan`).
- Banner juga dipakai di `_finance/pengaturan-wallet.tsx:344`; periksa tiap pemakai.

## Hasil diminta
Pembayaran karyawan memakai `bantuan` (ikon) untuk Owner seperti Pembayaran Supplier; peran lain tidak melihat ikon (aturan sekarang tetap). Pertimbangkan menyederhanakan `WalletTerputus` agar tautan teks tidak dipakai lagi bila tidak ada pemakai. Ikon punya nama aksesibel dan tooltip "Cara menyambungkan". Hub: catat pola bantuan Wallet (ikon) bila belum ada.

## Tidak termasuk
Mengubah isi langkah di popover, aturan siapa boleh menyambungkan, logika Wallet.

## Cara uji Owner
Staging dengan Wallet terputus: Pembayaran karyawan → banner kuning menampilkan ikon bantuan (bukan tautan teks); klik membuka popover dua langkah; tautan "Buka Pengaturan Wallet" bekerja; tampilan sama dengan Pembayaran Supplier. HP 360 dan laptop.

## Dependensi dan bukti
Tangkapan HP dan laptop dari data sintetis; tes Playwright memeriksa ikon ada dan tautan teks lama tidak ada.
