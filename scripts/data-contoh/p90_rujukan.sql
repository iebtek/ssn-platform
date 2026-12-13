(:p90_fk)
  OR EXISTS (SELECT FROM hrd.jadwal_outlet_anggota WHERE karyawan_id = 'P90-01')
  OR EXISTS (SELECT FROM hrd.p48_putusan WHERE sumber = 'crew' AND subjek = 'P90-01')
  OR EXISTS (SELECT FROM hrd.karyawan WHERE menggantikan_id = 'P90-01')
  OR EXISTS (SELECT FROM hrd.p54_periode_tutup
    WHERE snapshot->'tidakTampil' ? 'P90-01'
      OR snapshot->'orang' @> '[{"id":"P90-01"}]'
      OR sumber->'orang' @> '[{"id":"P90-01"}]')
