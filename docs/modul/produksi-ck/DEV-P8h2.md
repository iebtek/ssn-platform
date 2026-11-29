# DEV P8h2 — Cetak dan WhatsApp Produksi

- Cetak Rencana dan Log memakai `KopCetak` Snara Food, seperti PO dan Nota.
- Rencana yang sudah tersimpan dan boleh dicetak memakai `TindakanCetak`. Menu memuat Cetak lalu Kirim ke WA. Penerima mulai kosong, dengan pesan untuk tim dapur yang bisa disunting.
- Rencana prototipe memakai satu dokumen per tanggal. Nama lampiran memakai `Rencana-RP-YYYYMMDD.pdf`. PDF mengambil isi dari halaman Cetak Rencana yang sama, dengan jam cetak WIB.
- Aturan cetak Rencana memakai satu kelas akar bersama aturan cetak Log supaya pembuat PDF bersama membaca seluruh tata letak Rencana.
- Aturan tampilan dokumen cetak dipisah dari aturan latar `body`. Saat build menggabungkan keduanya ke dalam selector `:is(...)`, pembuat PDF tidak menemukan aturan untuk menampilkan dokumen.
