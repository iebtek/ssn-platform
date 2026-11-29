# DEV P8h4 — Hak ubah harga jual

- Harga Produk mengikuti pola Acuan Packing untuk Inventory. `useAkses` menentukan `bolehUbah`. Owner memakai isian yang sudah ada. Manager dan Inventory membaca nominal sebagai teks di tabel yang sama.
- Harga baris Nota mengikuti pola kolom harga pada detail Nota tersimpan. Owner dan Manager bisa mengubah harga saat mengedit Nota. Inventory membaca harga dari master saat barang ditambahkan. Harga yang sudah tercatat di baris tetap dipertahankan saat Inventory mengedit jumlah.
- Bila master belum punya harga, Inventory bisa menyimpan draf. Untuk final, Owner perlu mengisi harga master lalu Inventory menambahkan ulang barang, atau Owner/Manager melengkapi harga di Nota.
- Harga prototipe tersimpan di sesi tab. Integrasi database fase 2 wajib menegakkan PRD 199 lewat RLS dan aturan tulis database. Harga master hanya bisa diubah Owner, harga baris Nota hanya bisa diubah Owner dan Manager.
- P8f mengubah harga master sebagai Owner dan meneruskan sesi tab sebagai Manager untuk menguji harga awal dan perubahan harga Nota. P8g3 mengedit harga master sebagai Owner dan tetap menguji pemilih barang sebagai Inventory. P8c mengecek harga Nota sebagai teks untuk Inventory dan mempertahankan alur draf hingga Void.
