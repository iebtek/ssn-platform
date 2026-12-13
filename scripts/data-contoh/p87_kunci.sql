-- Ambil kunci tabel sebelum view atau kueri pertama membentuk snapshot.
LOCK TABLE hrd.karyawan, hrd.pengajuan IN SHARE ROW EXCLUSIVE MODE NOWAIT;
LOCK TABLE hrd.outlet, hrd.p54_periode_tutup, hrd.jadwal_outlet_anggota, hrd.p48_putusan,
  hrd.pengajuan_riwayat IN SHARE MODE NOWAIT;
SELECT hrd.p48_kunci_periode(DATE '2026-12-01') \g /dev/null
