# DEV BUG-1 — Pemuatan dialog WhatsApp

`LampiranWhatsApp` merender teks sementara di alur halaman saat modul dialog dimuat. Di detail PO, teks itu muncul setelah bilah Total pesanan dan menggeser bilah. Sekarang `Suspense` memakai `fallback={null}`, sehingga pemuatan dialog tidak menambah elemen ke halaman.

Komponen ini dipakai oleh PO, Penjualan, dan Rencana Produksi. Faktur di dasar cabang BUG-1 tidak merender dialog WhatsApp karena kondisi `!faktur`. Setelah pemakai Faktur dari P14c digabung, ia memakai perbaikan komponen yang sama.
