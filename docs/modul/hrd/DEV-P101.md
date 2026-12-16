# P101 · Komponen Gaji

Menu baru di Head Office › HRD › Gaji menyusun ulang layar Tarif gaji dan Seblak Berkah dalam satu halaman. Tarif umum dan Per karyawan tetap memakai tabel, validasi, dan simpan yang sudah dipakai P52. Daftar, koreksi alpa, review voucher, riwayat, dan pengaturan per Outlet memakai layar P56 yang sama.

## Tata letak dan navigasi

- Tab utama memakai `Tabs` garis bawah seperti Transfer karyawan dan Pengaturan jadwal. Di bawah judul, tab utama memilih layar. Filter daftar tetap berada di atas tab tabel Per karyawan dan Riwayat Seblak Berkah. Pola dua tingkat dicatat sebagai draf di [design hub](../../panduan/design-system/filter-pagination.html#tab-dua-tingkat).
- `TabelCK`, `ProductFilter`, pemilih bulan, `InputAngka`, `NominalGaji`, dan `TombolAksi` tetap dipakai. Bilah bawah mengikuti layar asal Tarif gaji dan Pengaturan Seblak Berkah.
- Halaman baru memakai isi kedua layar dari folder asal. Pilihan tab utama mengikuti parameter `tab` dan riwayat browser. Alamat tanpa parameter membuka Tarif gaji. Dua alamat lama memakai `router.replace` seperti pengalih Kompensasi dan mengikuti hak akses tujuan.
- Owner, Manager, dan HRD dapat membuka kedua tab. Akses ubah tarif tetap mengikuti izin dari server. Koreksi alpa tetap untuk Owner dan HRD. Finance memakai tab Seblak Berkah di Transfer karyawan.
- Pemeriksaan `bolehKelolaSeblakBerkah` menemukan dua pemakai awal, filter menu Finance dan layar Seblak Berkah. Transfer karyawan membaca data melalui `hrd_p57_baca`. Tidak ada perubahan SQL, RPC, RLS, maupun logika hitung.

## Pemakai nama atau alamat lama

| Pemakai | Penyesuaian |
|---|---|
| `gaya/workspaces.ts` | Nama menu baru di HRD. Dua alamat lama terdaftar untuk penjaga akses, di luar menu dan pencarian. |
| `head-office/pengaturan-gaji/page.tsx` dan `head-office/seblak-berkah/page.tsx` | Masing-masing membuka tab tujuan melalui pengalih di browser. |
| `pengaturan-jadwal/jam-kerja.tsx` | Tautan Komponen Gaji membuka Tarif gaji dan memakai konfirmasi buang perubahan yang sudah ada. |
| `seblak-berkah/pengaturan.tsx` | Kembali ke Seblak Berkah menunjuk ke alamat tab baru. |
| `pengaturan-gaji/tabel-pengaturan.tsx` | Nama tablist bagian dalam menjadi Tarif gaji. |
| Design hub | Catatan dua tingkat dan rujukan pemilih bulan memakai nama menu baru. |
| Playwright | `area`, `p14z`, `p35`, `p50`, `p52`, `p56`, `p88`, dan `p89` mengikuti menu, rute, atau peran baru. `p101` mempertahankan alamat lama untuk menguji pengalihan dan akses. |

Pencarian di kode aktif tidak menemukan tautan lama di Beranda HRD atau pemberitahuan. Nama Pengaturan gaji pada pesan simpan dan galat tetap merujuk ke pengaturan tarif. Brief, mockup, DEV, dan QA terdahulu mencatat kondisi pada saat masing-masing paket dikerjakan.

## Sisa untuk PM

Kompensasi di Finance mengikuti P102 sesuai keputusan PM. P101 siap diperiksa peninjau kedua setelah QA lokal dan CI cabang tersedia.
