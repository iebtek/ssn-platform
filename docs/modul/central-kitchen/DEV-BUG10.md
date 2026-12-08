# DEV BUG-10 — Tidak layak saat Simpan packing

CI P21k run `48041575558` percobaan 4 menunjukkan kemasan tersimpan sebagai 3 Layak jual dan 0 Tidak layak. Tes lama tidak memeriksa nilai form setelah ketik atau isi RPC, sehingga bukti CI belum menunjukkan kapan angka menjadi 0. P21l sudah beralih ke ketikan pengguna dan menambahkan pemeriksaan form dan RPC.

## Jalur angka

- `InputAngka` meneruskan nilai hasil format ke pembungkus `Angka`. Form Log memperbarui kolom `gagal` pada baris kemasan lewat pembaruan state fungsional.
- Pemilih foto mengompresi foto secara asinkron, lalu memperbarui `fotoQC` pada state packing terkini. Simpan diblokir saat kompresi berlangsung.
- Saat pengguna mengonfirmasi Simpan packing, aplikasi mengunggah foto lalu meneruskan `layak_jual` dan `tidak_layak` per kemasan ke `ck_simpan_packing`. Baca ulang Log mengembalikan rincian packing dan tautan Stok Terbuang.

## Bukti lokal

Tes penjaga memakai foto PNG fiktif, penyimpanan lokal, dan RPC nyata. Urutan yang diuji pada Chromium 360 dan WebKit 360 ialah angka → Catatan → foto, foto → angka → Catatan, ketik cepat dan Backspace saat decode foto ditahan, serta pengisian angka dengan `fill()` seperti tes lama. Setelah fokus pindah dan foto diproses, form dan ringkasan tetap menunjukkan satu kemasan Tidak layak. Data relevan yang dicatat dalam permintaan dari setiap skenario.

```json
{
  "data": {
    "baris": [{ "layak_jual": 3, "tidak_layak": 1 }],
    "catatan_qc": "Satu kemasan sobek"
  }
}
```

Tes juga memeriksa bahwa varian benar dan satu referensi foto dikirim. Baca ulang Log membuktikan jumlah total 4, 3 layak dan 1 tidak layak, serta adanya Stok Terbuang. Saldo kemasan layak bertambah 3.

Hilangnya angka belum berhasil direproduksi. P11l kini memeriksa ulang kedua nilai, ringkasan dari state, catatan, dan referensi foto setelah upload serta sebelum membaca hasil simpan. Aplikasi dan database tidak diubah. Keberadaan foto atau Catatan saja tidak cukup untuk menyimpulkan bahwa tidak layak harus bernilai positif, sehingga penjaga server baru tidak ditambahkan.

Satu ulangan P11l awal di WebKit berhenti pada PO, sebelum Packing. Snapshot menunjukkan harga satuan salah satu baris kosong sesudah pengisian lewat `fill()` dan validasi harga mencegah Final. Pengisian jumlah dan harga PO di spes ini kini memakai ketikan pengguna dengan asersi nilai sebelum klik Final. Temuan PO tersebut tidak menunjukkan kapan angka Tidak layak pada kejadian CI berubah.
