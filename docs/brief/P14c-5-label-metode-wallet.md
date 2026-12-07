# P14c-5: Metode bayar menjadi label Wallet; kirim sebagai Pengeluaran biasa

> Dibuat PM 7 Des 2026, ACC Owner (Q1–Q5 ya, lalu 1 A). Cabang `codex/p14c-5`: dari `origin/codex/p14c-4` digabung `origin/codex/p14c-3-staging`. Bila keduanya sudah di `main`, pakai `origin/main`. Hanya ke Staging.
> Menggantikan aturan lama "jenis selalu Transfer" dan "tanpa label" di brief P14c-3 dan PRD.

1. **Pengeluaran biasa.** `wallet-kirim` tidak lagi mengirim `transfer` (`pairingMode`). Jumlah tetap negatif. Penerima tetap kosong. Pencocokan sebelum kirim ulang tetap berjalan.
2. **Label.** `labelIds` berisi satu label sesuai metode pembayaran: `QRIS`, `Transfer`, `Tunai`. Cari id lewat daftar label Wallet menurut nama (abaikan besar-kecil huruf dan spasi tepi). **Jangan membuat label.**
3. **Label tidak ada** (atau lebih dari satu yang cocok): jangan kirim; status Gagal dengan pesan "Label Tunai tidak ada di Wallet" (sesuai metodenya). **Coba lagi** membaca ulang daftar label.
4. **Dialog Bayar:** kotak "Akan dicatat" mendapat baris **Label** di antara Kategori dan Catatan, ikut berubah saat metode diganti. Hapus kalimat "Di Wallet semua metode dicatat sebagai Transfer." Tidak ada perubahan tampilan lain.
5. **Wallet tiruan** menyediakan daftar label (termasuk keadaan label hilang) dan menyimpan isi kiriman supaya tes memeriksa `labelIds` serta tidak adanya `transfer`.

## Selesai bila
Tes membuktikan butir 1–4 untuk ketiga metode; typecheck, lint, test, build, SQL, dan Playwright terkait lulus. Perbarui runbook aktivasi (Owner membuat tiga label lebih dulu) dan tulis `docs/modul/finance/DEV-P14c-5.md` serta `QA-P14c-5.md`. Pastikan dari dokumentasi API resmi bahwa field label bernama `labelIds`. **Wallet TIRUAN saja.**
