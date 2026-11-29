# DEV P8h2 — Cetak dan WhatsApp Produksi

- Cetak Rencana dan Log memakai `KopCetak` Snara Food, seperti PO dan Nota.
- Rencana yang sudah tersimpan dan boleh dicetak memakai `TindakanCetak`. Menu memuat Cetak lalu Kirim ke WA. Penerima mulai kosong, dengan pesan untuk tim dapur yang bisa disunting.
- Rencana prototipe memakai satu dokumen per tanggal. Nama lampiran memakai `Rencana-RP-YYYYMMDD.pdf`. PDF mengambil isi dari halaman Cetak Rencana yang sama, dengan jam cetak WIB.
- Aturan cetak Rencana memakai satu kelas akar bersama aturan cetak Log supaya pembuat PDF bersama membaca seluruh tata letak Rencana.
- Aturan tampilan dokumen cetak dipisah dari aturan latar `body`. Saat build menggabungkan keduanya ke dalam selector `:is(...)`, pembuat PDF tidak menemukan aturan untuk menampilkan dokumen.

## Revisi owner — PRD 198

- Dialog bersama PO, Nota, dan Rencana memakai `(pointer: coarse)` untuk mengenali perangkat yang utamanya dikendalikan dengan sentuhan. Lebar jendela tidak menentukan cara kirim. Media query yang sama menyembunyikan petunjuk WhatsApp Web di HP.
- Laptop langsung mengunduh PDF dan membuka WhatsApp Web dengan pesan yang sudah diisi. Nomor boleh kosong untuk memilih chat di WhatsApp Web. Nomor yang diisi harus valid sebelum PDF diunduh. Pengguna melampirkan PDF sendiri.
- HP tetap memakai menu bagikan untuk PDF dan teks jika peramban mendukung berbagi berkas. HP tanpa dukungan tersebut tetap memakai jalur unduh dan `wa.me` dengan nomor valid.
