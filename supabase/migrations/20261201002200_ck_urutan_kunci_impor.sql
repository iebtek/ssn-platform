create or replace function public.ck_impor_awal(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  hasil jsonb:='{"dibuat":0,"diperbarui":0,"dilewati":0}'; r jsonb; status_baris text;
  bagian text; s ck.supplier; n text;
  bahan_awal boolean;
  produk_awal boolean;
begin
  if public.peran_saya() is distinct from 'owner' then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  -- Ikuti urutan RPC Acuan: kunci transaksi bersama sebelum kunci tabel.
  perform ck.kunci_acuan();
  -- Cegah dua impor atau penulisan master bersamaan membuat nama ganda.
  lock table ck.bahan,ck.produk,ck.supplier in share row exclusive mode;
  -- Potret tiap tabel sebelum baris pertama ditulis, termasuk barang yang dihapus dari daftar.
  bahan_awal:=not exists(select from ck.bahan);
  produk_awal:=not exists(select from ck.produk);
  if ck.nama_impor_ditolak(data,bahan_awal,produk_awal)<>'{"bahan":[],"produk":[]}'::jsonb then
    raise exception 'Nama lebih dari 30 karakter';
  end if;
  foreach bagian in array array['bahan','produk','supplier'] loop
    for r in select value from jsonb_array_elements(data->bagian) with ordinality
      order by case when bagian='produk' and value->>'jenis_produk'='Kemasan_Ulang' then 1 else 0 end, ordinality loop
      n:=btrim(r->>'nama');
      if coalesce(n,'')='' then raise exception 'NAMA_WAJIB'; end if;
      if bagian='bahan' then status_baris:=ck.impor_bahan(r,bahan_awal);
      elsif bagian='produk' then status_baris:=ck.impor_produk(r);
      else
        select * into s from ck.supplier where lower(btrim(nama))=lower(n);
        if s.id is null then
          insert into ck.supplier(nama,keterangan) values(n,r->>'keterangan');
          status_baris:='dibuat';
        elsif s.dihapus_pada is not null or (s.nama::text,s.keterangan) is not distinct from (n,r->>'keterangan') then
          status_baris:='dilewati';
        else
          update ck.supplier set nama=n,keterangan=r->>'keterangan' where id=s.id;
          status_baris:='diperbarui';
        end if;
      end if;
      hasil:=jsonb_set(hasil,array[status_baris],to_jsonb((hasil->>status_baris)::integer+1));
    end loop;
  end loop;
  return hasil;
end $$;
