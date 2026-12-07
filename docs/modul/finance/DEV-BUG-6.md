# DEV BUG-6 — Tombol Cek harga

`segarkanNota` memakai daftar Faktur untuk menentukan apakah perlu memeriksa status dan memilih ID. Sesudah Simpan Final, daftar bisa diperbarui dari salinan yang belum memuat Faktur baru. Detail tetap punya Faktur dan status `menunggu_baca`, tetapi pemeriksaan berkala berhenti. Edge Function dan database lokal sudah menyelesaikan pembacaan ketika gejala muncul.

Pemeriksaan berkala kini memakai gabungan ID yang menunggu dari daftar dan dari detail terbuka. Set mencegah ID ganda. Alur simpan, perpindahan halaman, dan hak akses tindakan memakai perilaku yang sudah ada.
