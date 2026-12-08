create or replace function public.hrd_spk_karyawan(data jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  salinan hrd.spk;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  select * into salinan from hrd.spk where karyawan_id = data->>'id';
  if not found then return null; end if;

  insert into hrd.karyawan_riwayat(karyawan_id,aksi,waktu)
    values(salinan.karyawan_id,'Buka salinan SPK',statement_timestamp());

  return jsonb_build_object('id', salinan.id, 'isi', salinan.isi,
    'png', replace(encode(salinan.tanda_tangan,'base64'),chr(10),''),
    'ditandatangani', salinan.ditandatangani, 'sidik', encode(salinan.sidik,'hex'));
end $$;
