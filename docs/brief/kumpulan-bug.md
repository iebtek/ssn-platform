# Kumpulan bug

Antrean temuan Owner yang akan dikerjakan bersama ketika ada temuan lain. Status paket per 6 Desember 2026: ditunda. Prioritas saat ini pengembangan fitur.

## 1. Detail PO menampilkan tulisan sebelum dialog WhatsApp terbuka

- **Dilaporkan Owner** pada 6 Desember 2026. [Gambar bilah aksi saat tulisan muncul](../modul/produksi-ck/referensi-kumpulan-bug/po-kirim-wa.png).
- **Cara melihat** — Buka detail Purchase Order, lalu klik **Kirim ke WA**. Saat dialog sedang dimuat, tulisan “Menyiapkan dialog WhatsApp…” muncul di bawah bilah Total pesanan. Dialog kemudian terbuka.
- **Hasil yang diminta** — Sejak tombol diklik hingga dialog berbagi terbuka, bilah Total pesanan tetap pada tempatnya tanpa baris tulisan tambahan di bawahnya. Cek pembukaan pertama saat pemuatan lambat, kemudian tutup dan buka kembali dialog dari PO yang sama.
- **Acuan kode** — `apps/web/app/central-kitchen/_bersama/kirim-wa.tsx`, teks sementara saat komponen dialog dimuat. Status: menunggu pengumpulan temuan berikutnya.
