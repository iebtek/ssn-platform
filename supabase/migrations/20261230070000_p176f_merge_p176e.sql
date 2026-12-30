-- P176-F merge-prep: P176-E dibuat sesudah P176-F sehingga definisi bersama
-- perlu dipasang ulang agar pemeriksaan Stok Terbuang dan Kirim Mutasi tetap ada.

create or replace function public.outlet_hapus_bahan(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_daftar jsonb; v_dasar text; v_pakai_resep text;
begin
  perform outlet.periksa_tulis_bahan(true);
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  perform pg_advisory_xact_lock(hashtext('outlet.bahan_simpan'));
  if v_id is null then raise exception 'TIDAK_DITEMUKAN'; end if;
  perform 1 from outlet.bahan where id = v_id and dihapus_pada is null for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  select u.satuan into v_dasar from outlet.bahan_satuan u where u.bahan_id = v_id and u.urutan = 1;
  select jsonb_agg(jsonb_build_object('jenis','Saldo','id',s.outlet_id,'nomor',s.saldo::text,
    'label',s.outlet_id || ' ' || o.nama,'satuan',coalesce(v_dasar,'')) order by s.outlet_id)
    into v_daftar from outlet.stok_saldo s join hrd.outlet o on o.id = s.outlet_id
    where s.bahan_id = v_id and s.saldo <> 0;
  v_pakai_resep := outlet.bahan_dipakai_resep(v_id);
  if v_pakai_resep is not null then
    v_daftar := coalesce(v_daftar,'[]') || jsonb_build_array(jsonb_build_object('jenis','Resep','id',v_id::text,'nomor','','label',v_pakai_resep));
  end if;
  v_daftar := coalesce(v_daftar,'[]') || coalesce((select jsonb_agg(jsonb_build_object('jenis','PO Outlet','id',p.id,'nomor',p.nomor) order by p.nomor)
    from outlet.purchase_order p join outlet.purchase_order_baris l on l.po_id=p.id where p.status='Draf' and l.bahan_id=v_id),'[]');
  v_daftar := v_daftar || coalesce((select jsonb_agg(jsonb_build_object('jenis','Stok Opname','id',o.id,'nomor',o.nomor) order by o.nomor)
    from outlet.stok_opname o join outlet.stok_opname_baris l on l.opname_id=o.id where o.status='Draf' and l.bahan_id=v_id),'[]');
  v_daftar := v_daftar || coalesce((select jsonb_agg(jsonb_build_object('jenis','Stok Terbuang','id',t.id,'nomor',t.nomor) order by t.nomor)
    from outlet.stok_terbuang t join outlet.stok_terbuang_baris l on l.terbuang_id=t.id
    where t.status='Draf' and l.bahan_id=v_id),'[]');
  v_daftar := v_daftar || coalesce((select jsonb_agg(jsonb_build_object('jenis','Kirim Mutasi','id',k.id,'nomor',k.nomor) order by k.nomor)
    from outlet.kirim_mutasi k join outlet.kirim_mutasi_baris l on l.kirim_id=k.id
    where k.status='Draf' and l.bahan_id=v_id),'[]');
  if jsonb_array_length(v_daftar)>0 then raise exception using message='MASIH_DIPAKAI', detail=v_daftar::text; end if;
  update outlet.bahan set dihapus_pada=now(),tautan_ck_jenis=null,tautan_ck_item_id=null,
    diubah_oleh=auth.uid(),diubah_pada=now() where id=v_id;
end $$;

create or replace function hrd.outlet_dipakai(p_outlet text) returns boolean
language sql stable set search_path = '' as $$
  select exists(select 1 from hrd.karyawan where outlet_id=p_outlet)
    or exists(select 1 from hrd.pengajuan_data where outlet_id=p_outlet)
    or exists(select 1 from hrd.pengajuan where outlet_id=p_outlet)
    or exists(select 1 from hrd.kerusakan where outlet_id=p_outlet)
    or exists(select 1 from hrd.absen_kejadian where outlet_id=p_outlet)
    or exists(select 1 from hrd.jam_kerja_outlet where outlet_id=p_outlet)
    or exists(select 1 from hrd.wallet_outlet where outlet_id=p_outlet)
    or exists(select 1 from hrd.log_checkpoint where outlet_id=p_outlet)
    or exists(select 1 from hrd.ambil_barang where outlet_id=p_outlet)
    or exists(select 1 from hrd.titipan where asal_id=p_outlet)
    or exists(select 1 from hrd.freelance where outlet_daftar_id=p_outlet)
    or exists(select 1 from hrd.freelance_shift where outlet_id=p_outlet)
    or exists(select 1 from hrd.jadwal_omzet where outlet_id=p_outlet)
    or exists(select 1 from hrd.jadwal_outlet_versi where outlet_id=p_outlet)
    or exists(select 1 from hrd.berkah_outlet where outlet_id=p_outlet)
    or exists(select 1 from hrd.berkah_hasil where outlet_id=p_outlet)
    or exists(select 1 from hrd.p55_pembagian where outlet_id=p_outlet)
    or exists(select 1 from hrd.p57_transfer where outlet_id=p_outlet)
    or exists(select 1 from ck.pembeli where outlet_id=p_outlet)
    or exists(select 1 from hrd.rute_param where p_outlet=any(outlet))
    or exists(select 1 from hrd.rute_pengecualian where p_outlet=any(outlet))
    or exists(select 1 from outlet.stok_saldo where outlet_id=p_outlet and saldo<>0)
    or exists(select 1 from outlet.kartu_stok where outlet_id=p_outlet)
    or exists(select 1 from outlet.purchase_order where outlet_id=p_outlet)
    or exists(select 1 from outlet.stok_opname where outlet_id=p_outlet)
    or exists(select 1 from outlet.stok_terbuang where outlet_id=p_outlet)
    or exists(select 1 from outlet.kirim_mutasi where asal_id=p_outlet or tujuan_id=p_outlet)
$$;
