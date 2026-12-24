# DEV-P137 · Menu samping 3 tingkat

Cabang `codex/p137`. Tanpa migrasi database, tanpa pustaka baru.

## Yang berubah
| Butir | Isi | Berkas |
|---|---|---|
| 1 | Judul grup jadi label, isi langsung tampil. Hanya Absensi dan Gaji yang dibuka-tutup. | `apps/web/app/gaya/navigation.tsx`, `menu-ikon.ts`, `apps/web/app/globals.css` |
| 2 | Saat ciut semua ikon menu tampil. Absensi dan Gaji membuka popup. | `apps/web/app/gaya/menu-ciut.tsx` |
| 3 | Tepi bawah memudar + panah bila masih ada menu. Menu aktif digulir sampai terlihat. | `apps/web/app/gaya/menu-gulir.tsx` |
| 4 | Jarak logo, pemilih ruang kerja, dan menu pertama. | `apps/web/app/_kerangka/workspace-shell.tsx`, `apps/web/app/gaya/workspace-shell.tsx` |
| 5 | Deskripsi ruang kerja baru. | `apps/web/app/gaya/workspaces.ts` (hanya tiga teks) |
| 6 | Ikon Acuan Produksi jadi `NotebookText`. | `menu-ikon.ts` |
| 7 | Hub design system mengikuti pola baru. | `docs/panduan/design-system/index.html` |

## Layar contoh yang ditiru
- Tata letak menu terbuka, ciut, popup, dan laci HP: `docs/modul/ui/referensi-menu-samping/kode-mockup/` (mockup yang disetujui).
- Bilah kiri pada ikon subgrup aktif dan item aktif di popup sama dengan kode mockup.

## Pilihan teknis
- Daftar menu tetap dari `workspaces.ts`. Saringan hak akses tidak diubah.
- Popup memakai `Popover` dari `packages/ui`. Di `packages/ui` tidak ada yang diubah.
- Tooltip menu tunggal memakai bawaan `SidebarMenuButton`. Absensi/Gaji saat ciut memakai `Tooltip` dari `packages/ui` yang hanya muncul saat fokus keyboard dan popup tertutup.

## Beda yang terlihat dari sebelumnya
- Tinggi baris menu mengikuti mockup: 32 px di laptop (dulu 44 px). HP tetap 44 px.
- Ikon beranda menjadi `House` (dulu `LayoutDashboard`), mengikuti mockup. Butir 6 brief menyebut ikon lain tidak berubah.

## Penyesuaian tes lama
Tes yang dulu membuka grup dengan klik sekarang langsung memakai link, atau memeriksa label grup. Pemeriksaan hak akses tidak dikurangi.

## Koreksi 1
- Keputusan PM: urutan menu Crew tetap seperti brief (1 A), ikon beranda `House` (2 A).
- `p101-komponen-gaji`: HRD dan Finance diperiksa sebagai label, Gaji tetap tombol. Izin per peran tidak diubah.
- `p91-alur4`, `p91-checkpoint-aman`, `p91-checkpoint-luar`: tautan `Atur rute` dicari di `main` saja karena menu kini memuat tautan bernama sama.
- Menu ciut: tooltip Absensi/Gaji muncul saat fokus keyboard; bila menu aktif paling atas, daftar kembali ke posisi paling atas; Escape pada popup hasil sorotan mouse tidak memindahkan fokus.
- `origin/main` digabung (BUG-81 dan P134), tanpa konflik.

## Sisa untuk PM
- Warna oranye di gambar mockup dikerjakan di P138.
