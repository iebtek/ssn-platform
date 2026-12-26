-- P146 bagian Produk: sambungan ke tabel P146-1b (outlet.bahan, outlet.bahan_satuan, outlet.bahan_outlet, outlet.stok_saldo).
-- Mengaktifkan foreign key resep, validasi US-9 terhadap outlet.bahan_outlet, pembacaan harga modal dari outlet.stok_saldo,
-- serta penolakan hapus, nonaktif, hapus satuan, dan lepas outlet bahan di 1b bila masih dipakai resep Produk.

-- ============================================================
-- 1. Foreign key baris resep ke master bahan dan satuan 1b
-- ============================================================
alter table outlet.resep_baris
  add constraint outlet_resep_baris_bahan_fk
    foreign key (bahan_id) references outlet.bahan(id) on delete restrict,
  add constraint outlet_resep_baris_bahan_satuan_fk
    foreign key (bahan_satuan_id) references outlet.bahan_satuan(id) on delete restrict;

-- ============================================================
-- 2. Helper cek pemakaian bahan di resep aktif (langsung & lewat Master Resep)
-- ============================================================
create function outlet.bahan_dipakai_resep(
  p_bahan_id uuid,
  p_outlet_id text default null,
  p_satuan_id uuid default null
) returns text
language sql stable security definer set search_path = '' as $$
  with mr_pakai as (
    select distinct r.id as mr_id, mv.nama as mr_nama
    from outlet.master_resep r
    join outlet.master_resep_versi mv on mv.master_resep_id = r.id
      and mv.id in (r.berlaku_versi_id, r.draf_versi_id, r.jadwal_versi_id)
    join outlet.resep_baris b on b.pemilik_tipe = 'master_resep'
      and b.pemilik_versi_id = mv.id
      and b.ref_tipe = 'bahan'
      and b.bahan_id = p_bahan_id
      and (p_satuan_id is null or b.bahan_satuan_id = p_satuan_id)
    where r.dihapus_pada is null
  ),
  utama_pakai as (
    select distinct 'Produk Utama ' || pv.nama as label
    from outlet.produk_utama p
    join outlet.produk_utama_versi pv on pv.produk_id = p.id
      and pv.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
    join outlet.resep_baris b on b.pemilik_tipe = 'produk_utama'
      and b.pemilik_versi_id = pv.id
    where p.dihapus_pada is null
      and (
        p_outlet_id is null
        or pv.jual_semua
        or p_outlet_id = any(coalesce(pv.outlet_ids, '{}'::text[]))
      )
      and (
        (b.ref_tipe = 'bahan' and b.bahan_id = p_bahan_id and (p_satuan_id is null or b.bahan_satuan_id = p_satuan_id))
        or (b.ref_tipe = 'master_resep' and b.master_resep_id in (select mr_id from mr_pakai))
      )
  ),
  ekstra_pakai as (
    select distinct 'Ekstra ' || ev.nama || ' (' || ep.nama || ')' as label
    from outlet.produk_ekstra e
    join outlet.produk_ekstra_versi ev on ev.ekstra_id = e.id
      and ev.id in (e.berlaku_versi_id, e.draf_versi_id, e.jadwal_versi_id)
    join outlet.produk_ekstra_pilihan ep on ep.versi_id = ev.id
    join outlet.resep_baris b on b.pemilik_tipe = 'ekstra_pilihan'
      and b.pemilik_versi_id = ev.id
      and b.pilihan_id = ep.id
    where e.dihapus_pada is null
      and (
        p_outlet_id is null
        or ev.jual_semua
        or p_outlet_id = any(coalesce(ev.outlet_ids, '{}'::text[]))
      )
      and (
        (b.ref_tipe = 'bahan' and b.bahan_id = p_bahan_id and (p_satuan_id is null or b.bahan_satuan_id = p_satuan_id))
        or (b.ref_tipe = 'master_resep' and b.master_resep_id in (select mr_id from mr_pakai))
      )
  ),
  semua as (
    select 'Master Resep ' || mr_nama as label
    from mr_pakai
    where p_outlet_id is null
    union
    select label from utama_pakai
    union
    select label from ekstra_pakai
  )
  select string_agg(label, ', ' order by label) from semua;
$$;

-- ============================================================
-- 3. Validasi simpan_resep_baris terhadap outlet.bahan dan outlet.bahan_satuan
-- ============================================================
create or replace function outlet.simpan_resep_baris(
  p_tipe text,
  p_versi_id uuid,
  p_pilihan_id uuid,
  p_resep jsonb
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_item jsonb;
  v_urut integer := 0;
  v_id uuid;
  v_jumlah numeric;
  v_satuan uuid;
  v_bahan_status text;
  v_bahan_nama text;
begin
  if p_resep is null then
    return;
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_resep->'master', '[]'::jsonb))
  loop
    if p_tipe = 'master_resep' then
      raise exception 'Master Resep tidak boleh berisi Master Resep lain.';
    end if;
    v_urut := v_urut + 1;
    v_id := (v_item->>'id')::uuid;
    v_jumlah := (v_item->>'jumlah')::numeric;
    if v_jumlah is null or v_jumlah <= 0 then
      raise exception 'Takaran Master Resep harus lebih dari 0.';
    end if;
    if not exists (select 1 from outlet.master_resep where id = v_id and dihapus_pada is null) then
      raise exception 'Master Resep tidak ditemukan.';
    end if;
    insert into outlet.resep_baris(pemilik_tipe, pemilik_versi_id, pilihan_id, urutan, ref_tipe, master_resep_id, jumlah)
    values (p_tipe, p_versi_id, p_pilihan_id, v_urut, 'master_resep', v_id, v_jumlah);
  end loop;

  for v_item in select * from jsonb_array_elements(coalesce(p_resep->'bahan', '[]'::jsonb))
  loop
    v_urut := v_urut + 1;
    v_id := nullif(btrim(coalesce(v_item->>'bahan_id', '')), '')::uuid;
    v_satuan := nullif(btrim(coalesce(v_item->>'bahan_satuan_id', '')), '')::uuid;
    v_jumlah := (v_item->>'jumlah')::numeric;
    if v_id is null or v_jumlah is null or v_jumlah <= 0 then
      raise exception 'Takaran bahan harus lebih dari 0.';
    end if;

    select b.status, b.nama into v_bahan_status, v_bahan_nama
    from outlet.bahan b
    where b.id = v_id and b.dihapus_pada is null;
    if v_bahan_nama is null then
      raise exception 'Bahan baku outlet tidak ditemukan.';
    end if;
    if v_bahan_status <> 'aktif' then
      raise exception 'Bahan % sudah nonaktif.', v_bahan_nama;
    end if;

    if v_satuan is null then
      select u.id into v_satuan
      from outlet.bahan_satuan u
      where u.bahan_id = v_id and u.urutan = 1;
    else
      perform 1
      from outlet.bahan_satuan u
      where u.id = v_satuan and u.bahan_id = v_id;
      if not found then
        raise exception 'Satuan bahan tidak cocok dengan %.', v_bahan_nama;
      end if;
    end if;
    if v_satuan is null then
      raise exception 'Satuan dasar bahan % tidak ditemukan.', v_bahan_nama;
    end if;

    insert into outlet.resep_baris(pemilik_tipe, pemilik_versi_id, pilihan_id, urutan, ref_tipe, bahan_id, bahan_satuan_id, jumlah)
    values (p_tipe, p_versi_id, p_pilihan_id, v_urut, 'bahan', v_id, v_satuan, v_jumlah);
  end loop;
end $$;

-- ============================================================
-- 4. Validasi US-9 terhadap outlet.bahan_outlet (langsung & lewat Master Resep)
-- ============================================================
create function outlet.validasi_bahan_outlet_resep(
  p_tipe text,
  p_versi_id uuid,
  p_jual_semua boolean,
  p_outlet_ids text[]
) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  r_bahan record;
  v_kurang text;
  v_masalah text := '';
begin
  for r_bahan in
    with baris_langsung as (
      select b.ref_tipe, b.bahan_id, b.master_resep_id
      from outlet.resep_baris b
      where b.pemilik_versi_id = p_versi_id
        and b.pemilik_tipe = p_tipe
    ),
    bahan_dipakai as (
      select distinct bl.bahan_id
      from baris_langsung bl
      where bl.ref_tipe = 'bahan' and bl.bahan_id is not null
      union
      select distinct rb.bahan_id
      from baris_langsung bl
      join outlet.master_resep mr on mr.id = bl.master_resep_id and mr.dihapus_pada is null
      join outlet.resep_baris rb on rb.pemilik_tipe = 'master_resep'
        and rb.pemilik_versi_id = coalesce(mr.berlaku_versi_id, mr.draf_versi_id, mr.jadwal_versi_id)
        and rb.ref_tipe = 'bahan'
        and rb.bahan_id is not null
      where bl.ref_tipe = 'master_resep'
    )
    select bh.id, bh.nama, bh.status, bh.dihapus_pada
    from bahan_dipakai bd
    join outlet.bahan bh on bh.id = bd.bahan_id
    order by lower(bh.nama)
  loop
    if r_bahan.dihapus_pada is not null or r_bahan.status <> 'aktif' then
      v_masalah := v_masalah || case when v_masalah = '' then '' else '; ' end ||
        format('Bahan %s sudah tidak aktif', r_bahan.nama);
      continue;
    end if;

    select string_agg(o.id, ', ' order by o.id) into v_kurang
    from outlet.produk_outlet_layak() o
    where (p_jual_semua or o.id = any(coalesce(p_outlet_ids, '{}'::text[])))
      and not exists (
        select 1 from outlet.bahan_outlet bo
        where bo.bahan_id = r_bahan.id
          and bo.outlet_id = o.id
          and bo.berlaku = true
      );

    if v_kurang is not null then
      v_masalah := v_masalah || case when v_masalah = '' then '' else '; ' end ||
        format('Bahan %s belum berlaku di %s', r_bahan.nama, v_kurang);
    end if;
  end loop;

  if v_masalah <> '' then
    raise exception '%', v_masalah || '.';
  end if;
end $$;

create function outlet.validasi_us9_master_versi(p_master_id uuid, p_versi_id uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  r record;
  v_masalah text[] := '{}'::text[];
begin
  for r in
    select 'Produk Utama ' || v.nama as nama, v.jual_semua, v.outlet_ids
    from outlet.produk_utama p
    join outlet.produk_utama_versi v on v.produk_id = p.id
    where p.dihapus_pada is null
      and ((p.tampil and v.id = p.berlaku_versi_id)
        or (p.jadwal_gagal is null and v.id = p.jadwal_versi_id))
      and exists (
        select 1 from outlet.resep_baris b
        where b.pemilik_tipe = 'produk_utama' and b.pemilik_versi_id = v.id and b.master_resep_id = p_master_id
      )
    union
    select 'Ekstra ' || v.nama || ' (' || pilihan.nama || ')', v.jual_semua, v.outlet_ids
    from outlet.produk_ekstra e
    join outlet.produk_ekstra_versi v on v.ekstra_id = e.id
    join outlet.produk_ekstra_pilihan pilihan on pilihan.versi_id = v.id
    where e.dihapus_pada is null
      and ((e.status = 'aktif' and v.id = e.berlaku_versi_id)
        or (e.jadwal_gagal is null and v.id = e.jadwal_versi_id))
      and exists (
        select 1 from outlet.resep_baris b
        where b.pemilik_tipe = 'ekstra_pilihan' and b.pemilik_versi_id = v.id
          and b.pilihan_id = pilihan.id and b.master_resep_id = p_master_id
      )
    order by 1, 2, 3
  loop
    begin
      perform outlet.validasi_bahan_outlet_resep('master_resep', p_versi_id, r.jual_semua, r.outlet_ids);
    exception when raise_exception then
      v_masalah := array_append(v_masalah, r.nama || ' · ' || sqlerrm);
    end;
  end loop;

  if cardinality(v_masalah) > 0 then
    raise exception 'Master Resep tidak bisa diterapkan: %', array_to_string(v_masalah, '; ');
  end if;
end $$;

create or replace function outlet.validasi_us9_utama_versi(p_produk_id uuid, p_versi_id uuid, p_wajib_resep boolean default false) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v outlet.produk_utama_versi;
  r_ekstra record;
  v_kurang text;
  v_jml_resep integer;
  v_daftar_masalah text;
begin
  select * into v from outlet.produk_utama_versi where id = p_versi_id;
  if v.id is null then
    raise exception 'Versi produk utama tidak ditemukan.';
  end if;

  perform outlet.validasi_daftar_outlet(v.jual_semua, v.outlet_ids);

  if p_wajib_resep and outlet.bahan_terhubung() then
    select count(*) into v_jml_resep
    from outlet.resep_baris b
    where b.pemilik_tipe = 'produk_utama' and b.pemilik_versi_id = v.id;
    if v_jml_resep = 0 then
      raise exception 'Tambahkan bahan atau master resep sebelum menampilkan produk di menu.';
    end if;
  end if;

  perform outlet.validasi_bahan_outlet_resep('produk_utama', v.id, v.jual_semua, v.outlet_ids);

  v_daftar_masalah := '';
  for r_ekstra in
    select e.id, ev.nama, ev.wajib, ev.jual_semua, ev.outlet_ids
    from outlet.produk_ekstra e
    join outlet.produk_ekstra_versi ev on ev.id = coalesce(e.berlaku_versi_id, e.draf_versi_id, e.jadwal_versi_id)
    where e.dihapus_pada is null and e.id = any(coalesce(v.ekstra_ids, '{}'::uuid[])) and ev.wajib
      and (e.status = 'aktif' or e.jadwal_versi_id is not null)
  loop
    v_kurang := outlet.cakupan_kurang(v.jual_semua, v.outlet_ids, r_ekstra.jual_semua, r_ekstra.outlet_ids);
    if v_kurang is not null then
      v_daftar_masalah := v_daftar_masalah || case when v_daftar_masalah = '' then '' else '; ' end ||
        format('Ekstra wajib %s tidak dijual di %s', r_ekstra.nama, v_kurang);
    end if;
  end loop;
  if v_daftar_masalah <> '' then
    raise exception '%', v_daftar_masalah || '.';
  end if;

  perform outlet.validasi_outlet_pemakai_paket(p_produk_id, v.jual_semua, v.outlet_ids);
end $$;

create or replace function outlet.validasi_us9_ekstra_versi(p_ekstra_id uuid, p_versi_id uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v outlet.produk_ekstra_versi;
  r_menu record;
  v_kurang text;
  v_daftar_masalah text := '';
begin
  select * into v from outlet.produk_ekstra_versi where id = p_versi_id;
  if v.id is null then
    raise exception 'Versi kelompok ekstra tidak ditemukan.';
  end if;
  perform outlet.validasi_daftar_outlet(v.jual_semua, v.outlet_ids);

  -- Bahan pilihan inventori (termasuk lewat Master Resep) wajib berlaku di seluruh outlet ekstra.
  perform outlet.validasi_bahan_outlet_resep('ekstra_pilihan', v.id, v.jual_semua, v.outlet_ids);

  if not v.wajib then
    return;
  end if;

  for r_menu in
    select distinct p.id, mv.nama, mv.jual_semua, mv.outlet_ids
    from outlet.produk_utama p
    join outlet.produk_utama_versi mv on mv.produk_id = p.id
      and mv.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
    where p.dihapus_pada is null and p_ekstra_id = any(mv.ekstra_ids)
  loop
    v_kurang := outlet.cakupan_kurang(r_menu.jual_semua, r_menu.outlet_ids, v.jual_semua, v.outlet_ids);
    if v_kurang is not null then
      v_daftar_masalah := v_daftar_masalah || case when v_daftar_masalah = '' then '' else '; ' end ||
        format('%s (%s)', r_menu.nama, v_kurang);
    end if;
  end loop;
  if v_daftar_masalah <> '' then
    raise exception 'Ekstra wajib masih dipasang di produk: %. Bereskan dulu di Produk Utama.', v_daftar_masalah;
  end if;
end $$;

-- ============================================================
-- 5. Tambah data bahan + harga_modal per outlet dari outlet.stok_saldo di outlet_produk_muat()
-- ============================================================
create or replace function public.outlet_produk_muat() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform outlet.periksa_baca_produk();
  perform outlet.evaluasi_jadwal_produk();

  return jsonb_build_object(
    'terhubung_bahan', outlet.bahan_terhubung(),
    'sekarang_wib', to_char(outlet.sekarang_wib(), 'YYYY-MM-DD"T"HH24:MI'),
    'outlets', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'nama', o.nama, 'status', o.status) order by o.id)
      from outlet.produk_outlet_layak() o
    ), '[]'::jsonb),
    'bahan', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id,
        'sku', b.sku,
        'nama', b.nama,
        'status', b.status,
        'satuan', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', u.id,
            'urutan', u.urutan,
            'satuan', u.satuan,
            'konversi_ke_dasar', u.konversi_ke_dasar,
            'status', u.status
          ) order by u.urutan)
          from outlet.bahan_satuan u
          where u.bahan_id = b.id
        ), '[]'::jsonb),
        'outlet_ids', coalesce((
          select jsonb_agg(bo.outlet_id order by bo.outlet_id)
          from outlet.bahan_outlet bo
          where bo.bahan_id = b.id and bo.berlaku = true
        ), '[]'::jsonb),
        'harga_modal', coalesce((
          select jsonb_object_agg(o.id, s.harga_modal)
          from outlet.produk_outlet_layak() o
          left join outlet.stok_saldo s on s.outlet_id = o.id and s.bahan_id = b.id
        ), '{}'::jsonb)
      ) order by lower(b.nama), b.id)
      from outlet.bahan b
      where b.dihapus_pada is null
    ), '[]'::jsonb),
    'kategori', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', k.id,
        'nama', k.nama,
        'dipakai', (
          (select count(distinct p.id) from outlet.produk_utama p
            join outlet.produk_utama_versi v on v.produk_id = p.id
              and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
            where p.dihapus_pada is null and v.kategori_id = k.id)
          +
          (select count(distinct pk.id) from outlet.produk_paket pk
            join outlet.produk_paket_versi pv on pv.paket_id = pk.id
              and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
            where pk.dihapus_pada is null and pv.kategori_id = k.id)
        )
      ) order by lower(k.nama))
      from outlet.kategori_produk k
    ), '[]'::jsonb),
    'satuan', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'nama', s.nama,
        'dipakai', (
          (select count(distinct r.id) from outlet.master_resep r
            join outlet.master_resep_versi v on v.master_resep_id = r.id
              and v.id in (r.berlaku_versi_id, r.draf_versi_id, r.jadwal_versi_id)
            where r.dihapus_pada is null and v.satuan_id = s.id)
          +
          (select count(distinct p.id) from outlet.produk_utama p
            join outlet.produk_utama_versi v on v.produk_id = p.id
              and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
            where p.dihapus_pada is null and v.satuan_id = s.id)
        )
      ) order by lower(s.nama))
      from outlet.satuan_produk s
    ), '[]'::jsonb),
    'master_resep', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id,
        'status', r.status,
        'berlaku', outlet.json_versi_master(r.berlaku_versi_id),
        'draf', case when r.draf_versi_id is not null then outlet.json_versi_master(r.draf_versi_id) else null end,
        'jadwal', case when r.jadwal_waktu is not null and r.jadwal_versi_id is not null then jsonb_build_object(
          'waktu', to_char(r.jadwal_waktu, 'YYYY-MM-DD"T"HH24:MI'),
          'gagal', r.jadwal_gagal,
          'versi', outlet.json_versi_master(r.jadwal_versi_id)
        ) else null end,
        'riwayat', outlet.json_riwayat('master_resep', r.id)
      ) order by r.dibuat_pada desc, r.id)
      from outlet.master_resep r
      where r.dihapus_pada is null
    ), '[]'::jsonb),
    'ekstra', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id,
        'status', e.status,
        'berlaku', outlet.json_versi_ekstra(e.berlaku_versi_id),
        'draf', case when e.draf_versi_id is not null then outlet.json_versi_ekstra(e.draf_versi_id) else null end,
        'jadwal', case when e.jadwal_waktu is not null and e.jadwal_versi_id is not null then jsonb_build_object(
          'waktu', to_char(e.jadwal_waktu, 'YYYY-MM-DD"T"HH24:MI'),
          'gagal', e.jadwal_gagal,
          'versi', outlet.json_versi_ekstra(e.jadwal_versi_id)
        ) else null end,
        'riwayat', outlet.json_riwayat('ekstra', e.id)
      ) order by e.dibuat_pada desc, e.id)
      from outlet.produk_ekstra e
      where e.dihapus_pada is null
    ), '[]'::jsonb),
    'utama', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'tampil', p.tampil,
        'terjual', p.terjual,
        'berlaku', outlet.json_versi_utama(p.berlaku_versi_id),
        'draf', case when p.draf_versi_id is not null then outlet.json_versi_utama(p.draf_versi_id) else null end,
        'jadwal', case when p.jadwal_waktu is not null and p.jadwal_versi_id is not null then jsonb_build_object(
          'waktu', to_char(p.jadwal_waktu, 'YYYY-MM-DD"T"HH24:MI'),
          'gagal', p.jadwal_gagal,
          'versi', outlet.json_versi_utama(p.jadwal_versi_id)
        ) else null end,
        'riwayat', outlet.json_riwayat('utama', p.id)
      ) order by p.dibuat_pada desc, p.id)
      from outlet.produk_utama p
      where p.dihapus_pada is null
    ), '[]'::jsonb),
    'paket', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', pk.id,
        'tampil', pk.tampil,
        'terjual', pk.terjual,
        'berlaku', outlet.json_versi_paket(pk.berlaku_versi_id),
        'draf', case when pk.draf_versi_id is not null then outlet.json_versi_paket(pk.draf_versi_id) else null end,
        'jadwal', case when pk.jadwal_waktu is not null and pk.jadwal_versi_id is not null then jsonb_build_object(
          'waktu', to_char(pk.jadwal_waktu, 'YYYY-MM-DD"T"HH24:MI'),
          'gagal', pk.jadwal_gagal,
          'versi', outlet.json_versi_paket(pk.jadwal_versi_id)
        ) else null end,
        'riwayat', outlet.json_riwayat('paket', pk.id)
      ) order by pk.dibuat_pada desc, pk.id)
      from outlet.produk_paket pk
      where pk.dihapus_pada is null
    ), '[]'::jsonb)
  );
end $$;

-- ============================================================
-- 6. Ganti fungsi 1b berbasis versi terbaru (koreksi 1b dipertahankan utuh) + cek balik resep
-- ============================================================
create or replace function public.outlet_simpan_bahan(data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_lama outlet.bahan;
  v_sku text := btrim(coalesce(data->>'sku', ''));
  v_nama text := btrim(coalesce(data->>'nama', ''));
  v_status text := coalesce(nullif(btrim(coalesce(data->>'status', '')), ''), 'aktif');
  v_monitor boolean := coalesce((data->>'monitor')::boolean, false);
  v_min numeric;
  v_frekuensi jsonb;
  v_sumber text := coalesce(nullif(btrim(coalesce(data->>'sumber', '')), ''), 'Supplier luar');
  v_ck_jenis ck.jenis_item;
  v_ck_id uuid;
  v_ck record;
  v_pemakai text;
  v_satuan_dasar_lama text;
  v_satuan_dasar_baru text;
  v_unit record;
  v_unit_seen text[] := array[]::text[];
  v_kept_ids uuid[] := array[]::uuid[];
  v_satuan_map jsonb := '[]'::jsonb;
  v_unit_row record;
  v_unit_raw_id uuid;
  v_match_id uuid;
  v_unit_nama text;
  v_konversi numeric;
  v_harga_beli numeric;
  v_outlet_item record;
  v_outlet_id text;
  v_berlaku boolean;
  v_min_outlet numeric;
  v_modal_awal numeric;
  v_saldo numeric;
  v_punya_kartu boolean;
  v_ck_satuan_ada boolean := false;
  v_tautan_tetap boolean := false;
  v_satuan_resep record;
  v_pakai_resep text;
begin
  perform outlet.periksa_tulis_bahan(false);
  -- Ambil kunci Produk sebelum mengubah bahan yang bisa dipakai resep.
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  perform pg_advisory_xact_lock(hashtext('outlet.bahan_simpan'));

  if v_nama = '' then
    raise exception 'Nama bahan wajib diisi.';
  end if;
  if v_sku = '' then
    raise exception 'SKU bahan wajib diisi.';
  end if;
  if v_status not in ('aktif', 'nonaktif') then
    raise exception 'Status bahan tidak valid.';
  end if;
  if v_sumber not in ('Supplier luar', 'CK') then
    raise exception 'Sumber bahan tidak valid.';
  end if;

  if v_id is not null then
    select * into v_lama
    from outlet.bahan
    where id = v_id and dihapus_pada is null
    for update;
    if v_lama.id is null then
      raise exception 'TIDAK_DITEMUKAN';
    end if;
  end if;

  if char_length(v_nama) > 30 and (v_id is null or v_nama is distinct from v_lama.nama) then
    raise exception 'Nama lebih dari 30 karakter';
  end if;

  if exists (
    select 1 from outlet.bahan b
    where b.dihapus_pada is null
      and lower(btrim(b.sku)) = lower(v_sku)
      and (v_id is null or b.id <> v_id)
  ) then
    raise exception 'SKU sudah dipakai bahan outlet lain.';
  end if;

  if v_id is not null and v_status = 'nonaktif' then
    v_pakai_resep := outlet.bahan_dipakai_resep(v_id);
    if v_pakai_resep is not null then
      raise exception 'Bahan masih dipakai di resep: %. Bereskan dulu sebelum menonaktifkan.', v_pakai_resep;
    end if;
  end if;

  if jsonb_typeof(data->'satuan') is distinct from 'array'
     or jsonb_array_length(data->'satuan') not between 1 and 3 then
    raise exception 'Satuan bahan harus 1 sampai 3 baris.';
  end if;

  v_satuan_dasar_baru := btrim(coalesce(data#>>'{satuan,0,satuan}', ''));
  if v_satuan_dasar_baru = '' then
    raise exception 'Satuan dasar wajib diisi.';
  end if;
  if v_id is not null then
    select u.satuan into v_satuan_dasar_lama
    from outlet.bahan_satuan u
    where u.bahan_id = v_id and u.urutan = 1;
    if v_satuan_dasar_lama is not null and v_satuan_dasar_lama is distinct from v_satuan_dasar_baru then
      raise exception 'SATUAN_DASAR_TERKUNCI';
    end if;
  end if;

  -- Validasi semua baris satuan.
  for v_unit in select value, ordinality from jsonb_array_elements(data->'satuan') with ordinality loop
    v_unit_nama := btrim(coalesce(v_unit.value->>'satuan', ''));
    if v_unit_nama = '' then
      raise exception 'Nama satuan wajib diisi.';
    end if;
    if lower(v_unit_nama) = any(v_unit_seen) then
      raise exception 'Nama satuan tidak boleh sama.';
    end if;
    v_unit_seen := array_append(v_unit_seen, lower(v_unit_nama));

    v_konversi := nullif(btrim(coalesce(v_unit.value->>'konversi_ke_dasar', '')), '')::numeric;
    if v_unit.ordinality = 1 then
      if v_konversi is distinct from 1 then
        raise exception 'Konversi satuan dasar harus 1.';
      end if;
    elsif v_konversi is null or v_konversi <= 0 or v_konversi = 'Infinity' then
      raise exception 'Konversi satuan harus lebih dari 0.';
    end if;

    v_harga_beli := nullif(btrim(coalesce(v_unit.value->>'harga_beli', '')), '')::numeric;
    if v_harga_beli is not null and (v_harga_beli < 0 or v_harga_beli = 'Infinity') then
      raise exception 'Harga beli satuan harus nol atau positif.';
    end if;
  end loop;

  -- Validasi tautan barang CK (baca dari public.ck_harga_produk).
  if v_sumber = 'CK' then
    v_ck_jenis := nullif(btrim(coalesce(data->>'tautan_ck_jenis', '')), '')::ck.jenis_item;
    v_ck_id := nullif(btrim(coalesce(data->>'tautan_ck_item_id', '')), '')::uuid;
    if v_ck_jenis is null or v_ck_id is null then
      raise exception 'Pilih barang CK sebelum menyimpan.';
    end if;

    v_tautan_tetap := v_id is not null and v_lama.tautan_ck_jenis = v_ck_jenis and v_lama.tautan_ck_item_id = v_ck_id;

    select h.jenis_item, h.item_id, h.nama, h.satuan into v_ck
    from public.ck_harga_produk h
    where h.jenis_item = v_ck_jenis and h.item_id = v_ck_id;
    if not found and not v_tautan_tetap then
      raise exception 'Barang CK tidak ditemukan atau sudah tidak dijual.';
    end if;

    select b.nama into v_pemakai
    from outlet.bahan b
    where b.dihapus_pada is null
      and b.tautan_ck_jenis = v_ck_jenis
      and b.tautan_ck_item_id = v_ck_id
      and (v_id is null or b.id <> v_id)
    limit 1;
    if v_pemakai is not null then
      raise exception 'Barang CK sudah dipakai bahan %. Pilih barang lain.', v_pemakai;
    end if;

    if v_ck.satuan is not null then
      v_ck_satuan_ada := lower(btrim(v_ck.satuan)) = any(v_unit_seen);
      if not v_ck_satuan_ada then
        if v_tautan_tetap then
          raise exception 'Satuan % masih tertaut ke barang CK %. Nama satuan tidak bisa diubah atau dihapus.', v_ck.satuan, v_ck.nama;
        end if;
        raise exception 'Satuan % belum ada di bahan ini. Tambahkan di tabel Satuan bahan atau pilih barang CK lain.', v_ck.satuan;
      end if;
    end if;
  else
    v_ck_jenis := null;
    v_ck_id := null;
  end if;

  -- Pertahankan min_stok dan frekuensi_opname lama saat Monitor dimatikan.
  if v_id is not null and not v_monitor then
    v_min := coalesce(v_lama.min_stok, 0);
    v_frekuensi := v_lama.frekuensi_opname;
  else
    v_min := coalesce(nullif(btrim(coalesce(data->>'min_stok', '')), '')::numeric, case when v_id is not null then v_lama.min_stok else 0 end, 0);
    if v_min < 0 or v_min <> round(v_min, 3) then
      raise exception 'Stok minimum harus nol atau positif (maksimal 3 desimal).';
    end if;
    if data ? 'frekuensi_opname' then
      v_frekuensi := case when jsonb_typeof(data->'frekuensi_opname') = 'null' then null else data->'frekuensi_opname' end;
    else
      v_frekuensi := v_lama.frekuensi_opname;
    end if;
  end if;

  if v_id is null then
    insert into outlet.bahan (
      sku, nama, status, monitor, min_stok, frekuensi_opname,
      tautan_ck_jenis, tautan_ck_item_id, dibuat_oleh, dibuat_pada
    )
    values (
      v_sku, v_nama, v_status, v_monitor, v_min, v_frekuensi,
      v_ck_jenis, v_ck_id, auth.uid(), now()
    )
    returning id into v_id;
  else
    update outlet.bahan
    set sku = v_sku,
        nama = v_nama,
        status = v_status,
        monitor = v_monitor,
        min_stok = v_min,
        frekuensi_opname = v_frekuensi,
        tautan_ck_jenis = v_ck_jenis,
        tautan_ck_item_id = v_ck_id,
        diubah_oleh = auth.uid(),
        diubah_pada = now()
    where id = v_id;
  end if;

  -- Perbarui baris satuan di tempat agar id tetap stabil untuk rujukan resep Produk.
  for v_unit in select value, ordinality from jsonb_array_elements(data->'satuan') with ordinality loop
    v_match_id := null;
    if v_unit.ordinality = 1 then
      select u.id into v_match_id
      from outlet.bahan_satuan u
      where u.bahan_id = v_id and u.urutan = 1
      limit 1;
    else
      v_unit_raw_id := nullif(btrim(coalesce(v_unit.value->>'id', '')), '')::uuid;
      if v_unit_raw_id is not null then
        select u.id into v_match_id
        from outlet.bahan_satuan u
        where u.bahan_id = v_id and u.id = v_unit_raw_id and u.urutan > 1 and not (u.id = any(v_kept_ids))
        limit 1;
      end if;
      if v_match_id is null then
        select u.id into v_match_id
        from outlet.bahan_satuan u
        where u.bahan_id = v_id and u.urutan > 1
          and lower(btrim(u.satuan)) = lower(btrim(v_unit.value->>'satuan'))
          and not (u.id = any(v_kept_ids))
        limit 1;
      end if;
    end if;
    if v_match_id is not null then
      v_kept_ids := array_append(v_kept_ids, v_match_id);
    end if;
    v_satuan_map := v_satuan_map || jsonb_build_array(jsonb_build_object(
      'id', v_match_id,
      'urutan', v_unit.ordinality,
      'satuan', btrim(v_unit.value->>'satuan'),
      'konversi_ke_dasar', (v_unit.value->>'konversi_ke_dasar')::numeric,
      'sku', nullif(btrim(coalesce(v_unit.value->>'sku', '')), ''),
      'harga_beli', nullif(btrim(coalesce(v_unit.value->>'harga_beli', '')), '')::numeric,
      'status', case when coalesce(v_unit.value->>'status', 'aktif') = 'nonaktif' then 'nonaktif' else 'aktif' end
    ));
  end loop;

  -- Tolak hapus satuan yang masih dipakai resep Produk.
  for v_satuan_resep in
    select u.id, u.satuan
    from outlet.bahan_satuan u
    where u.bahan_id = v_id and not (u.id = any(v_kept_ids))
  loop
    v_pakai_resep := outlet.bahan_dipakai_resep(v_id, null, v_satuan_resep.id);
    if v_pakai_resep is not null then
      raise exception 'Satuan % masih dipakai di resep: %.', v_satuan_resep.satuan, v_pakai_resep;
    end if;
    if exists (select 1 from outlet.resep_baris rb where rb.bahan_satuan_id = v_satuan_resep.id) then
      raise exception 'Satuan % masih tercatat pada riwayat resep sehingga tidak bisa dihapus.', v_satuan_resep.satuan;
    end if;
  end loop;

  delete from outlet.bahan_satuan
  where bahan_id = v_id and not (id = any(v_kept_ids));

  -- Hindari bentrok nama unik sementara saat satuan 2 dan 3 bertukar nama.
  if cardinality(v_kept_ids) > 1 then
    update outlet.bahan_satuan
    set satuan = '__tmp_' || id::text
    where bahan_id = v_id and urutan > 1 and id = any(v_kept_ids);
  end if;

  for v_unit_row in select value from jsonb_array_elements(v_satuan_map) loop
    v_match_id := nullif(v_unit_row.value->>'id', '')::uuid;
    if v_match_id is not null then
      update outlet.bahan_satuan
      set urutan = (v_unit_row.value->>'urutan')::smallint,
          satuan = v_unit_row.value->>'satuan',
          konversi_ke_dasar = (v_unit_row.value->>'konversi_ke_dasar')::numeric,
          sku = nullif(v_unit_row.value->>'sku', ''),
          harga_beli = nullif(v_unit_row.value->>'harga_beli', '')::numeric,
          status = v_unit_row.value->>'status'
      where id = v_match_id and bahan_id = v_id;
    else
      insert into outlet.bahan_satuan (bahan_id, urutan, satuan, konversi_ke_dasar, sku, harga_beli, status)
      values (
        v_id,
        (v_unit_row.value->>'urutan')::smallint,
        v_unit_row.value->>'satuan',
        (v_unit_row.value->>'konversi_ke_dasar')::numeric,
        nullif(v_unit_row.value->>'sku', ''),
        nullif(v_unit_row.value->>'harga_beli', '')::numeric,
        v_unit_row.value->>'status'
      );
    end if;
  end loop;

  -- Validasi & simpan pengaturan berlaku, minimum, dan harga modal awal per outlet.
  if data ? 'outlet' then
    if jsonb_typeof(data->'outlet') is distinct from 'array' then
      raise exception 'Data pengaturan outlet tidak valid.';
    end if;

    for v_outlet_item in select value from jsonb_array_elements(data->'outlet') loop
      v_outlet_id := btrim(coalesce(v_outlet_item.value->>'outlet_id', ''));
      if v_outlet_id = '' or v_outlet_id in ('00', 'HO') then
        raise exception 'Outlet % tidak bisa dipakai untuk bahan outlet.', coalesce(nullif(v_outlet_id, ''), '(kosong)');
      end if;
      if not exists (select 1 from hrd.outlet where id = v_outlet_id) then
        raise exception 'Outlet % tidak ditemukan.', v_outlet_id;
      end if;

      v_berlaku := coalesce((v_outlet_item.value->>'berlaku')::boolean, false);
      select coalesce(s.saldo, 0) into v_saldo
      from outlet.stok_saldo s
      where s.outlet_id = v_outlet_id and s.bahan_id = v_id;
      v_saldo := coalesce(v_saldo, 0);

      if not v_berlaku and v_saldo <> 0 then
        raise exception 'Outlet % hanya bisa dilepas saat stoknya 0 (stok sekarang %).', v_outlet_id, v_saldo;
      end if;

      if not v_berlaku then
        v_pakai_resep := outlet.bahan_dipakai_resep(v_id, v_outlet_id);
        if v_pakai_resep is not null then
          raise exception 'Outlet % masih dipakai resep: %. Bereskan dulu di menu Produk.', v_outlet_id, v_pakai_resep;
        end if;
      end if;

      -- Pertahankan min_stok per outlet lama saat Monitor dimatikan.
      if not v_monitor and v_berlaku then
        select bo.min_stok into v_min_outlet
        from outlet.bahan_outlet bo
        where bo.bahan_id = v_id and bo.outlet_id = v_outlet_id;
      elsif not v_berlaku then
        v_min_outlet := null;
      else
        v_min_outlet := nullif(btrim(coalesce(v_outlet_item.value->>'min_stok', '')), '')::numeric;
        if v_min_outlet is not null and (v_min_outlet < 0 or v_min_outlet <> round(v_min_outlet, 3)) then
          raise exception 'Stok minimum outlet % tidak valid.', v_outlet_id;
        end if;
      end if;

      v_punya_kartu := exists (
        select 1 from outlet.kartu_stok k
        where k.outlet_id = v_outlet_id and k.bahan_id = v_id
      );
      if not v_berlaku then
        v_modal_awal := null;
      elsif v_punya_kartu then
        select bo.harga_modal_awal into v_modal_awal
        from outlet.bahan_outlet bo
        where bo.bahan_id = v_id and bo.outlet_id = v_outlet_id;
      else
        v_modal_awal := nullif(btrim(coalesce(v_outlet_item.value->>'harga_modal_awal', '')), '')::numeric;
        if v_modal_awal is not null and (v_modal_awal < 0 or v_modal_awal = 'Infinity') then
          raise exception 'Harga modal awal outlet % tidak valid.', v_outlet_id;
        end if;
      end if;

      insert into outlet.bahan_outlet (bahan_id, outlet_id, berlaku, min_stok, harga_modal_awal)
      values (v_id, v_outlet_id, v_berlaku, v_min_outlet, v_modal_awal)
      on conflict (bahan_id, outlet_id) do update
        set berlaku = excluded.berlaku,
            min_stok = excluded.min_stok,
            harga_modal_awal = excluded.harga_modal_awal;

      if v_berlaku then
        insert into outlet.stok_saldo (outlet_id, bahan_id, saldo, harga_modal, status_stok)
        values (
          v_outlet_id, v_id, 0, v_modal_awal,
          outlet.hitung_status_stok(0, v_monitor, coalesce(v_min_outlet, v_min))
        )
        on conflict (outlet_id, bahan_id) do update
          set harga_modal = case when v_punya_kartu then outlet.stok_saldo.harga_modal else excluded.harga_modal end;
      end if;
    end loop;
  end if;

  perform outlet.sinkron_status_saldo(v_id);

  return (
    select item
    from jsonb_array_elements(public.outlet_daftar_bahan()) item
    where item->>'id' = v_id::text
    limit 1
  );
end $$;

create or replace function public.outlet_hapus_bahan(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_daftar jsonb;
  v_daftar_resep jsonb;
  v_dasar text;
  v_pakai_resep text;
begin
  perform outlet.periksa_tulis_bahan(true);
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  perform pg_advisory_xact_lock(hashtext('outlet.bahan_simpan'));

  if v_id is null then
    raise exception 'TIDAK_DITEMUKAN';
  end if;
  perform 1 from outlet.bahan where id = v_id and dihapus_pada is null for update;
  if not found then
    raise exception 'TIDAK_DITEMUKAN';
  end if;

  select u.satuan into v_dasar
  from outlet.bahan_satuan u
  where u.bahan_id = v_id and u.urutan = 1;

  select jsonb_agg(jsonb_build_object(
    'jenis', 'Saldo',
    'id', s.outlet_id,
    'nomor', s.saldo::text,
    'label', s.outlet_id || ' ' || o.nama,
    'satuan', coalesce(v_dasar, '')
  ) order by s.outlet_id)
  into v_daftar
  from outlet.stok_saldo s
  join hrd.outlet o on o.id = s.outlet_id
  where s.bahan_id = v_id and s.saldo <> 0;

  v_pakai_resep := outlet.bahan_dipakai_resep(v_id);
  if v_pakai_resep is not null then
    v_daftar_resep := jsonb_build_array(jsonb_build_object(
      'jenis', 'Resep',
      'id', v_id::text,
      'nomor', '',
      'label', v_pakai_resep
    ));
    v_daftar := coalesce(v_daftar, '[]'::jsonb) || v_daftar_resep;
  end if;

  if v_daftar is not null then
    raise exception using message = 'MASIH_DIPAKAI', detail = v_daftar::text;
  end if;

  update outlet.bahan
  set dihapus_pada = now(),
      tautan_ck_jenis = null,
      tautan_ck_item_id = null,
      diubah_oleh = auth.uid(),
      diubah_pada = now()
  where id = v_id;
end $$;

-- ============================================================
-- 7. Cabut hak eksekusi publik pada helper privat baru
-- ============================================================
revoke all on function
  outlet.bahan_dipakai_resep(uuid, text, uuid),
  outlet.validasi_bahan_outlet_resep(text, uuid, boolean, text[]),
  outlet.validasi_us9_master_versi(uuid, uuid)
from public, anon, authenticated;

