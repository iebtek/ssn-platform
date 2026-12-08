# BUG-9: Popup Atur dokumen kurang rapi

> Temuan Owner 8 Des 2026 (chat Broadcast). Kecil (tampilan). Ditampung sampai Owner "selesai tes". Mockup di-ACC Owner 8 Des (1 A, 2 A).

**Cara melihat:** Head Office › Dokumen › tombol **Atur** pada salah satu dokumen.

**Kondisi sekarang:** `docs/modul/hrd/referensi-popup-dokumen/1-popup-sekarang.png`. Empat tombol "Berlaku untuk" besar dan tidak sama tinggi (Central Kitchen terlipat), kotak centang bawaan browser tanpa penjelasan.

**Hasil diminta:** mengikuti mockup yang di-ACC: `docs/modul/hrd/referensi-mockup/mockup-popup-atur-dokumen.html` (**Usulan A**: pilihan satu baris, HP 2 × 2; pilihan aktif **hitam** seperti Supplier; dua centang dalam satu kotak berpenjelasan; popup Template berketerangan. Usulan B tidak dipakai). Perilaku simpan tidak berubah.

**Acuan kode:** fungsi `Atur` di `apps/web/app/head-office/dokumen/page.tsx`; pola pilihan satu baris: "Termin pembayaran" di `apps/web/app/central-kitchen/supplier/page.tsx`.
