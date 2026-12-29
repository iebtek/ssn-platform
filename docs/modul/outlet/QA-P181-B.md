# QA · P181-B · Popup pemilih barang Outlet

Diuji di jalur 1, browser headless, data tiruan.

| Pemeriksaan | Hasil |
|---|---|
| PO, Opname, Paket: Pilih di kiri, tanpa pilih semua, cari lewat SKU, `Terapkan (n)`, Batal | Lulus |
| Tiga popup di 360 px tanpa gulir samping | Lulus (Opname sempat melebar 41 px, sudah diperbaiki) |
| Paket: saringan Kategori menyaring baris dan centang tetap tersimpan | Lulus |
| E2E p181-b, p181-komponen, p176b, p176c, p146 (Chromium 360 dan 1280, WebKit 360) | 120 lulus, 3 dilewati |
| Typecheck (web, ui, domain, db), unit, build | Lulus |
| Lint | 0 error, 3 peringatan di berkas referensi `docs/` |
| Faktur, Kelompok ekstra, pemilih resep | Belum dikerjakan |

Tangkapan ada di `qa-screenshot/p181-b/`. "sebelum" mencakup 7 popup, "sesudah" baru PO, Opname, dan Paket.

## Belum diuji
iPhone asli, data Staging, dan login Google sungguhan.
