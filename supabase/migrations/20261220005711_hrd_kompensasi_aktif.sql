-- Konflik bukti memuat pembayaran aktif menurut ID, di luar filter bulan daftar.
create or replace function public.hrd_p57_kompensasi(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  id_pilih uuid:=(data->>'id')::uuid;
  bulan_pilih date;
  boleh_rekening boolean:=public.peran_saya() in ('owner','finance');
begin
  perform hrd.periksa(array['owner','manager','finance']::public.peran[]);
  if id_pilih is null then
    bulan_pilih:=(data->>'bulan')::date;
    perform hrd.p54_periksa_bulan(bulan_pilih);
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id',a.id,'nomor',a.nomor,'karyawan_id',k.penerima,'nama',p.nama_lengkap,'jabatan',p.jabatan,'mulai',a.tanggal,
    'outlet_id',a.outlet_id,'outlet',o.nama,'nominal',k.nominal,'dibayar_pada',k.ditransfer,'biaya_admin',k.biaya_admin,
    'bank',case when boleh_rekening then r.bank end,'akhir',case when boleh_rekening then right(r.tujuan,4) end,
    'lengkap',r.tujuan is not null,'akun',wa.nama,'akun_id',coalesce(b.akun,q.akun,wo.akun),'kategori_id',b.kategori_id,
    'wallet_bayar',b.id,'nomor_bayar',coalesce(b.nomor,a.nomor),
    'status_wallet',case when b.id is not null then fin.wallet_status_bayar(b)
      when q.status='belum' then 'belum_tercatat' else q.status end,
    'pesan_wallet',coalesce(fin.wallet_galat_bayar(b.id),q.galat),
    'bukti',case when boleh_rekening then k.bukti_tf end,
    'pemulihan',coalesce((select jsonb_agg(jsonb_build_object('wallet_bayar',lama.id,'nomor',lama.nomor,
      'status_wallet',fin.wallet_status_bayar(lama)) order by lama.batal_pada desc)
      from fin.wallet_bayar lama where lama.kompensasi=a.id and lama.batal_pada is not null
        and fin.wallet_status_bayar(lama)<>'dibatalkan'),'[]'))
    order by a.tanggal desc,a.nomor)
    from hrd.pengajuan a join hrd.pengajuan_kompensasi k on k.id=a.id
    join hrd.karyawan p on p.id=k.penerima join hrd.outlet o on o.id=a.outlet_id
    cross join lateral hrd.p57_rekening(k.penerima,null) r
    left join hrd.wallet_kompensasi q on q.id=a.id
    left join fin.wallet_bayar b on b.kompensasi=a.id and b.batal_pada is null
    left join hrd.wallet_outlet wo on wo.outlet_id=a.outlet_id
    left join fin.wallet_akun_diizinkan wa on wa.id_akun=coalesce(b.akun,q.akun,wo.akun)
    where a.status in ('Disetujui','Ditransfer')
      and (a.id=id_pilih and a.status='Ditransfer' and k.ditransfer is not null
        or id_pilih is null and (a.tanggal>=bulan_pilih and a.tanggal<bulan_pilih+interval '1 month'
          or k.ditransfer is null and a.tanggal<bulan_pilih
          or k.ditransfer is not null and hrd.p54_bulan((k.ditransfer at time zone 'Asia/Jakarta')::date)=bulan_pilih))),'[]');
end $$;
