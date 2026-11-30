-- Produk tanpa mutasi tetap tampil dengan saldo nol. Kolom lama tetap di awal view.
create or replace view public.ck_daftar_stok with (security_barrier=true) as
select s.jenis_item,s.item_id,b.nama,b.kategori_id,u.satuan,b.min_stok,s.saldo,s.status_stok,s.terakhir_opname,
  case when public.boleh_lihat_harga() then s.harga_modal end harga_modal,
  null::text jenis_produk,null::uuid produk_induk_id,null::text nama_varian
from ck.stok_saldo s join ck.bahan b on s.jenis_item='bahan' and s.item_id=b.id
left join ck.bahan_satuan u on u.bahan_id=b.id and u.urutan=1
where public.boleh_buka_ck() and b.dihapus_pada is null
union all
select 'produk',p.id,p.nama,p.kategori_id,p.satuan_hasil,null::ck.jumlah,coalesce(s.saldo,0)::ck.jumlah,coalesce(s.status_stok,'Normal'),s.terakhir_opname,
  case when public.boleh_lihat_harga() then s.harga_modal end,
  p.jenis_produk,p.produk_induk_id,
  case when p.jenis_produk='Varian' then coalesce(a.nama,p.kemasan,
    nullif(btrim(substr(p.nama,length(i.nama)+1)),''),p.nama) end
from ck.produk p left join ck.stok_saldo s on s.jenis_item='produk' and s.item_id=p.id
left join ck.produk i on i.id=p.produk_induk_id
left join ck.acuan_packing a on a.id=p.acuan_packing_id
where public.boleh_buka_ck() and p.dihapus_pada is null;

-- Ganti tipe hasil untuk menambah subkolom. Nama, argumen dan kolom lama dipertahankan.
drop function public.ck_rekap_stok(date,date);
create function public.ck_rekap_stok(mulai date,akhir date)
returns table(jenis_item text,item_id uuid,awal numeric,masuk numeric,keluar numeric,selisih_hitung numeric,
  telat_input numeric,selisih_opname numeric,saldo_akhir numeric,
  faktur numeric,hasil_produksi numeric,terbuang numeric,pakai_produksi numeric,terjual numeric)
language plpgsql stable security definer set search_path='' as $$
begin
  perform ck.periksa_akses();
  if mulai>akhir then raise exception 'PERIODE_TERBALIK'; end if;
  return query
  select d.jenis_item::text,d.item_id,r.awal,r.faktur+r.hasil,r.terbuang+r.pakai+r.terjual,
    r.hitung,r.telat,r.hitung+r.telat,r.akhir,r.faktur,r.hasil,r.terbuang,r.pakai,r.terjual
  from public.ck_daftar_stok d cross join lateral (
    select coalesce(sum(k.perubahan) filter(where k.tanggal<mulai or k.kolom_daftar='Awal'),0) awal,
      coalesce(sum(k.perubahan) filter(where k.tanggal>=mulai and k.kolom_daftar='Faktur'),0) faktur,
      coalesce(sum(k.perubahan) filter(where k.tanggal>=mulai and k.kolom_daftar='Hasil Produksi'),0) hasil,
      coalesce(-sum(k.perubahan) filter(where k.tanggal>=mulai and k.kolom_daftar='Terbuang'),0) terbuang,
      coalesce(-sum(k.perubahan) filter(where k.tanggal>=mulai and k.kolom_daftar='Pakai Produksi'),0) pakai,
      coalesce(-sum(k.perubahan) filter(where k.tanggal>=mulai and k.kolom_daftar='Terjual'),0) terjual,
      coalesce(sum(k.perubahan) filter(where k.tanggal>=mulai and k.kolom_daftar='Selisih Hitung'),0) hitung,
      coalesce(sum(k.perubahan) filter(where k.tanggal>=mulai and k.kolom_daftar='Telat Input'),0) telat,
      coalesce(sum(k.perubahan),0) akhir
    from ck.kartu_stok k where k.jenis_item=d.jenis_item and k.item_id=d.item_id and k.tanggal<=akhir
  ) r;
end $$;

create or replace view public.ck_kartu_stok with (security_barrier=true) as
select k.urutan_simpan,k.jenis_item,k.item_id,k.tanggal,k.jenis_mutasi,k.kolom_daftar,k.perubahan,k.stok_setelah,
  k.jenis_dokumen,k.dokumen_id,k.posisi_id,k.catatan,k.dibuat_oleh,k.dibuat_pada,
  p.id nota_id,p.nomor::text nota_nomor,p.tanggal nota_tanggal
from ck.kartu_stok k left join ck.penjualan p on k.jenis_dokumen='PJ' and p.id=k.dokumen_id
where public.boleh_buka_ck();

revoke all on public.ck_daftar_stok,public.ck_kartu_stok from public,anon,authenticated;
grant select on public.ck_daftar_stok,public.ck_kartu_stok to authenticated;
revoke all on function public.ck_rekap_stok(date,date) from public,anon,authenticated;
grant execute on function public.ck_rekap_stok(date,date) to authenticated;
