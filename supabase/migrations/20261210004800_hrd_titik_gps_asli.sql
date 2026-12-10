-- Titik operasional outlet dan CK sesuai docs/modul/hrd/titik-lokasi.md.
update hrd.titik_logistik t
set lintang = titik.lintang, bujur = titik.bujur, radius_meter = 100
from (values
  ('00', -7.6953613, 111.9249156),
  ('01', -7.6494831, 111.898932),
  ('02', -7.6174056, 112.0205937),
  ('03', -7.8322731, 112.0164797),
  ('04', -7.760074, 112.192771),
  ('05', -7.5441829, 111.662255)
) as titik(outlet_id, lintang, bujur)
where t.outlet_id = titik.outlet_id;
