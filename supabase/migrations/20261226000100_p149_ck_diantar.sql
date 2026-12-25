-- P149 CK (Owner 25 Des 2026, opsi A): Pembeli boleh ditautkan ke outlet; Nota Final membuat tugas antar.
alter table ck.pembeli add column outlet_id text references hrd.outlet check (outlet_id not in ('00','HO'));

create or replace view public.ck_pembeli with (security_barrier=true) as
select id, nama, telepon, alamat, kota, keterangan, status, outlet_id
from ck.pembeli where public.boleh_buka_ck() and dihapus_pada is null;

create or replace function public.ck_simpan_pembeli(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  hasil uuid;
  outlet text := nullif(data->>'outlet_id','');
begin
  perform ck.periksa_akses();
  if coalesce(data->>'telepon','') !~ '[^[:space:]]' then raise exception 'TELEPON_WAJIB'; end if;
  if outlet is not null and not exists(select from hrd.outlet o where o.id=outlet and o.id not in ('00','HO')
    and (o.aktif or exists(select from ck.pembeli p where p.id=(data->>'id')::uuid and p.outlet_id=outlet))) then
    raise exception 'Pilih outlet yang masih aktif.';
  end if;
  if data->>'id' is null then
    insert into ck.pembeli(nama,telepon,alamat,kota,keterangan,status,outlet_id)
    values(btrim(data->>'nama'),btrim(data->>'telepon'),data->>'alamat',data->>'kota',data->>'keterangan',
      coalesce(data->>'status','aktif')::ck.status_induk,outlet) returning id into hasil;
  else
    -- Kiriman tanpa outlet_id (layar lama) tidak boleh menghapus tautan outlet.
    update ck.pembeli set nama=btrim(data->>'nama'),telepon=btrim(data->>'telepon'),alamat=data->>'alamat',
      kota=data->>'kota',keterangan=data->>'keterangan',status=coalesce(data->>'status',status::text)::ck.status_induk,
      outlet_id=case when data ? 'outlet_id' then outlet else outlet_id end
      where id=(data->>'id')::uuid and dihapus_pada is null returning id into hasil;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  end if;
  return hasil;
exception when unique_violation then raise exception 'Nama pembeli sudah dipakai.';
end $$;

-- Pilihan outlet untuk Pembeli dan tanggal antar otomatis untuk Nota.
create function public.ck_outlet_pembeli(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.boleh_buka_ck() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,'aktif',o.aktif,
    'tanggal',hrd.tanggal_antar(o.id,statement_timestamp())) order by o.id),'[]')
    from hrd.outlet o where o.id not in ('00','HO'));
end $$;

alter table ck.penjualan
  add column diantar boolean not null default true,
  add column ambil_kapan date;

alter table hrd.ambil_barang
  add column nota_id uuid unique references ck.penjualan on delete cascade,
  -- Nota di-Void sesudah barang diambil (243 A): tugas tetap jalan dan ditandai Perlu dicek.
  add column nota_void boolean not null default false,
  drop constraint ambil_satu_sumber,
  add constraint ambil_satu_sumber check (num_nonnulls(faktur_id,po_id,titipan_id,nota_id)=1),
  drop constraint ambil_barang_alasan_check,
  add constraint ambil_barang_alasan_check check (
    alasan in ('Supplier tutup','Tempat ambil tutup','Central Kitchen tutup','Barang belum siap','Lainnya'));

create or replace function hrd.isi_id_ambil() returns trigger
language plpgsql set search_path='' as $$
begin
  new.id:=coalesce(new.po_id,new.faktur_id,new.titipan_id,new.nota_id);
  return new;
end $$;
drop trigger isi_id_ambil on hrd.ambil_barang;
create trigger isi_id_ambil before insert or update of po_id,faktur_id,titipan_id,nota_id on hrd.ambil_barang
for each row execute function hrd.isi_id_ambil();

create or replace view hrd.dokumen_ambil as
select f.id, f.nomor::text, f.supplier_id, f.status, f.dibuat_oleh, false as dari_po,
  'Supplier'::text as jenis, null::text as asal
from ck.faktur f
union all
select p.id, p.nomor::text, p.supplier_id,
  case when p.status in ('Draf','Void') then p.status else 'Diterima' end, p.dibuat_oleh, true, 'Supplier', null
from ck.purchase_order p
union all
select t.id, t.nomor, null, case when t.dibatalkan_pada is null then 'Diterima' else 'Void' end,
  t.dibuat_oleh, false, 'Titipan', coalesce(o.nama,t.asal_alamat)
from hrd.titipan t left join hrd.outlet o on o.id=t.asal_id
union all
select n.id, n.nomor::text, null, case when n.status='Void' and not a.nota_void then 'Void' else 'Diterima' end,
  n.dibuat_oleh, false, 'CK', 'Central Kitchen'
from ck.penjualan n join hrd.ambil_barang a on a.nota_id=n.id;

create or replace function hrd.barang_ambil(id uuid) returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nama',x.nama,'jumlah',x.jumlah,'satuan',x.satuan)
    order by x.urutan),'[]')
  from (
    select b.nama::text as nama,to_jsonb(l.qty_diterima) as jumlah,l.satuan::text as satuan,l.urutan::integer as urutan
    from ck.faktur_baris l join ck.bahan b on b.id=l.bahan_id
    where l.faktur_id=barang_ambil.id and coalesce(l.qty_diterima,0)>0
    union all
    select t.nama,to_jsonb(t.jumlah),'',t.urutan from hrd.titipan_barang t where t.titipan_id=barang_ambil.id
    union all
    select n.nama_barang::text,to_jsonb(n.qty),n.satuan::text,n.urutan
    from ck.penjualan_baris n where n.penjualan_id=barang_ambil.id
  ) x
$$;

create or replace function hrd.kunci_dokumen_ambil(id uuid, dari_po boolean) returns hrd.dokumen_ambil
language plpgsql set search_path='' as $$
declare d hrd.dokumen_ambil;
begin
  if dari_po then
    perform 1 from ck.purchase_order p where p.id=kunci_dokumen_ambil.id for share;
  else
    perform 1 from ck.faktur f where f.id=kunci_dokumen_ambil.id for share;
    perform 1 from hrd.titipan t where t.id=kunci_dokumen_ambil.id for share;
    perform 1 from ck.penjualan n where n.id=kunci_dokumen_ambil.id for share;
  end if;
  select * into d from hrd.dokumen_ambil v where v.id=kunci_dokumen_ambil.id and v.dari_po=kunci_dokumen_ambil.dari_po;
  return d;
end $$;

create function hrd.tandai_nota_void() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  update hrd.ambil_barang a set nota_void=true
  where a.nota_id=new.id and coalesce(a.koreksi,a.status) in ('Dalam perjalanan','Diserahkan');
  return null;
end $$;
create trigger tandai_nota_void after update of status on ck.penjualan
for each row when (new.status='Void') execute function hrd.tandai_nota_void();

-- Simpan Nota memakai ck.tulis_penjualan apa adanya, lalu isian antar dan tugasnya dalam transaksi yang sama.
-- Nota yang sudah Final ditolak di sana, jadi tugas tidak bisa dibuat dua kali.
create function ck.simpan_penjualan_antar(data jsonb, final boolean) returns jsonb
language plpgsql set search_path='' as $$
declare
  hasil jsonb;
  nota ck.penjualan;
  tujuan text;
begin
  hasil:=ck.tulis_penjualan(data,final);
  update ck.penjualan p set
    diantar=coalesce((data->>'diantar')::boolean,p.diantar),
    ambil_kapan=case when data ? 'ambil_kapan' then nullif(data->>'ambil_kapan','')::date else p.ambil_kapan end
    where p.id=(hasil->>'id')::uuid returning * into nota;
  if not final or not nota.diantar then return hasil; end if;
  select b.outlet_id into tujuan from ck.pembeli b where b.id=nota.pembeli_id;
  if tujuan is null then return hasil; end if;
  if not exists(select from hrd.outlet o where o.id=tujuan and o.aktif) then
    raise exception 'Outlet pembeli sudah nonaktif. Matikan Diantar Logistik atau ganti outlet Pembeli.';
  end if;
  if nota.ambil_kapan<(statement_timestamp() at time zone 'Asia/Jakarta')::date then
    raise exception 'Ambil kapan sudah lewat. Ganti tanggalnya.';
  end if;
  insert into hrd.ambil_barang(nota_id,tanggal,outlet_id)
    values(nota.id,coalesce(nota.ambil_kapan,hrd.tanggal_antar(tujuan,statement_timestamp())),tujuan);
  return hasil||jsonb_build_object('tugas_antar',true);
end $$;

create or replace function public.ck_simpan_penjualan(data jsonb) returns jsonb
language sql security definer set search_path='' as $$ select ck.simpan_penjualan_antar(data,false) $$;
create or replace function public.ck_final_penjualan(data jsonb) returns jsonb
language sql security definer set search_path='' as $$ select ck.simpan_penjualan_antar(data,true) $$;

revoke all on function hrd.tandai_nota_void(),ck.simpan_penjualan_antar(jsonb,boolean),public.ck_outlet_pembeli(jsonb)
  from public,anon,authenticated;
grant execute on function public.ck_outlet_pembeli(jsonb) to authenticated;

create or replace view public.ck_penjualan with (security_barrier=true) as
select p.id,p.nomor,p.tanggal,p.pembeli_id,coalesce(p.pembeli_nama,b.nama) pembeli_nama,
  coalesce(p.pembeli_telepon,b.telepon) pembeli_telepon,p.status,p.total,p.catatan,
  p.dibuat_oleh,p.dibuat_pada,p.diubah_oleh,p.diubah_pada,p.final_oleh,p.final_pada,
  p.void_oleh,p.void_pada,p.alasan_void,
  coalesce(r.barang,array[]::text[]) barang,r.total_barang,
  coalesce(p.peran_pembuat,case when u.peran in ('owner','manager','inventory') then u.peran end) peran_pembuat,
  p.diantar,p.ambil_kapan,a.outlet_id antar_outlet_id,a.tanggal antar_tanggal
from ck.penjualan p join ck.pembeli b on b.id=p.pembeli_id
left join hrd.ambil_barang a on a.nota_id=p.id
left join public.profil pembuat on pembuat.id=p.dibuat_oleh and p.peran_pembuat is null
left join public.undangan u on u.id=pembuat.undangan_id
cross join lateral (
  select array_agg(x.nama_barang::text order by x.urutan) barang,count(*)::integer total_barang
  from ck.penjualan_baris x where x.penjualan_id=p.id
) r
where public.boleh_buka_ck();

create or replace function hrd.isian_ambil(a hrd.ambil_barang, d hrd.dokumen_ambil,
  tanggal date, tertunda_dari date, status_efektif text, status_sistem text,
  lewat_72_jam boolean, boleh_atur boolean)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'id',a.id,'faktur_id',a.faktur_id,'po_id',a.po_id,'nomor',d.nomor,'jenis',d.jenis,'tanggal',tanggal,
    'mode',coalesce(a.mode_jadwal,'manual'),'tertunda_dari',tertunda_dari,
    'versi_alur',case when a.versi_alur=2 or (a.status='Menunggu' and a.hasil is null and a.koreksi is null) then 2 else 1 end,
    'boleh_jadwal_ulang',coalesce(hrd.boleh_jadwal_ulang_ambil(a,d,status_efektif,boleh_atur),false),
    'tujuan',coalesce(a.outlet_id,'lain'),'antar_ke',coalesce(o.nama,a.alamat),'alamat',a.alamat,'catatan',a.catatan,
    'supplier',coalesce(d.asal,s.nama),'status',status_efektif,'status_sistem',status_sistem,
    'barang',case when d.dari_po then hrd.barang_ambil_po(d.id) else hrd.barang_ambil(d.id) end,
    'boleh_koreksi',d.status='Diterima' and not a.perlu_atur_ulang and status_efektif<>'Perlu atur ulang',
    'boleh_lapor',hrd.boleh_lapor_ambil(a,d.status,status_efektif,tanggal,lewat_72_jam,true),
    'boleh_lapor_gagal',hrd.boleh_lapor_ambil(a,d.status,status_efektif,tanggal,lewat_72_jam,false),
    'boleh_serah',d.status='Diterima' and status_efektif='Dalam perjalanan',
    'boleh_konfirmasi',d.status='Diterima' and status_efektif='Menunggu konfirmasi' and a.dilaporkan_oleh is distinct from auth.uid(),
    'hasil',a.hasil,'alasan',a.alasan,'keterangan',a.keterangan,
    'dilaporkan_oleh',a.dilaporkan_oleh,'nama_lapor',case when a.dilaporkan_oleh is not null then hrd.nama_akun(a.dilaporkan_oleh) end,
    'peran_lapor',a.peran_lapor,'dilaporkan_pada',a.dilaporkan_pada,
    'di_luar_jadwal',a.di_luar_jadwal,'foto',a.foto,'lintang',a.lintang,'bujur',a.bujur,
    'alasan_koreksi',a.alasan_koreksi,'alasan_lokasi',a.alasan_lokasi,
    'checkpoint_id',a.checkpoint_id,'foto_serah',a.foto_serah,
    'lintang_serah',a.lintang_serah,'bujur_serah',a.bujur_serah,
    'alasan_lokasi_serah',a.alasan_lokasi_serah,'keterangan_serah',a.keterangan_serah,
    'diserahkan_oleh',a.diserahkan_oleh,'nama_serah',case when a.diserahkan_oleh is not null then hrd.nama_akun(a.diserahkan_oleh) end,
    'peran_serah',a.peran_serah,'diserahkan_pada',a.diserahkan_pada,
    'alasan_belum_serah',a.alasan_belum_serah,'tanpa_bukti_serah',a.tanpa_bukti_serah,
    'perlu_dicek',a.alasan_lokasi is not null or a.alasan_lokasi_serah is not null,
    'riwayat',hrd.riwayat_ambil_json(a.id) || case when lewat_72_jam and a.dilaporkan_pada is not null then
      jsonb_build_array(jsonb_build_object(
        'pelaku',null,'nama_pelaku','Sistem','peran_pelaku',null,
        'waktu',a.dilaporkan_pada + interval '72 hours','aksi','Tutup percobaan','keputusan',null,
        'tanggal_lama',a.tanggal,'tanggal_baru',tanggal,
        'laporan_lama',jsonb_build_object('penutup','72 jam tanpa konfirmasi Purchasing',
          'hasil',a.hasil,'dilaporkan_pada',a.dilaporkan_pada)))
      else '[]'::jsonb end)
    -- Objek kedua: jsonb_build_object di atas sudah mencapai batas 100 argumen.
    || jsonb_build_object(
      'boleh_batal',d.jenis='Titipan' and d.status='Diterima'
        and status_efektif not in ('Dalam perjalanan','Diserahkan','Terambil')
        and (public.peran_saya()='owner' or (public.peran_saya() in ('manager','purchasing') and d.dibuat_oleh=auth.uid())),
      'foto_titipan',(select t.foto from hrd.titipan t where t.id=a.id),
      'nota_void',a.nota_void,
      'alasan_batal',(select t.alasan_batal from hrd.titipan t where t.id=a.id),
      'perlu_dicek',a.alasan_lokasi is not null or a.alasan_lokasi_serah is not null or a.nota_void)
  from (values (1)) seed
  left join ck.supplier s on s.id=d.supplier_id left join hrd.outlet o on o.id=a.outlet_id
$$;

create or replace function public.hrd_lapor_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
<<lapor>>
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  ambil hrd.ambil_barang;
  sekarang timestamptz := statement_timestamp();
  tanggal_efektif date;
  beda_hari boolean;
  hasil text := data->>'hasil';
  alasan text := data->>'alasan';
  alasan_lokasi text := nullif(btrim(data->>'alasan_lokasi'),'');
  catatan text := btrim(coalesce(data->>'keterangan',''));
  foto text := case when nullif(data->>'foto_id','') is not null then auth.uid()::text||'/'||(data->>'foto_id')::uuid::text||'.jpg' end;
  lintang double precision := (data->>'lintang')::double precision;
  bujur double precision := (data->>'bujur')::double precision;
  peran public.peran := public.peran_saya();
  status_baru text;
begin
  perform hrd.periksa(array['owner','manager','purchasing','logistik']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or dokumen.status<>'Diterima' then raise exception 'Pengambilan belum tersedia.'; end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or not hrd.boleh_lapor_ambil(ambil,dokumen.status,sekarang,hasil='Sudah diambil') then
    raise exception 'Pengambilan sudah berubah. Muat ulang daftar.';
  end if;
  tanggal_efektif:=hrd.tanggal_efektif_ambil(ambil,sekarang);
  beda_hari:=tanggal_efektif is distinct from (sekarang at time zone 'Asia/Jakarta')::date;
  if beda_hari and not coalesce((data->>'konfirmasi_tanggal')::boolean,false) then
    raise exception 'Konfirmasi pengambilan di luar tanggal yang dijadwalkan.';
  end if;
  if coalesce(hasil,'') not in ('Sudah diambil','Tidak bisa diambil') then raise exception 'Pilih hasil pengambilan.'; end if;
  if (lintang is null)<>(bujur is null) or lintang not between -90 and 90 or bujur not between -180 and 180 then
    raise exception 'Koordinat GPS belum valid.';
  end if;
  if foto is not null and not exists(select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=foto) then
    raise exception 'Foto bukti belum diunggah.';
  end if;
  if foto is not null and (foto=ambil.foto or foto=ambil.foto_serah or exists(
    select from hrd.ambil_barang_riwayat r where r.laporan_lama->>'foto'=foto or r.laporan_lama->>'foto_serah'=foto)) then
    raise exception 'Foto bukti sudah dipakai pada laporan sebelumnya.';
  end if;
  if hasil='Sudah diambil' and foto is null then
    raise exception 'Tambahkan foto bukti.';
  end if;
  if lintang is null and alasan_lokasi is null then
    raise exception 'Isi alasan saat GPS tidak terbaca.';
  end if;
  if hasil='Tidak bisa diambil' and coalesce(alasan,'') not in (case dokumen.jenis when 'Titipan' then 'Tempat ambil tutup' when 'CK' then 'Central Kitchen tutup' else 'Supplier tutup' end,'Barang belum siap','Lainnya') then
    raise exception 'Pilih alasan pengambilan gagal.';
  end if;
  if greatest(char_length(catatan),coalesce(char_length(alasan_lokasi),0))>500 then
    raise exception 'Keterangan maksimal 500 karakter.';
  end if;
  status_baru:=case when hasil='Sudah diambil' then 'Dalam perjalanan' else 'Menunggu konfirmasi' end;
  if ambil.faktur_id is null and (ambil.dilaporkan_pada is not null or ambil.koreksi is not null) then
    perform hrd.arsipkan_percobaan_ambil(ambil,sekarang,auth.uid(),
      hrd.status_ambil(ambil,dokumen.status,sekarang),'Pengambilan berikutnya tercatat');
  end if;
  update hrd.ambil_barang a set tanggal=coalesce(tanggal_efektif,ambil.tanggal),
    status=status_baru,versi_alur=2,perlu_atur_ulang=false,
    keputusan=null,diputuskan_pada=null,koreksi=null,dikoreksi_oleh=null,dikoreksi_pada=null,alasan_koreksi=null,
    asal_tunda=coalesce(ambil.asal_tunda,hrd.tertunda_dari_ambil(ambil,sekarang)),
    hasil=lapor.hasil,alasan=case when lapor.hasil='Tidak bisa diambil' then lapor.alasan end,
    keterangan=lapor.catatan,dilaporkan_oleh=auth.uid(),peran_lapor=lapor.peran,dilaporkan_pada=sekarang,
    di_luar_jadwal=beda_hari,alasan_lokasi=case when lapor.lintang is null then lapor.alasan_lokasi end,
    foto=lapor.foto,lintang=lapor.lintang,bujur=lapor.bujur,
    checkpoint_id=null,foto_serah=null,lintang_serah=null,bujur_serah=null,alasan_lokasi_serah=null,
    keterangan_serah=null,diserahkan_oleh=null,peran_serah=null,diserahkan_pada=null,
    alasan_belum_serah=null,tanpa_bukti_serah=false
  where a.id=faktur;
  if status_baru='Menunggu konfirmasi' then
    perform hrd.buat_pemberitahuan('Tidak bisa diambil',
      case when dokumen.jenis='Titipan' then 'Konfirmasi laporan pengambilan titipan.'
        when dokumen.jenis='CK' then 'Konfirmasi laporan pengambilan Nota Penjualan.'
        when dari_po then 'Konfirmasi laporan pengambilan pada Purchase Order.' else 'Konfirmasi laporan pengambilan pada Faktur.' end,
      case when dokumen.jenis<>'Supplier' then '/head-office/pengantaran-barang/'
        when dari_po then '/central-kitchen/purchase-order/' else '/central-kitchen/faktur-pembelian/' end||'?id='||faktur::text,
      akun=>case when dokumen.jenis<>'CK' then dokumen.dibuat_oleh end,
      peran=>case when dokumen.jenis='CK' then 'purchasing'::public.peran end);
  end if;
  return status_baru;
end $$;
