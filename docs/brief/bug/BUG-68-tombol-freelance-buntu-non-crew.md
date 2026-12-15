# BUG-68 Tombol Freelance di layar Absen buntu untuk Owner/Manager/HRD

**Jenis:** bug kecil (ditampung, belum dikerjakan). **Ditemukan:** peninjau kedua P97, 16 Des 2026; dicek Orchestrator ke kode.

## Cara melihat
Masuk sebagai Owner (atau Manager/HRD) yang tertaut ke outlet, buka Absen, ketuk tombol **Freelance**. Halaman `/outlet/freelance/` hanya terbuka untuk peran Crew yang punya teamOutlet, jadi yang lain melihat halaman kosong atau penolakan.

## Hasil diminta
Sesuai aturan Owner = superadmin: Owner punya akses penuh ke menu dan aksi Freelance. Putuskan dengan Owner dulu untuk Manager/HRD. Minimal: tombol tidak tampil bila halamannya tidak boleh dibuka.

## Acuan kode
- `apps/web/app/_hrd/absensi/depan.tsx` ~baris 63-64 (tombol Freelance selalu tampil)
- `apps/web/app/outlet/freelance/page.tsx` baris 140 (penjaga `peran === "crew"`), sudah begitu sejak sebelum P97
- `apps/web/app/gaya/workspaces.ts` `bolehFreelance: crew`
- Periksa juga apakah RPC Freelance di server menolak Owner.
