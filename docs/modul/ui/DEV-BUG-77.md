# DEV-BUG-77 · Popup detail Pengajuan saya

## Tujuan
Merapikan isi popup detail pengajuan agar Crew, HRD, dan Finance dapat membaca label, nilai, alasan, pemeriksaan, catatan, dan bukti dalam sekali lihat.

## Perubahan

1. `DetailPengajuan` kini memakai konstanta bersama `wadahKeputusan`, `kepalaKeputusan`, `isiKeputusan`, dan `kakiKeputusan` untuk kepala, isi bergulir, dan kaki popup.
2. Kepala popup memuat judul, `StatusPengajuan` berikon, dan kontrol X yang sudah disediakan komponen Dialog.
3. Rincian memakai satu `dl` berurutan. Baris Jam, Yang tidak masuk, Penerima, dan Nominal hanya muncul bila datanya ada.
4. Alasan pengaju berada di kotak muted. Mode hanya-lihat memisahkan informasi dan catatan ke kotak bergaris serta mengelompokkan bukti di bawah judul Bukti.
5. Mode keputusan tetap mempertahankan isian penerima, catatan, galat, dan kaki aksi yang dipasang oleh `verifikasi-pengajuan`.
6. Judul sementara blok info disimpan satu kali di `judulInfoPengajuan` dan mudah diganti setelah keputusan Owner.
7. Asersi P40 dan P57 memeriksa label serta nilai secara terpisah.
8. `tests/p127-popup.spec.ts` menambah uji Kompensasi/Perizinan tanpa bukti dan Banding dengan bukti. Nilai info memakai data sistem `Sakit ke-2 bulan ini` dan `Koreksi masuk TF 2`.
9. Design System diperbarui pada bagian Kontrol tutup popup dan Popup keputusan.

## Contoh pola yang ditiru
Tata letak popup keputusan mengikuti `apps/web/app/central-kitchen/_bersama/dialog-keputusan.ts` dan pemakaiannya pada `head-office/periksa-foto/dialog-alasan.tsx`. Tidak dibuat komponen baru.

## Catatan
Tangkapan QA yang memuat blok info ditunda sampai Owner menetapkan judul blok tersebut. Tidak ada paket baru atau perubahan database.
