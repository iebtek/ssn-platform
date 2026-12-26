# P165 · Penyelarasan tampilan dengan mockup, tahap 1 (cabang `codex/p165`)

**Tujuan:** tampilan aplikasi sama dengan mockup yang disukai Owner sampai detail. Owner `LOCK P165` 26 Des 2026, urgent.

## Acuan (hanya di laptop, jangan disalin apa adanya ke repo)
- `/Users/iebtek/Documents/claude-project/acuan-popup-buat-pengajuan/index.html` (mockup utama; salin nilai CSS-nya, bukan sekadar "komponen serupa")
- `/Users/iebtek/Documents/claude-project/audit-gaya-26des/{AUDIT.md,AUDIT-ISIAN.md,transisi.html}`

## Nilai wajib
| Hal | Nilai |
|---|---|
| Huruf | huruf bawaan perangkat (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`); isian dan filter 13.5px, **16px di HP** |
| Isian, pemicu tanggal/jam/pilihan, cari, tombol filter, Kolom | tinggi 36, sudut 8, garis 1px warna border, bayangan `0 1px 2px` hitam 8% |
| Kotak Cari | selalu berikon kaca pembesar |
| Fokus | garis warna ring + cincin 3px warna ring 22%; transisi 120ms ease-out |
| Keterangan/textarea | min-height 92, padding 9px 11px, contoh tulisan |
| Huruf filter | semua sama ukuran (hapus 13px khusus Status) |
| Unggah foto/berkas | tombol "Pilih foto/berkas" + status + daftar berkas yang bisa dihapus, bukan tombol bawaan browser |
| Menu samping | jarak antar grup 12px (total ±33px), judul grup 11.5–12px, item 36px (HP 44), penanda aktif latar + garis kiri 3×22px, tebal 600 |
| Dropdown | sudut 12, muncul 140ms ease-out; tutup cepat |
| Popup | dialog 160ms; lembar bawah HP 200ms; hormati `prefers-reduced-motion` |

## Diminta
1. **Komponen bersama dan token** (lihat tahap 1 di AUDIT-ISIAN.md): terapkan nilai di atas di satu tempat, hapus override yang menjadi sisa di komponen bersama. Semua layar boleh berubah mengikuti.
2. **Menu samping** dan **Buat pengajuan** (ikon berwarna, sudut panel).
3. **Popup Pengajuan:** Tanggal dan Sampai satu baris (juga 360) hanya untuk Tidak masuk; **Masuk sebagian dan Lembur satu tanggal** (server juga menolak rentang untuk dua jenis itu lewat migrasi baru, tanpa mengubah data lama); Jam masuk dan Jam pulang satu baris; kotak aturan samping seperti mockup; judul popup 17/700.
4. **Design Hub** (`docs/panduan/design-system/`): perbarui ukuran isian/filter/menu dan tambah halaman "Animasi dan transisi" dari transisi.html (rapikan, data buatan).

## Tidak berubah
Aturan bisnis lain, hak akses, alur layar, isi teks, tabel HP tetap geser samping. Salinan filter/cari lokal per layar (tahap 2) tidak dikerjakan di sini kecuali menempel pada komponen bersama.

## Bukti wajib
Tangkapan layar berdampingan **mockup vs hasil** (laptop 1280 dan HP 360, terang dan gelap) untuk: bilah filter Pengajuan saya, popup Perizinan, menu samping, Data Karyawan. Tes browser mengukur tinggi/sudut/fokus isian dan cari berikon. Typecheck, lint, tes, build. DEV-P165 dan QA-P165 di `docs/modul/ui/`. Tes lama tidak dilonggarkan; yang berubah karena ukuran dijelaskan. Push sekali.
