# BUG-77 · Popup detail "Pengajuan saya" belum rapi (cabang `codex/bug-77`)

**Tujuan:** isi popup pengajuan bisa dibaca sekali lihat oleh crew, HRD, dan Finance: tiap nilai punya label, alasan dan bukti punya tempat sendiri, tanpa kalimat lepas.

Status: **Locked** Owner 22 Des 2026 (`LOCK BUG-77`) atas galeri mockup di bawah. Temuan uji Owner pada Staging saat Passed P127 dan P128. Tanpa Production.

## Cara melihat
1. Staging, masuk sebagai peran Crew/Outlet, menu **Pengajuan saya**.
2. Buka detail satu pengajuan **Kompensasi** dan satu **Banding** (ikon lihat di baris).

## Yang terlihat (Owner)
- Baris isi berupa kalimat lepas `Label · nilai`, tanpa struktur, jarak antarbaris longgar.
- Detail Kompensasi menyisakan ruang kosong di bawah isi.
- Detail Banding: teks alasan dan tombol "Lihat bukti 1" menggantung tanpa pengelompokan.

## Hasil diminta
Berlaku untuk **semua pemakai** `DetailPengajuan`: Pengajuan saya, Verifikasi pengajuan (Setujui/Tolak), dan detail Kompensasi di Finance. Galeri yang disetujui menampilkan ketiganya (nomor 9, 10, 13), jadi batas lama "popup keputusan di luar lingkup" diganti.

1. **Kepala:** judul, status berikon, lalu X kanan atas, sama di mode hanya-lihat dan keputusan.
2. **Rincian:** satu `<dl>` label-nilai: Pengaju, No. pengajuan, Tanggal, Jenis, lalu Jam → Yang tidak masuk → Penerima → Nominal. Baris hanya tampil bila datanya ada.
3. **Alasan pengaju** di kotak muted.
4. **Mode hanya-lihat:** Informasi pemeriksaan dan Catatan pemeriksa di kotak bergaris terpisah; tombol bukti di kelompok **Bukti**. Kelompok tidak tampil bila kosong.
5. **Mode keputusan:** isian penerima, catatan, galat, dan kaki aksi tidak berubah.
6. **Hub** (`docs/panduan/design-system/index.html`): perbarui bagian "Kontrol tutup popup" dan "Popup keputusan" dengan pola ini, ukuran terukur, keadaan (laptop/HP, terang/gelap, tanpa bukti, alasan panjang), semua pemakai, dan jalur mockup.

Pakai konstanta `wadahKeputusan`, `kepalaKeputusan`, `isiKeputusan`, `kakiKeputusan` yang ada tanpa mengubah isinya, karena dipakai popup lain. Tidak membuat komponen baru.

## Acuan kode
- `apps/web/app/outlet/pengajuan-saya/bersama.tsx` · `DetailPengajuan`. Pemakai: `verifikasi-pengajuan/page.tsx`, `transfer-karyawan/page.tsx`.
- Perubahan contoh untuk mockup ada di commit lokal `1886d359` (cabang `codex/mockup-popup-pengajuan`, tidak di-push): `git diff 5e954639 1886d359 -- apps`. Boleh dijadikan awal, tetapi tetap ditinjau sendiri. Jangan menggabungkan cabang itu.
- Periksa nilai nyata kolom `info` di fungsi database. Bila ada nilai yang bukan hasil pemeriksaan sehingga judul "Informasi pemeriksaan" menyesatkan, berhenti dan laporkan.

## Uji
- Tes baru di `tests/p127-popup.spec.ts` atau berkas sejenis, gagal sebelum dan lulus sesudah: pasangan label-nilai untuk Kompensasi dan Banding, urutan rincian, kelompok Bukti ada/tidak ada, serta mode keputusan.
- Sesuaikan tes yang mencari format lama `Yang tidak masuk · …` dan `Penerima · …`: `tests/p40-kompensasi-wallet.spec.ts` (sekitar baris 78) dan `tests/p57-transfer-karyawan.spec.ts` (sekitar baris 174). Asersi harus tetap memeriksa label **dan** nilainya, bukan dihapus atau dilonggarkan. Cari juga pemakai lain.
- Aturan BUG-70 tetap: fokus awal di X, Escape menutup, fokus kembali ke pemicu, tanpa tombol Tutup ganda.
- Tangkapan 1280×720, 360×800, dan 360×520, terang dan gelap, untuk tiga pemakai. Bandingkan per bagian dengan mockup dan tulis daftar bedanya di QA. Isi panjang bergulir, tidak ada yang terpotong.
- Data uji sintetis. Catat di `docs/modul/ui/DEV-BUG-77.md` dan `docs/modul/ui/QA-BUG-77.md`.

## Cara uji Owner
Di Staging, laptop dan HP:
1. Crew, **Pengajuan saya**: buka satu Kompensasi dan satu Banding. Label dan nilai sejajar, alasan di kotak, bukti di kelompok Bukti.
2. HRD atau Owner, **Verifikasi pengajuan**: buka Setujui dan Tolak, lalu tekan **Batal**. Isinya rapi dan isian tetap ada.
3. Finance atau Owner, **Pembayaran karyawan**: buka detail satu Kompensasi.

## Mockup
Disetujui Owner 22 Des 2026. Data sintetis.

| Kompensasi, laptop | Banding, HP |
|---|---|
| [![Kompensasi](../../modul/ui/referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-kompensasi-menunggu-1280-terang.png)](../../modul/ui/referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-kompensasi-menunggu-1280-terang.png) | [![Banding](../../modul/ui/referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-banding-satu-bukti-360-terang.png)](../../modul/ui/referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-banding-satu-bukti-360-terang.png) |

| Verifikasi pengajuan | Catatan pemeriksa, tema gelap |
|---|---|
| [![Verifikasi](../../modul/ui/referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-verifikasi-keputusan-1280-terang.png)](../../modul/ui/referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-verifikasi-keputusan-1280-terang.png) | [![Catatan pemeriksa](../../modul/ui/referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-sakit-catatan-pemeriksa-1280-gelap.png)](../../modul/ui/referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-sakit-catatan-pemeriksa-1280-gelap.png) |

File sumber HTML: `docs/modul/ui/referensi-mockup/batch-22des/bug-77/mockup-popup-pengajuan.html` (25 tangkapan, Sekarang dan Usulan).

## Tangkapan
Dua gambar Owner (Kompensasi dan Banding) memuat nama dan nomor pengajuan Staging, jadi disimpan di luar repo dan tidak disalin ke sini.

## Di luar lingkup
Aturan bisnis pengajuan, teks dan arti status, hak akses, fungsi database, cara membuka bukti, isi popup lain yang memakai konstanta yang sama, dan Production.

## Dependensi
Tidak ada. Asal: BUG-70 (P127), yang X-nya sudah lulus.

## Selesai bila
Butir 1–6 sesuai mockup, tes terkait dan pemeriksaan wajib `AGENTS.md` lulus, DEV dan QA terisi, cabang di-push. Laporkan yang belum terbukti.
