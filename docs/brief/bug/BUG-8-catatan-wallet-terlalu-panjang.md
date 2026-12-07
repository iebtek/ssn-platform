# BUG-8: Catatan Wallet memuat tautan dan nomor Faktur

> Temuan Owner 7 Des saat tes TES di Staging. Modul Finance. Kecil, ditampung sampai "selesai tes".

- **Cara melihat:** bayar satu Faktur dengan Wallet nyala, buka catatan record di aplikasi Wallet.
- **Sekarang:** barang, supplier, nomor Faktur, nomor pembayaran (BYR), lalu tautan Laporan.
- **Diminta Owner:** tanpa tautan dan tanpa nomor Faktur.
- **Menunggu keputusan Owner:** (1) nomor BYR tetap ada sebagai penanda anti-dobel; (2) nama pengguna SSN yang membayar ditulis di catatan.
- **Perhatikan:** pencocokan kiriman memakai catatan yang sama persis (`supabase/functions/wallet-kirim/kirim.ts`), jadi catatan harus tetap unik per pembayaran. Teks "Akan dicatat" di dialog Bayar ikut disesuaikan. Maksimum 255 karakter.
- **Acuan:** `docs/modul/finance/DEV-P14c-3.md` (bagian Kontrak Wallet).
