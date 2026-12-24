# DEV P143 · Tahap Log Produksi dan warna langkah

Cabang `codex/p143`. Brief: `docs/brief/P143-tahap-log-dan-warna-langkah.md`.

## A. Tahap Log Produksi
- Satu fungsi tampilan: `tahapTampilanLog` di `packages/domain/src/produksi/log.ts`. Status database dan aturan boleh packing tetap memakai status asli.
- Tahap sekarang: Dimasak → Dipacking → Periksa → Selesai, plus Void. "Periksa" berwarna ungu berikon papan bercentang.
- Label berubah di: detail Log (kepala, baris tahap, pesan simpan, kalimat Periksa), daftar Log dan saringan Status, kartu Produksi hari ini, Layar produksi (urut Dipacking, Periksa, Belum dicatat, Selesai), cetak Log, detail Rencana Produksi (keterangan baris), dan Beranda CK.
- Pilihan "Dimasak" di saringan dan angka "sedang dimasak" di Beranda dihapus.
- Migrasi `20261225000000_p143_ck_beranda_tahap.sql` mengganti isi `public.ck_beranda`: hanya menambah `tahapDipacking`, `tahapPeriksa`, dan `bisaDikemas`. Data, kunci lama, dan `ck.ck_beranda` tidak diubah.
- `UmpanProduksi` (`rencana-produksi/tampilan.tsx`): pesan hijau dan peringatan kuning sekarang dua kotak. Komponen ini bersama, jadi layar lain yang memakainya (termasuk yang mengirim "Alasan Void" sebagai peringatan) ikut terpisah.

### Catatan untuk PM
- Void tidak menghapus packing tersimpan, jadi Log Void yang punya packing menampilkan Dipacking abu-abu.
- Kalimat Periksa menyebut "dan packing" hanya bila memang ada packing.

## B. Warna langkah
- Kelas di satu tempat: `apps/web/app/_kerangka/warna-langkah.ts`.
- Dipakai di `_bersama/status-dokumen.tsx`, `faktur-pembelian/progres-nota.tsx`, `_hrd/absensi/stepper.tsx`, `_hrd/progres-onboarding.tsx`, `head-office/periode-gaji/periode.tsx`, `head-office/data-karyawan/form-pengajuan.tsx`, `masuk/pendaftar/page.tsx`.
- `status-dokumen.tsx`: karena Log kini punya 4 sampai 5 tahap, di ruang sempit nama tahap yang tidak aktif disembunyikan dari tampilan (tetap dibaca pembaca layar). Saat ini komponen ini hanya dipakai detail Log Produksi.

## Contoh yang ditiru
- Lencana Periksa: peta `badge` di `log-produksi/lencana.tsx` dan peta `status` di `_bersama/status.tsx` (warna ungu yang sudah ada).
- Baris kalimat Periksa: mengikuti gambar `referensi-p143/periksa-sisa-*.png`.

## Hub
`docs/panduan/design-system/status.html` (status Periksa) dan `langkah-proses.html` (warna langkah).

## Tes
- Nama berkas `tests/p134-tahap.spec.ts` dipertahankan karena terdaftar di `scripts/ci/checks.py`; isinya sekarang tahap P143.

## Sisa untuk PM
- `apps/web/app/central-kitchen/faktur-pembelian`: di 360 px, teks tombol "Pakai Penyesuaian Harga" di bilah bawah turun 3 baris dan terpotong. Bukan bagian brief ini, tidak diubah. Lihat `qa-screenshot/p143/b-progres-nota-360.png`.
- `supabase/seed-p3a.sql`: seed contoh lokal gagal setelah `reset-jalur` karena memakai peran yang sudah tidak boleh membeli. Tidak dipakai tes, tidak diubah.
