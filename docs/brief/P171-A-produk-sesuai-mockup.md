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

## Tidak diubah (keputusan Owner: aplikasi yang benar)
Tinggi Cari dan Kolom 36; daftar Master Resep ringkas (kode di bawah nama, pemakaian "n pemakai"); satuan resep dan produk dipilih sendiri. Popup "Tampil terjadwal" tidak dikerjakan (menunggu mockup). Menu yang belum dibuat tidak dibangun.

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
