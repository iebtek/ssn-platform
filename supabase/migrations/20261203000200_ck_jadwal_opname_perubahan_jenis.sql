-- Jenis resep Draf pertama boleh berubah. Lepas jadwal Produk saat jenisnya berubah.
create function ck.lepas_jadwal_opname_nonproduk()
returns trigger language plpgsql set search_path='' as $$
begin
  new.frekuensi_opname := null;
  return new;
end $$;

create trigger produk_lepas_jadwal_opname
before update of jenis_produk on ck.produk
for each row when (old.jenis_produk='Produk' and new.jenis_produk<>'Produk')
execute function ck.lepas_jadwal_opname_nonproduk();
