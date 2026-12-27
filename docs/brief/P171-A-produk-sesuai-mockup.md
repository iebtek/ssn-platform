# P171-A · Layar Produk Outlet sama dengan mockup (cabang `codex/p171-a`)

**Tujuan:** Master Resep, Produk Ekstra, Produk Utama dan Produk Paket bekerja seperti mockup yang disetujui Owner. Owner `LOCK P171` 27 Des 2026.

`P171-B` (agent lain) memegang Daftar Outlet, Bahan Baku dan Inventori Stok. Jangan mengubah folder menu itu.

## Acuan (di laptop, baca saja, jangan disalin ke repo)
- Mockup berjalan: `http://127.0.0.1:8971/prototipe/outlet/<menu>/` (bila mati, sajikan `/Users/iebtek/Documents/claude-project/acuan-p146/hasil-bangun` di port 8971). Sumber: `acuan-p146/kode-prototipe/outlet/`.
- `/Users/iebtek/Documents/claude-project/audit-outlet-27des/AUDIT.md` (bukti berkas dan baris tiap beda) dan `keputusan-owner.md`.

## Diminta
Perbaiki nomor audit: **10, 12, 13–18, 20–30, 33, 42–51, 53, 54, 57, 58, 70–76**. Yang utama:
1. Bahan resep dan Master Resep dipilih lewat **popup daftar** (cari, centang banyak, Terapkan), bukan dropdown. Berlaku di Master Resep, pilihan inventori Ekstra dan Produk Utama.
2. Produk Paket lima langkah: Informasi (termasuk Deskripsi), Isi paket, Harga, Pilih Outlet, Periksa. Harga menampilkan total satuan, hemat, margin dan rincian modal.
3. **Lanjut** menahan isian yang belum lengkap seperti mockup, dengan **Lewati** di tempat yang sama.
4. Rincian harga modal per outlet, peringatan outlet belum siap, modal lama dan baru di popup Terapkan.
5. Menghapus yang masih dipakai langsung ditolak dengan daftar pemakai. Salin kelompok sesudah form diubah minta konfirmasi. Kelompok ekstra baru kosong, pilihan bisa dilipat.
6. Aksi di HP satu tombol titik tiga (termasuk Master Resep).

Ditambah perintah Owner:
- Urutan menu Produk: Master Resep, Produk Ekstra, Produk Utama, Produk Paket.
- **Saklar Tampil di kasir pada Produk Ekstra dihapus** (Owner `1a`): kelompok ekstra tampil bila dipakai produk yang tampil. Ubah server seperlunya lewat migrasi baru (nomor lebih baru dari `main`) tanpa menghapus data, dengan pgTAP. Bila aturan lain bertentangan (jadwal terbit ekstra, kelompok wajib, saringan status), berhenti dan tanya.
- Tinggi isian Harga Kasir sama dengan tombol Harga saluran, **36**, di semua pemakainya.
- Hilangkan keterangan "Mengubah versi terjadwal..." yang ganda.
- Pesan "Outlet masih dipakai paket" menjelaskan sebabnya: paket berlaku di Semua Outlet termasuk outlet baru, sedangkan produk disetel Sebagian; sebut cara membereskannya.

Tabel ringkas (Owner 27 Des, "yang jelas eksekusi"): di daftar Produk Utama, Ekstra dan Paket, kolom **Dijual di outlet** menjadi "n outlet" atau "Semua outlet"; daftar lengkap tetap terbuka saat diketuk atau disorot (`_produk/sel-outlet.tsx`).

## Popup "Tampil terjadwal" (disetujui Owner 27 Des)
Di Produk Utama, Paket dan Ekstra (judul "Tampil terjadwal") serta Master Resep (judul "Diterapkan terjadwal"):
- Sudah pernah berlaku: keterangan "<waktu WIB>. Versi lama tetap tampil sampai waktunya." (Master Resep: "tetap dipakai"), lalu **Yang akan berubah** berisi poin singkat seperti "Harga Kasir Rp15.000 menjadi Rp16.000", nama, outlet ("Semua outlet" atau "n outlet"), Master Resep yang dipakai, Kelompok Ekstra, isi paket, pilihan baru atau dihapus, takaran resep.
- Belum pernah berlaku: "<waktu WIB>. Belum tampil sampai waktunya." lalu **Produk rilis** (Master Resep: "Belum dipakai" dan **Resep rilis**).
Acuan: mockup `_layar/produk/_bersama/{terbit-ui,beda}` dan gambar di bawah. Perbarui Design Hub dengan pola popup ini. Uji kedua keadaan.

![Ada perubahan](../modul/outlet/referensi-p171-popup/ada-perubahan.png) ![Produk rilis](../modul/outlet/referensi-p171-popup/produk-rilis.png)

## Tidak diubah (keputusan Owner: aplikasi yang benar)
Tinggi Cari dan Kolom 36; daftar Master Resep ringkas (kode di bawah nama, pemakaian "n pemakai"); satuan resep dan produk dipilih sendiri. Menu yang belum dibuat tidak dibangun.

## Tes yang boleh diubah
Hanya asersi yang menguji alur lama yang diganti di atas (dropdown pilih bahan, empat langkah Paket, saklar Ekstra, urutan menu, dua ikon aksi HP, tinggi 32). Sebut tiap asersi (lama ke baru). Asersi aturan bisnis, hak akses dan harga tidak boleh dilonggarkan.

## Cara uji Owner (Staging, HP dan laptop)
1. Master Resep baru: **Tambah bahan** membuka popup daftar.
2. Produk Paket baru: ada lima langkah.
3. Produk Ekstra: tidak ada saklar Tampil di kasir.
4. Menu samping: urutan Produk sesuai.

## Bukti
- Tiap nomor audit: tangkapan **berdampingan mockup dan hasil** (1280 dan 360, data buatan) di `docs/modul/outlet/qa-screenshot/p171-a/`; `QA-P171-A.md` memuat tabel nomor, status (sesuai / belum / tidak bisa, beserta sebab).
- Tes browser yang mengukur alur baru, `test-db`, typecheck, lint, tes, build lewat `scripts/lokal/jalur.mjs` jalur sendiri. Perintah yang butuh Docker, jaringan atau menulis di luar worktree dijalankan dengan permintaan persetujuan eskalasi biasa; bila ditolak, laporkan. Matikan Supabase sesudahnya.
- Jangan menulis Owner sudah menguji apa pun. Yang tidak diukur ditulis belum diukur.
