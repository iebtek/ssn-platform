# BUG-2: Pesan error teknis berbahasa Inggris di dialog Bayar

> Temuan Owner 7 Des (pratinjau P14c-2). Modul Finance. Kecil (teks), ditampung sampai "selesai tes".

- **Cara melihat:** Pembayaran Supplier › centang Faktur › Bayar, saat data pilihan bayar gagal dimuat.
- **Sekarang:** kotak merah menampilkan pesan mentah server, mis. "Could not find the function public.fin_pilihan_bayar(data) in the schema cache".
- **Diminta:** pesan singkat berbahasa Indonesia (mis. "Pilihan bayar belum bisa dimuat. Coba lagi."), rincian teknis hanya ke log. Berlaku juga untuk "Metode bayar belum bisa dimuat" di Supplier dan Pengaturan Wallet.
- **Acuan kode:** dialog Bayar di `apps/web/app/head-office/pembayaran-supplier/`; pola pesan gagal yang sudah ada di layar CK lain.
- **Gambar:** `docs/modul/finance/referensi-kumpulan-bug/bug-2-pesan-teknis-dialog-bayar.png`
- Catatan PM: penyebab gagalnya sendiri (fungsi belum ada di database Staging) bukan bug kode; migrasi cabang belum dipasang ke Staging.
