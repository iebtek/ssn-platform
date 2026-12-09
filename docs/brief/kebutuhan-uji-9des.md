# Kebutuhan revisi uji Owner 9 Des (HRD, Dokumen, onboarding)

> Hasil sesi tanya-jawab PM#1 dengan Owner, 9 Des 2026. Gambar: `docs/modul/hrd/referensi-uji-9des/`. Status: **final**, lalu mockup, lalu brief. Kebutuhan disetujui Owner 9 Des. Seluruh pengerjaan (mockup, brief, agent) dipegang **PM#1** (Owner 9 Des, supaya tidak ada yang terlewat). Mockup dulu, baru brief.

## Sudah jalan
- **BUG-12** (penghalang): Aktifkan kembali memulihkan akun yang dicabut tombol lama, semua peran. C#3, `codex/bug12`.

## A. HRD (PM#1)
1. **Tolak Daftar karyawan baru** (108): tombol Tolak selalu aktif; klik → alasan wajib; alasan tampil ke karyawan. Tidak ada pengajuan menggantung.
2. **Banner Pengajuan perubahan** (113): tampil hanya saat Menunggu atau Ditolak (dengan alasan). Disetujui tidak tampil.
3. **Onboarding di Beranda karyawan** (110, 111): kartu progres langkah seperti mockup lama 111, tiap langkah bisa diklik (SPK, dokumen), hilang setelah selesai. Ganti pengingat kecil P22.
4. **Siapa ikut onboarding**: karyawan dari Daftar baru yang disetujui **dan** karyawan yang ditambah HRD langsung.
5. **Tombol aksi tabel** (117–119): Broadcast, Sumber dokumen, Laporan Pembayaran, Data Karyawan, Dokumen ikut hub (`AksiBaris` + `ikonAksi`, ikon 32 px + tooltip; >2 aksi menu ⋯). Ikon baru: ingatkan, lihat bukti, atur (bukan ikon Kolom).
6. **Tombol kembali** (112): pola CK `KembaliInduk` (panah ←, teks abu, tanpa garis bawah). Tambah aturan tombol kembali ke hub.

## B. Area P24 (PM#1)
7. **Dialog Sumber dokumen** (115 vs 116) dan **Atur dokumen** (114) disamakan dengan mockup `mockup-sumber-dokumen.html` bagian 2, 3, 4, 7b: Berlaku untuk segmented hitam, saklar Wajib/Ikut onboarding/Sumber Template SPK (komponen saklar bersama baru + hub), garis pemisah kepala/kaki, Uji link hijau/merah di bawah tombol, konfirmasi Nonaktifkan menyebut nama + jumlah dokumen, dialog terpisah "Tidak bisa dinonaktifkan" untuk Template SPK, Nonaktifkan mati pada Template SPK.
8. **Atur dokumen**: hapus status "Belum tampil" + Terbitkan; dokumen langsung tampil dengan aturan bawaan kategori (sesuai mockup 6).
9. **Kop SPK** (109): logo Seblak Ngambek (`/brand/logo.png`), nama "Seblak Ngambek", keterangan HRD, warna merah aplikasi. Kop cetak CK tidak berubah kecuali diminta.
10. **Pembaruan karyawan lama** (sekali pakai, tanpa menu): saat Prod HRD live, semua karyawan aktif lama otomatis mendapat 3 tugas: baca Peraturan Seblak Ngambek terbaru, baca SOP kelompoknya, tanda tangan SPK. Dipasang PM saat rilis (skrip/migrasi), bukan tombol HRD.
11. **SPK karyawan lama**: SPK yang ditandatangani saat itu = **SPK versi 1** (SPK lama tidak dicari). Versi berikutnya tersimpan sebagai riwayat.

## C. Masuk M4 Absensi (aturan bisnis, belum dibangun)
12. Absen masuk tetap bebas. **Absen pulang terkunci** sampai karyawan menuntaskan: baru = langkah 1–4 onboarding (data diri, baca Peraturan, baca SOP, tanda tangan SPK); lama = 3 tugas butir 10. Berlaku sejak hari pertama, termasuk hari Prod live (tanpa masa tenggang). Langkah HRD (5–7) tidak mengunci.
- Prasyarat live: dokumen Peraturan, SOP per kelompok, dan template SPK sudah final di Drive sebelum hari-H, karena semua karyawan wajib membacanya hari itu.

## Tambahan Owner 9 Des
- **Tombol Sinkron sekarang** hanya di **Sumber dokumen**; dihapus dari halaman Dokumen (tidak redundan). Hasil sinkron tetap tampil lewat Sumber dokumen.
- **Semua tombol mockup dan layar baru wajib memakai pola CK yang sudah dikunci** (ikon polos ghost 32 px, tooltip merah, hanya ikon di `ikonAksi`, Tolak = gaya Void CK). Dilarang membuat gaya/ikon baru; bila CK tidak punya acuan, tanyakan Owner.

## P30 (Owner 9 Des, mockup di-OK)
- Menu Sumber dokumen digabung ke Dokumen (tombol Kelola kategori + Sinkron di header). Layar baca dokumen dibenahi. Brief: `docs/brief/P30-hrd-dokumen-satu-menu-layar-baca.md`; dimulai setelah P29 digabung.
