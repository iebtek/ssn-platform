# BUG-69 Tab Komponen Gaji: isian belum disimpan hilang dan sub-tab tidak masuk alamat

**Jenis:** bug kecil (ditampung, belum dikerjakan). **Ditemukan:** peninjau kedua P101, 16 Des 2026; kode dicek Orchestrator, perilaku runtime belum diuji.

**Tujuan:** menu Komponen Gaji (hasil P101) tidak membuat pengguna kehilangan isian tanpa sadar dan tombol Kembali berperilaku wajar.

## Cara melihat
1. Login Owner, HRD atau Manager, buka HRD > Gaji > Komponen Gaji, tab **Tarif gaji**.
2. Ubah satu isian Tarif umum atau Per karyawan tanpa menyimpan.
3. Pindah ke tab **Seblak Berkah**, lalu kembali ke **Tarif gaji**: isian yang belum disimpan kemungkinan hilang (dugaan dari kode: isi tab yang tidak aktif dilepas).
4. Pindah sub-tab Tarif umum ke Per karyawan, lalu tekan Kembali di browser: sub-tab tidak kembali karena tidak masuk alamat.

## Hasil diminta
- Isian yang belum disimpan tidak hilang saat pindah tab atas (tetap terpasang tetapi disembunyikan), atau pengguna diberi peringatan bila ada perubahan belum disimpan.
- Sub-tab ikut alamat (`?sub=`) dan alihan dari alamat lama membawa sub-tab bila ada; atau tulis di DEV bahwa ini sengaja.
- Catatan: Finance tidak punya menu ini lagi, tetapi masih bisa memanggil fungsi server tarif secara langsung; sesuai brief P101 (tanpa mengurangi hak server), bukan jaminan keamanan.

## Acuan kode
- `apps/web/app/head-office/komponen-gaji/page.tsx` baris ~12-34 (`Tabs`, `pilihTab`, dua `TabsContent`)
- `apps/web/app/head-office/komponen-gaji/` (tarif-gaji.tsx, seblak-berkah.tsx)
- Brief dan DEV: `docs/modul/hrd/DEV-P101.md`
