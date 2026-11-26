create view public.ck_daftar_stok with (security_barrier=true) as
 select s.jenis_item,s.item_id,coalesce(b.nama,p.nama) nama,coalesce(b.kategori_id,p.kategori_id) kategori_id,
   coalesce(u.satuan,p.satuan_hasil) satuan,b.min_stok,s.saldo,s.status_stok,s.terakhir_opname,
   case when public.boleh_lihat_harga() then s.harga_modal end harga_modal
 from ck.stok_saldo s left join ck.bahan b on s.jenis_item='bahan' and s.item_id=b.id
 left join ck.bahan_satuan u on u.bahan_id=b.id and u.urutan=1
 left join ck.produk p on s.jenis_item='produk' and s.item_id=p.id
 where public.boleh_buka_ck() and b.dihapus_pada is null;
create function public.ck_rekap_stok(mulai date,akhir date)
returns table(jenis_item text,item_id uuid,awal numeric,masuk numeric,keluar numeric,selisih_hitung numeric,
 telat_input numeric,selisih_opname numeric,saldo_akhir numeric)
language plpgsql stable security definer set search_path='' as $$
begin
 perform ck.periksa_akses();
 if mulai>akhir then raise exception 'PERIODE_TERBALIK'; end if;
 return query select d.jenis_item::text,d.item_id,r.a,r.m,r.k,r.h,r.t,r.h+r.t,r.a+r.m-r.k+r.h+r.t
 from public.ck_daftar_stok d cross join lateral (
 select coalesce(sum(s.perubahan) filter(where s.tanggal<mulai or s.kolom_daftar='Awal'),0) a,
 coalesce(sum(s.perubahan) filter(where s.tanggal>=mulai and s.kolom_daftar='Faktur'),0) m,
 coalesce(-sum(s.perubahan) filter(where s.tanggal>=mulai and s.kolom_daftar='Terbuang'),0) k,
 coalesce(sum(s.perubahan) filter(where s.tanggal>=mulai and s.kolom_daftar='Selisih Hitung'),0) h,
 coalesce(sum(s.perubahan) filter(where s.tanggal>=mulai and s.kolom_daftar='Telat Input'),0) t
 from ck.kartu_stok s where s.jenis_item=d.jenis_item and s.item_id=d.item_id and s.tanggal<=akhir) r;
end $$;

create function public.ck_hapus_bahan(data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare k uuid; daftar jsonb;
begin
 perform ck.periksa_akses(true); k:=(data->>'id')::uuid;
 perform 1 from ck.bahan where id=k and dihapus_pada is null for update;
 if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
 select jsonb_agg(to_jsonb(x)) into daftar from (
 select 'PO' jenis,p.id,p.nomor from ck.purchase_order p join ck.purchase_order_baris b on b.po_id=p.id where p.status='Draf' and b.bahan_id=k
 union all select 'Saldo',s.item_id,s.saldo::text from ck.stok_saldo s where s.jenis_item='bahan' and s.item_id=k and s.saldo<>0) x;
 if daftar is not null then raise exception using message='MASIH_DIPAKAI',detail=daftar::text; end if;
 update ck.bahan set dihapus_pada=now() where id=k;
end $$;
create function public.ck_hapus_supplier(data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare k uuid; daftar jsonb;
begin
 perform ck.periksa_akses(true); k:=(data->>'id')::uuid;
 perform 1 from ck.supplier where id=k and dihapus_pada is null for update;
 if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
 select jsonb_agg(to_jsonb(x)) into daftar from (
 select 'PO' jenis,id,nomor from ck.purchase_order where supplier_id=k and status='Draf'
 union all select 'FP',id,nomor from ck.faktur where supplier_id=k and status='Draf') x;
 if daftar is not null then raise exception using message='MASIH_DIPAKAI',detail=daftar::text; end if;
 update ck.supplier set dihapus_pada=now() where id=k;
end $$;
revoke all on public.ck_daftar_stok from public,anon,authenticated;
grant select on public.ck_daftar_stok to authenticated;
revoke all on function public.ck_rekap_stok(date,date),public.ck_hapus_bahan(jsonb),public.ck_hapus_supplier(jsonb) from public,anon;
grant execute on function public.ck_rekap_stok(date,date),public.ck_hapus_bahan(jsonb),public.ck_hapus_supplier(jsonb) to authenticated;

create view public.ck_sisa_po with (security_barrier=true) as
 select b.id as po_baris_id,b.po_id,b.bahan_id,b.satuan,b.qty as dipesan,
   sum(coalesce(f.qty_diterima,0)) as sudah_diterima,greatest(b.qty-sum(coalesce(f.qty_diterima,0)),0) as sisa
 from ck.purchase_order_baris b left join (
   select l.po_baris_id,l.qty_diterima from ck.faktur_baris l join ck.faktur d on d.id=l.faktur_id where d.status='Diterima'
 ) f on f.po_baris_id=b.id where public.boleh_buka_ck() group by b.id;
revoke all on public.ck_sisa_po from public,anon,authenticated;
grant select on public.ck_sisa_po to authenticated;
