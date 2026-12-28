-- Dipanggil hanya oleh pembaca nota setelah memverifikasi sesi pengguna.
create function public.outlet_nota_mulai(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  ulang boolean:=coalesce((data->>'ulang')::boolean,false);
  cakupan text;
  dok outlet.faktur;
  k uuid:=gen_random_uuid();
begin
  perform set_config('request.jwt.claim.sub',data->>'pelaku',true);
  cakupan:=outlet.periksa_faktur(null,case when ulang then 'cek' else 'simpan' end);
  select * into dok from outlet.faktur where id=(data->>'id')::uuid
    and (cakupan is null or outlet_id=cakupan) for update;
  if not found or dok.status<>'Diterima' or dok.alasan_tanpa_nota is not null or cardinality(dok.foto)=0 then
    raise exception 'Faktur tidak dapat dibaca.';
  end if;
  if dok.cek='Harga sudah dicek' or (dok.cek='Perlu cek harga' and
    (not ulang or dok.alasan_cek not in ('Nota belum terbaca','AI kurang yakin, cek manual')))
    or (dok.cek='Menunggu baca' and dok.baca_id is not null and (
      not ulang or dok.mulai_baca>clock_timestamp()-interval '2 minutes'
    )) then return null; end if;

  update outlet.faktur set baca_id=k,mulai_baca=clock_timestamp(),cek='Menunggu baca',alasan_cek=null
    where id=dok.id;
  return jsonb_build_object('upaya',k,'foto',dok.foto,'baris',(
    select jsonb_agg(jsonb_build_object('id',b.id,'nama',b.nama,'satuan',b.satuan,'jumlah',b.qty,
      'harga',b.harga_satuan,'konversi',b.konversi,'satuanTerdaftar',(
        select jsonb_object_agg(u.satuan,u.konversi_ke_dasar) from outlet.bahan_satuan u
        where u.bahan_id=b.bahan_id and u.status='aktif'
      )) order by b.urutan) from outlet.faktur_baris b where b.faktur_id=dok.id
  ));
end $$;

create function public.outlet_nota_selesai(data jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  dok outlet.faktur;
  pembanding jsonb:=coalesce(data->'kecocokan','[]');
  alasan text:=data->>'alasan';
  cocok boolean;
begin
  select * into dok from outlet.faktur where baca_id=(data->>'upaya')::uuid for update;
  if not found or dok.status<>'Diterima' or dok.cek<>'Menunggu baca' then return false; end if;

  cocok:=data->>'penyebab'='berhasil' and alasan is null
    and (data#>>'{hasil,total}')::numeric=dok.total
    and (select count(*) from jsonb_array_elements(pembanding))=
      (select count(*) from outlet.faktur_baris where faktur_id=dok.id)
    and not exists(
      select from outlet.faktur_baris b where b.faktur_id=dok.id and (
        b.harga_satuan is null or not exists(
          select from jsonb_array_elements(pembanding) k where k->>'id'=b.id::text
            and (k->>'jumlahFaktur')::numeric=b.qty
            and coalesce((k->>'hargaSatuanFaktur')::numeric,(k->>'hargaNota')::numeric)=b.harga_satuan
            and not coalesce((k->>'satuanBeda')::boolean,false)
            and not coalesce((k->>'tidakAdaDiNota')::boolean,false)
            and not coalesce((k->>'tidakTerbaca')::boolean,false)
            and not coalesce((k->>'jumlahBeda')::boolean,false)
        )
      )
    );
  if not coalesce(cocok,false) then
    alasan:=coalesce(alasan,case when exists(select from outlet.faktur_baris where faktur_id=dok.id and harga_satuan is null)
      then 'Harga barang belum tersedia' else 'Jumlah, harga, atau total perlu diperiksa' end);
  end if;
  update outlet.faktur set cek=case when cocok then 'Harga sudah dicek' else 'Perlu cek harga' end,
    hasil_nota=data->'hasil',kecocokan=pembanding,alasan_cek=alasan,revisi=revisi+1 where id=dok.id;
  if cocok then
    insert into outlet.faktur_riwayat(faktur_id,aksi,alasan,pelaku)
    values(dok.id,'Cek Harga otomatis','Jumlah dan harga cocok dengan nota',null);
  end if;
  return true;
end $$;

revoke all on function public.outlet_nota_mulai(jsonb),public.outlet_nota_selesai(jsonb)
from public,anon,authenticated;
grant execute on function public.outlet_nota_mulai(jsonb),public.outlet_nota_selesai(jsonb) to service_role;
