# BUG-21 · Impor omzet Majoo: konfirmasi lewat popup dan peringatan menimpa

**Tujuan:** HRD sadar apa yang akan berubah sebelum data omzet disimpan atau ditimpa.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
Setelah berkas Majoo dipilih, pratinjau tampil di halaman dan Simpan langsung ada. Owner minta popup konfirmasi dulu sebelum disimpan. Selain itu tidak ada peringatan bahwa impor ulang menimpa data (fakta kode: kunci tanggal + Outlet, `on conflict do update`, nilai lama tidak disimpan; tanggal di luar berkas tidak disentuh; Abaikan tetap).

## Cara melihat
HRD › Jadwal › Pengaturan jadwal › Omzet Majoo › Pilih berkas Majoo, pilih berkas, lihat hasilnya; lalu impor berkas yang sama lagi.

## Hasil diminta
1. **Keputusan Owner (Q1 A):** popup berisi ringkasan per Outlet (nama berkas, Cocok/Beda, hitung vs file, tiga angka: Hari baru / Akan menimpa / Sama) dan peringatan "data omzet lama pada tanggal dan Outlet yang sama akan ditimpa". Simpan hanya dari popup, aktif bila semua Cocok.
2. Angka "Akan menimpa/Sama" dihitung dari data tersimpan (perlu RPC/baca tambahan); mockup M1 di `mockup-revisi-uji-alur1.html` jadi acuan tampilan. Di HP popup jadi lembar penuh.
3. Tes: impor dua kali, hari baru vs menimpa vs sama terhitung benar. Hubungan dengan BUG-19 (format berkas): independen.

## Syarat sebelum jalan
Perlu mockup M1 disetujui Owner sebelum diluncurkan.

## Tangkapan

Tangkapan hasil impor (data omzet asli) di luar repo: `referensi-lokal/uji-alur1/` di laptop, berkas omzet-pratinjau-cocok.png.
