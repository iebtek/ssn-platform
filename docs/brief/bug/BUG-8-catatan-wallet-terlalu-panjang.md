# BUG-8: Catatan Wallet memuat tautan dan nomor Faktur

> Temuan Owner 7 Des saat tes TES di Staging. Modul Finance. ACC dikerjakan Owner 7 Des (1 B, 2 A, 3 A).

- **Cara melihat:** bayar satu Faktur dengan Wallet nyala, buka catatan record di aplikasi Wallet.
- **Sekarang:** barang, supplier, nomor Faktur, nomor pembayaran (BYR), lalu tautan Laporan.
- **Diminta Owner:** tanpa tautan dan tanpa nomor Faktur.
- **Keputusan Owner 7 Des:** nomor BYR tetap ada sebagai penanda anti-dobel; nama pengguna SSN **tidak** ditulis. Hasil: `<barang> · <supplier> · BYR-…`. Pembayaran lama yang belum terkirim juga tidak boleh membawa tautan atau nomor Faktur; record yang menunggu pencocokan tetap dicocokkan dengan catatan yang dulu dikirim.
- **Perhatikan:** pencocokan kiriman memakai catatan yang sama persis (`supabase/functions/wallet-kirim/kirim.ts`), jadi catatan harus tetap unik per pembayaran. Teks "Akan dicatat" di dialog Bayar ikut disesuaikan. Maksimum 255 karakter.
- **Acuan:** `docs/modul/finance/DEV-P14c-3.md` (bagian Kontrak Wallet).
