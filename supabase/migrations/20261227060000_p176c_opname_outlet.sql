-- P176-C: harga modal awal boleh dilengkapi sampai penerimaan pertama menetapkan nilai.
create table outlet.penerimaan_modal_pertama (
  bahan_id uuid not null,
  outlet_id text not null,
  jenis_dokumen text not null check (jenis_dokumen in ('Faktur', 'Terima Mutasi')),
  dokumen_id uuid not null,
  ditetapkan_pada timestamptz not null default clock_timestamp(),
  primary key (bahan_id, outlet_id),
  foreign key (bahan_id, outlet_id)
    references outlet.bahan_outlet(bahan_id, outlet_id) on update cascade on delete restrict
);

create table outlet.riwayat_modal_awal (
  id bigint generated always as identity primary key,
  bahan_id uuid not null,
  outlet_id text not null,
  sebelum numeric,
  sesudah numeric,
  pelaku uuid references auth.users(id) on delete set null,
  waktu timestamptz not null default clock_timestamp()
);

alter table outlet.penerimaan_modal_pertama enable row level security;
alter table outlet.riwayat_modal_awal enable row level security;
revoke all on outlet.penerimaan_modal_pertama, outlet.riwayat_modal_awal from public, anon, authenticated;

-- Dipanggil oleh transaksi Faktur/Terima Mutasi hanya saat nilai modal benar-benar ditetapkan.
create function outlet.tandai_penerimaan_modal(p_bahan uuid, p_outlet text, p_jenis text, p_dokumen uuid)
returns void language plpgsql set search_path = '' as $$
begin
  perform from outlet.bahan where id = p_bahan for share;
  perform from outlet.stok_saldo where outlet_id = p_outlet and bahan_id = p_bahan for update;
  if not found then raise exception 'Pasangan bahan dan outlet tidak ditemukan.'; end if;

  insert into outlet.penerimaan_modal_pertama(bahan_id, outlet_id, jenis_dokumen, dokumen_id)
  values (p_bahan, p_outlet, p_jenis, p_dokumen)
  on conflict (bahan_id, outlet_id) do nothing;
end $$;

create function outlet.validasi_jadwal_opname(p_jadwal jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare tanggal_mulai date;
begin
  if p_jadwal = 'null'::jsonb then p_jadwal := null; end if;
  if p_jadwal is not null then
    if jsonb_typeof(p_jadwal) is distinct from 'object'
      or jsonb_typeof(p_jadwal->'setiap') is distinct from 'number'
      or jsonb_typeof(p_jadwal->'tanggal') is distinct from 'number'
      or jsonb_typeof(p_jadwal->'hari') is distinct from 'array'
      or not coalesce(p_jadwal->>'periode' in ('hari','minggu','bulan'),false)
      or not coalesce(p_jadwal->>'bulanan' in ('hari','tanggal'),false)
      or not coalesce(p_jadwal->>'urutan' in ('pertama','kedua','ketiga','keempat','kelima','terakhir'),false)
    then raise exception 'JADWAL_OPNAME_TIDAK_SAH' using errcode='22023'; end if;

    if (p_jadwal->>'setiap')::numeric not between 1 and 9007199254740991
      or mod((p_jadwal->>'setiap')::numeric,1) <> 0
      or (p_jadwal->>'tanggal')::numeric not between 1 and 31
      or mod((p_jadwal->>'tanggal')::numeric,1) <> 0
      or exists(select from jsonb_array_elements_text(p_jadwal->'hari') h
        where h is null or h not in ('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'))
      or (jsonb_array_length(p_jadwal->'hari')=0 and
        (p_jadwal->>'periode'='minggu' or (p_jadwal->>'periode'='bulan' and p_jadwal->>'bulanan'='hari')))
    then raise exception 'JADWAL_OPNAME_TIDAK_SAH' using errcode='22023'; end if;

    if p_jadwal ? 'mulai' then
      begin
        if not coalesce(p_jadwal->>'mulai' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$',false) then
          raise exception 'JADWAL_OPNAME_TIDAK_SAH' using errcode='22023';
        end if;
        tanggal_mulai := (p_jadwal->>'mulai')::date;
      exception when invalid_datetime_format or datetime_field_overflow then
        raise exception 'JADWAL_OPNAME_TIDAK_SAH' using errcode='22023';
      end;
    end if;
  end if;
end $$;

revoke all on function outlet.tandai_penerimaan_modal(uuid,text,text,uuid),
  outlet.validasi_jadwal_opname(jsonb) from public, anon, authenticated;

create or replace function public.outlet_daftar_bahan() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform outlet.periksa_baca_bahan();
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', b.id,
        'sku', b.sku,
        'nama', b.nama,
        'status', b.status,
        'monitor', b.monitor,
        'min_stok', b.min_stok,
        'frekuensi_opname', b.frekuensi_opname,
        'sumber', case when b.tautan_ck_item_id is not null then 'CK' else 'Supplier luar' end,
        'tautan_ck_jenis', b.tautan_ck_jenis,
        'tautan_ck_item_id', b.tautan_ck_item_id,
        'tautan_ck', case when b.tautan_ck_item_id is not null then jsonb_build_object(
          'jenis_item', b.tautan_ck_jenis,
          'item_id', b.tautan_ck_item_id,
          'sku', ck.sku,
          'nama', ck.nama,
          'nama_varian', ck.nama_varian,
          'satuan', ck.satuan,
          'harga_jual', ck.harga_jual
        ) else null end,
        'satuan', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', u.id,
            'urutan', u.urutan,
            'satuan', u.satuan,
            'konversi_ke_dasar', u.konversi_ke_dasar,
            'sku', u.sku,
            'harga_beli', u.harga_beli,
            'status', u.status
          ) order by u.urutan)
          from outlet.bahan_satuan u
          where u.bahan_id = b.id
        ), '[]'::jsonb),
        'outlet', coalesce((
          select jsonb_agg(jsonb_build_object(
            'outlet_id', o.id,
            'outlet_nama', o.nama,
            'berlaku', coalesce(bo.berlaku, false),
            'min_stok', bo.min_stok,
            'harga_modal_awal', bo.harga_modal_awal,
            'saldo', coalesce(s.saldo, 0),
            'harga_modal', s.harga_modal,
            'modal_awal_terkunci', exists(
              select 1 from outlet.penerimaan_modal_pertama k
              where k.outlet_id = o.id and k.bahan_id = b.id
            )
          ) order by o.id)
          from hrd.outlet o
          left join outlet.bahan_outlet bo on bo.bahan_id = b.id and bo.outlet_id = o.id
          left join outlet.stok_saldo s on s.bahan_id = b.id and s.outlet_id = o.id
          where o.id not in ('00', 'HO')
        ), '[]'::jsonb)
      )
      order by lower(b.nama), b.id
    )
    from outlet.bahan b
    left join public.ck_harga_produk ck
      on ck.jenis_item = b.tautan_ck_jenis and ck.item_id = b.tautan_ck_item_id
    where b.dihapus_pada is null
  ), '[]'::jsonb);
end $$;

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
  v_modal_terkunci boolean;
  v_modal_lama numeric;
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

  if v_frekuensi is distinct from v_lama.frekuensi_opname then
    perform outlet.validasi_jadwal_opname(v_frekuensi);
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

      select bo.harga_modal_awal into v_modal_lama
      from outlet.bahan_outlet bo
      where bo.bahan_id = v_id and bo.outlet_id = v_outlet_id;
      v_modal_terkunci := exists (
        select 1 from outlet.penerimaan_modal_pertama k
        where k.outlet_id = v_outlet_id and k.bahan_id = v_id
      );
      if v_outlet_item.value ? 'harga_modal_awal' then
        v_modal_awal := nullif(btrim(coalesce(v_outlet_item.value->>'harga_modal_awal', '')), '')::numeric;
        if v_modal_terkunci and v_modal_awal is distinct from v_modal_lama then
          raise exception 'Harga modal awal outlet % sudah terkunci oleh penerimaan.', v_outlet_id;
        end if;
        if v_modal_awal is not null and (v_modal_awal < 0 or v_modal_awal >= 'Infinity'::numeric) then
          raise exception 'Harga modal awal outlet % tidak valid.', v_outlet_id;
        end if;
      else
        v_modal_awal := v_modal_lama;
      end if;
      if not v_berlaku and not v_modal_terkunci then
        v_modal_awal := null;
      end if;

      insert into outlet.bahan_outlet (bahan_id, outlet_id, berlaku, min_stok, harga_modal_awal)
      values (v_id, v_outlet_id, v_berlaku, v_min_outlet, v_modal_awal)
      on conflict (bahan_id, outlet_id) do update
        set berlaku = excluded.berlaku,
            min_stok = excluded.min_stok,
            harga_modal_awal = excluded.harga_modal_awal;

      if v_modal_awal is distinct from v_modal_lama then
        insert into outlet.riwayat_modal_awal(bahan_id, outlet_id, sebelum, sesudah, pelaku)
        values (v_id, v_outlet_id, v_modal_lama, v_modal_awal, auth.uid());
        if not v_berlaku then
          update outlet.stok_saldo set harga_modal = v_modal_awal
          where outlet_id = v_outlet_id and bahan_id = v_id;
        end if;
      end if;

      if v_berlaku then
        insert into outlet.stok_saldo (outlet_id, bahan_id, saldo, harga_modal, status_stok)
        values (
          v_outlet_id, v_id, 0, v_modal_awal,
          outlet.hitung_status_stok(0, v_monitor, coalesce(v_min_outlet, v_min))
        )
        on conflict (outlet_id, bahan_id) do update
          set harga_modal = case when v_modal_terkunci then outlet.stok_saldo.harga_modal else excluded.harga_modal end;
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

create table outlet.stok_opname (
  id uuid primary key default gen_random_uuid(),
  outlet_id text not null references hrd.outlet(id) on update cascade on delete restrict
    check (outlet_id not in ('00', 'HO')),
  nomor text not null unique,
  tanggal date not null check (isfinite(tanggal)),
  status text not null check (status in ('Draf', 'Tersimpan', 'Void')),
  catatan text,
  revisi integer not null default 1,
  dibuat_oleh uuid references auth.users(id) on delete set null default auth.uid(),
  dibuat_pada timestamptz not null default clock_timestamp(),
  diubah_oleh uuid references auth.users(id) on delete set null,
  diubah_pada timestamptz,
  final_oleh uuid references auth.users(id) on delete set null,
  final_pada timestamptz,
  void_oleh uuid references auth.users(id) on delete set null,
  void_pada timestamptz
);

create index stok_opname_outlet_tanggal on outlet.stok_opname(outlet_id, tanggal desc, nomor desc);

create table outlet.stok_opname_baris (
  id uuid primary key default gen_random_uuid(),
  opname_id uuid not null references outlet.stok_opname(id) on delete cascade,
  bahan_id uuid not null references outlet.bahan(id) on delete restrict,
  urutan integer not null,
  nama text not null,
  satuan_dasar text not null,
  satuan jsonb not null,
  fisik numeric,
  stok_sistem numeric,
  selisih_hitung numeric,
  catatan text,
  unique (opname_id, bahan_id)
);

create index stok_opname_baris_bahan on outlet.stok_opname_baris(bahan_id, opname_id);

create table outlet.stok_opname_riwayat (
  id bigint generated always as identity primary key,
  opname_id uuid not null references outlet.stok_opname(id) on delete cascade,
  status text not null check (status in ('Draf', 'Tersimpan', 'Void')),
  pelaku uuid references auth.users(id) on delete set null default auth.uid(),
  peran public.peran not null default public.peran_saya(),
  waktu timestamptz not null default clock_timestamp(),
  alasan text
);
create index stok_opname_riwayat_doc on outlet.stok_opname_riwayat(opname_id,id);

create table outlet.nomor_stok_opname (
  outlet_id text not null,
  bulan text not null,
  akhir bigint not null,
  primary key(outlet_id, bulan)
);

create table outlet.aksi_stok_opname (
  pelaku uuid not null references auth.users(id) on delete cascade,
  permintaan uuid not null,
  opname_id uuid not null,
  outlet_id text not null,
  revisi integer not null,
  aksi text not null check (aksi in ('simpan', 'hapus', 'void')),
  primary key(pelaku, permintaan)
);

alter table outlet.stok_opname enable row level security;
alter table outlet.stok_opname_baris enable row level security;
alter table outlet.stok_opname_riwayat enable row level security;
alter table outlet.nomor_stok_opname enable row level security;
alter table outlet.aksi_stok_opname enable row level security;

revoke all on outlet.stok_opname, outlet.stok_opname_baris, outlet.stok_opname_riwayat,
  outlet.nomor_stok_opname, outlet.aksi_stok_opname from public, anon, authenticated;

create function outlet.nomor_opname(p_outlet text, p_tanggal date) returns text
language sql set search_path = '' as $$
  insert into outlet.nomor_stok_opname as n(outlet_id, bulan, akhir)
  values (p_outlet, to_char(p_tanggal,'YYMM'), 1)
  on conflict (outlet_id, bulan) do update set akhir = n.akhir + 1
  returning 'SO-' || p_outlet || '-' || bulan || '-' || lpad(akhir::text, greatest(4, length(akhir::text)), '0')
$$;

alter table outlet.kartu_stok
  add column posisi_id uuid,
  add column posisi_kolom text check (posisi_kolom in ('Awal','Selisih Hitung','Faktur','Terima Mutasi','Terbuang','Kirim Mutasi')),
  add column posisi_nomor text,
  add constraint kartu_stok_posisi_lengkap check (
    num_nonnulls(posisi_id, posisi_kolom, posisi_nomor) in (0, 3)
  );

create function outlet.urutan_posisi_stok(p_kolom text) returns integer
language sql immutable set search_path = '' as $$
  select case p_kolom when 'Awal' then -1 when 'Selisih Hitung' then 1 else 0 end
$$;

create view outlet.posisi_stok as
select outlet_id, bahan_id, coalesce(posisi_id, dokumen_id) as id,
  min(tanggal) as tanggal,
  (array_agg(coalesce(posisi_nomor, dokumen_id::text) order by urutan_simpan))[1] as nomor,
  (array_agg(coalesce(posisi_kolom, kolom_daftar) order by urutan_simpan))[1] as kolom,
  sum(perubahan) as perubahan
from outlet.kartu_stok
group by outlet_id, bahan_id, coalesce(posisi_id, dokumen_id);
revoke all on outlet.posisi_stok from public, anon, authenticated;

create function outlet.saldo_sebelum_posisi(p_outlet text, p_bahan uuid, p_tanggal date, p_kolom text, p_nomor text, p_id uuid)
returns numeric language sql stable set search_path = '' as $$
  select coalesce(sum(s.perubahan),0) from outlet.posisi_stok s
  where s.outlet_id = p_outlet and s.bahan_id = p_bahan
    and (s.tanggal, outlet.urutan_posisi_stok(s.kolom), s.nomor collate "C", s.id)
      < (p_tanggal, outlet.urutan_posisi_stok(p_kolom), p_nomor collate "C", p_id)
$$;

create function outlet.tambah_kartu_outlet(
  p_outlet text, p_bahan uuid, p_tanggal date, p_jenis text, p_kolom text, p_perubahan numeric,
  p_jenis_dokumen text, p_dokumen uuid, p_posisi uuid, p_posisi_kolom text, p_nomor text, p_catatan text
) returns void language sql set search_path = '' as $$
  insert into outlet.kartu_stok (
    outlet_id, bahan_id, tanggal, jenis_mutasi, kolom_daftar, perubahan, stok_setelah,
    jenis_dokumen, dokumen_id, posisi_id, posisi_kolom, posisi_nomor, catatan, dibuat_oleh
  )
  select p_outlet, p_bahan, p_tanggal, p_jenis, p_kolom, p_perubahan,
    outlet.saldo_sebelum_posisi(p_outlet, p_bahan, p_tanggal, p_posisi_kolom, p_nomor, p_posisi)
      + coalesce((select s.perubahan from outlet.posisi_stok s
        where s.outlet_id = p_outlet and s.bahan_id = p_bahan and s.id = p_posisi), 0) + p_perubahan,
    p_jenis_dokumen, p_dokumen, p_posisi, p_posisi_kolom, p_nomor, p_catatan, auth.uid()
$$;

-- Penulis D/E/F/G mengunci outlet dan semua bahan berurutan sebelum memanggil fungsi ini.
-- Saat Void, kirim posisi dokumen asal dan negasi gerakan utamanya.
create function outlet.terapkan_gerakan_stok(
  p_outlet text, p_bahan uuid, p_tanggal date, p_kolom text, p_nomor text, p_posisi uuid,
  p_perubahan numeric, p_jenis_dokumen text, p_dokumen uuid, p_void boolean, p_catatan text
) returns void language plpgsql set search_path = '' as $$
declare
  tuju record;
  telat record;
  saldo_akhir numeric;
  nama_bahan text;
  nama_outlet text;
begin
  perform from outlet.bahan where id = p_bahan for share;
  perform from outlet.stok_saldo where outlet_id = p_outlet and bahan_id = p_bahan for update;
  if not found then raise exception 'Pasangan bahan dan outlet tidak ditemukan.'; end if;

  perform outlet.tambah_kartu_outlet(p_outlet,p_bahan,p_tanggal,
    case when p_void then 'Void ' || p_jenis_dokumen else p_jenis_dokumen end,
    p_kolom,p_perubahan,p_jenis_dokumen,p_dokumen,p_posisi,p_kolom,p_nomor,p_catatan);

  select s.* into tuju from outlet.posisi_stok s
  join outlet.stok_opname o on o.id = s.id and o.status = 'Tersimpan'
  where s.outlet_id = p_outlet and s.bahan_id = p_bahan and s.id <> p_posisi
    and s.kolom = 'Selisih Hitung'
    and (s.tanggal, outlet.urutan_posisi_stok(s.kolom), s.nomor collate "C", s.id)
      > (p_tanggal, outlet.urutan_posisi_stok(p_kolom), p_nomor collate "C", p_posisi)
  order by s.tanggal, outlet.urutan_posisi_stok(s.kolom), s.nomor collate "C", s.id limit 1;

  if tuju.id is not null and p_perubahan <> 0 then
    perform outlet.tambah_kartu_outlet(p_outlet,p_bahan,tuju.tanggal,'Telat Input','Telat Input',
      -p_perubahan,p_jenis_dokumen,p_dokumen,tuju.id,tuju.kolom,tuju.nomor,p_catatan);
  end if;

  if p_void and p_kolom = 'Selisih Hitung' then
    for telat in
      select k.jenis_dokumen, k.dokumen_id, sum(k.perubahan) as perubahan
      from outlet.kartu_stok k
      where k.outlet_id = p_outlet and k.bahan_id = p_bahan
        and k.posisi_id = p_posisi and k.kolom_daftar = 'Telat Input'
      group by k.jenis_dokumen, k.dokumen_id
      having sum(k.perubahan) <> 0
      order by k.jenis_dokumen,k.dokumen_id
    loop
      perform outlet.tambah_kartu_outlet(p_outlet,p_bahan,p_tanggal,'Telat Input','Telat Input',
        -telat.perubahan,telat.jenis_dokumen,telat.dokumen_id,p_posisi,p_kolom,p_nomor,p_catatan);
      if tuju.id is not null then
        perform outlet.tambah_kartu_outlet(p_outlet,p_bahan,tuju.tanggal,'Telat Input','Telat Input',
          telat.perubahan,telat.jenis_dokumen,telat.dokumen_id,tuju.id,tuju.kolom,tuju.nomor,p_catatan);
      end if;
    end loop;
  end if;

  select sum(s.perubahan) into saldo_akhir from outlet.posisi_stok s
  where s.outlet_id = p_outlet and s.bahan_id = p_bahan;

  -- Uji setiap posisi setelah sumber, sebelum ataupun sesudah patokan Telat Input.
  if p_void or p_kolom in ('Kirim Mutasi','Terbuang') then
    if exists (
      select from (
        select s.id, s.tanggal, s.nomor, outlet.urutan_posisi_stok(s.kolom) as urutan,
          sum(s.perubahan) over (
            order by s.tanggal, outlet.urutan_posisi_stok(s.kolom), s.nomor collate "C", s.id
          ) as saldo
        from outlet.posisi_stok s where s.outlet_id = p_outlet and s.bahan_id = p_bahan
      ) s
      where s.saldo < 0 and (s.tanggal, s.urutan, s.nomor collate "C", s.id)
        >= (p_tanggal, outlet.urutan_posisi_stok(p_kolom), p_nomor collate "C", p_posisi)
    ) then
      select nama into nama_bahan from outlet.bahan where id = p_bahan;
      raise exception 'Stok % tidak cukup pada tanggal dokumen atau sesudahnya.', nama_bahan;
    end if;
  end if;

  if saldo_akhir <> 0 and p_void then
    select m.nama,o.nama into nama_bahan,nama_outlet
    from outlet.bahan m cross join hrd.outlet o
    where m.id = p_bahan and o.id = p_outlet and (m.dihapus_pada is not null or not exists (
      select from outlet.bahan_outlet bo where bo.bahan_id = p_bahan and bo.outlet_id = p_outlet and bo.berlaku
    ));
    if found then
      raise exception 'Void akan memunculkan stok % di %. Aktifkan kembali bahan untuk outlet tersebut.', nama_bahan,nama_outlet;
    end if;
  end if;

  update outlet.stok_saldo s set saldo = saldo_akhir, diperbarui_pada = clock_timestamp(),
    status_stok = outlet.hitung_status_stok(saldo_akhir,m.monitor,coalesce(bo.min_stok,m.min_stok)),
    terakhir_opname = (
      select max(o.tanggal) from outlet.stok_opname o join outlet.stok_opname_baris l on l.opname_id = o.id
      where o.outlet_id = p_outlet and o.status = 'Tersimpan' and l.bahan_id = p_bahan and l.fisik is not null
    )
  from outlet.bahan m
  left join outlet.bahan_outlet bo on bo.bahan_id = m.id and bo.outlet_id = p_outlet
  where s.outlet_id = p_outlet and s.bahan_id = p_bahan and m.id = p_bahan;
end $$;

revoke all on function outlet.nomor_opname(text,date), outlet.urutan_posisi_stok(text),
  outlet.saldo_sebelum_posisi(text,uuid,date,text,text,uuid),
  outlet.tambah_kartu_outlet(text,uuid,date,text,text,numeric,text,uuid,uuid,text,text,text),
  outlet.terapkan_gerakan_stok(text,uuid,date,text,text,uuid,numeric,text,uuid,boolean,text)
  from public, anon, authenticated;

create function outlet.periksa_opname(p_outlet text, p_tulis boolean, p_wajib boolean)
returns text language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null or (p_tulis and public.peran_saya() = 'finance') then
    raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
  end if;
  return outlet.periksa_outlet_stok(p_outlet,p_wajib);
end $$;

create function outlet.ulangi_aksi_opname(p_permintaan uuid, p_aksi text, p_id uuid)
returns outlet.aksi_stok_opname language plpgsql set search_path = '' as $$
declare hasil outlet.aksi_stok_opname;
begin
  if p_permintaan is null then raise exception 'Permintaan tidak valid.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':stok-opname:' || p_permintaan::text,176));
  select * into hasil from outlet.aksi_stok_opname a
    where a.pelaku = auth.uid() and a.permintaan = p_permintaan;
  if found then
    perform outlet.periksa_opname(hasil.outlet_id,true,true);
    if hasil.aksi <> p_aksi or (p_id is not null and hasil.opname_id <> p_id) then
      raise exception 'Permintaan sudah dipakai untuk aksi lain.';
    end if;
  end if;
  return hasil;
end $$;

create function public.outlet_daftar_opname(data jsonb default '{}')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_outlet text := outlet.periksa_opname(data->>'outlet_id',false,false);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',o.id,'nomor',o.nomor,'tanggal',o.tanggal,'status',o.status,'outlet_id',o.outlet_id,
      'outlet_nama',h.nama,'revisi',o.revisi,'barang',l.barang,'total_barang',l.jumlah
    ) order by o.tanggal desc,o.nomor desc)
    from outlet.stok_opname o join hrd.outlet h on h.id = o.outlet_id
    cross join lateral (
      select coalesce(jsonb_agg(b.nama order by b.urutan),'[]') as barang,count(*) as jumlah
      from outlet.stok_opname_baris b where b.opname_id = o.id
    ) l
    where (v_outlet is null or o.outlet_id = v_outlet)
      and ((data->>'mulai') is null or o.tanggal >= (data->>'mulai')::date)
      and ((data->>'akhir') is null or o.tanggal <= (data->>'akhir')::date)
      and ((data->>'status') is null or o.status = data->>'status')
  ), '[]');
end $$;

create function outlet.opname_awal(p_outlet text,p_bahan uuid) returns boolean
language sql stable set search_path = '' as $$
  select not exists (
    select from outlet.kartu_stok k where k.outlet_id = p_outlet and k.bahan_id = p_bahan
  )
$$;

create function public.outlet_detail_opname(data jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_outlet text := outlet.periksa_opname(null,false,false);
  o outlet.stok_opname;
  v_nama text;
  angka_terbuka boolean;
begin
  select * into o from outlet.stok_opname d
    where d.id = (data->>'id')::uuid and (v_outlet is null or d.outlet_id = v_outlet);
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if coalesce((data->>'cetak')::boolean,false) and o.status <> 'Tersimpan' then
    raise exception using errcode = '42501', message = 'CETAK_TIDAK_TERSEDIA';
  end if;
  select h.nama into v_nama from hrd.outlet h where h.id = o.outlet_id;
  angka_terbuka := o.status <> 'Draf' or public.peran_saya() <> 'crew';

  return jsonb_build_object(
    'id',o.id,'nomor',o.nomor,'tanggal',o.tanggal,'status',o.status,'outlet_id',o.outlet_id,
    'outlet_nama',v_nama,'revisi',o.revisi,'catatan',o.catatan,
    'baris',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',b.id,'bahan_id',b.bahan_id,'nama',b.nama,'satuan_dasar',b.satuan_dasar,
        'satuan',b.satuan,'fisik',b.fisik,'catatan',b.catatan
      ) || case when angka_terbuka then (
        select jsonb_build_object('stok_sistem',nilai.stok,'selisih_hitung',nilai.selisih,
          'telat_input',v.telat,'total',nilai.selisih+v.telat,'rujukan_telat',v.rujukan,
          'awal',posisi.awal)
        from lateral (
          select case when o.status = 'Draf' then outlet.opname_awal(o.outlet_id,b.bahan_id)
          else exists(select from outlet.kartu_stok k where k.outlet_id = o.outlet_id and k.bahan_id = b.bahan_id
            and k.posisi_id = o.id and k.dokumen_id = o.id and k.kolom_daftar = 'Awal') end as awal
        ) posisi
        cross join lateral (
          select case when o.status <> 'Draf' then b.stok_sistem
          when not posisi.awal then outlet.saldo_sebelum_posisi(o.outlet_id,b.bahan_id,o.tanggal,'Selisih Hitung',o.nomor,o.id)
          end as stok
        ) stok
        cross join lateral (
          select stok.stok,case when o.status = 'Draf' then b.fisik-stok.stok else b.selisih_hitung end as selisih
        ) nilai
        cross join lateral (
          select case when o.status <> 'Draf' then coalesce(sum(t.jumlah),0) end as telat,
            coalesce(jsonb_agg(jsonb_build_object('dokumen_id',t.dokumen_id,'jenis',t.jenis_dokumen,
              'nomor',coalesce(d.nomor,t.nomor,t.dokumen_id::text),'perubahan',t.jumlah)
              order by t.jenis_dokumen,t.dokumen_id),'[]') as rujukan
          from (
            select k.dokumen_id,k.jenis_dokumen,sum(k.perubahan) as jumlah,min(s.posisi_nomor) as nomor
            from outlet.kartu_stok k
            left join lateral (
              select p.posisi_nomor from outlet.kartu_stok p
              where p.outlet_id = k.outlet_id and p.bahan_id = k.bahan_id and p.posisi_id = k.dokumen_id
                and p.kolom_daftar <> 'Telat Input'
              order by p.urutan_simpan limit 1
            ) s on true
            where o.status <> 'Draf' and k.posisi_id = o.id and k.outlet_id = o.outlet_id
              and k.bahan_id = b.bahan_id and k.kolom_daftar = 'Telat Input'
            group by k.dokumen_id,k.jenis_dokumen having sum(k.perubahan) <> 0
          ) t left join outlet.stok_opname d on d.id = t.dokumen_id and t.jenis_dokumen = 'Opname'
        ) v
      ) else '{}'::jsonb end order by b.urutan)
      from outlet.stok_opname_baris b where b.opname_id = o.id
    ),'[]'),
    'riwayat',coalesce((
      select jsonb_agg(jsonb_build_object('status',r.status,'peran',r.peran,'waktu',r.waktu,'alasan',r.alasan)
        order by r.id)
      from outlet.stok_opname_riwayat r where r.opname_id = o.id
    ),'[]')
  );
end $$;

create function public.outlet_opsi_opname(data jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_outlet text := outlet.periksa_opname(data->>'outlet_id',false,true);
  tanggal date := (data->>'tanggal')::date;
  dok outlet.stok_opname;
begin
  if data->>'id' is not null then
    select * into dok from outlet.stok_opname o
      where o.id = (data->>'id')::uuid and o.outlet_id = v_outlet and o.status = 'Draf';
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',m.id,'nama',m.nama,'sku',m.sku,'satuan_dasar',u.dasar,'satuan',u.daftar
    ) || case when public.peran_saya() <> 'crew' and tanggal is not null then
      case when outlet.opname_awal(v_outlet,m.id) then jsonb_build_object('awal',true)
      else jsonb_build_object('awal',false,
        'stok_sistem',outlet.saldo_sebelum_posisi(v_outlet,m.id,tanggal,'Selisih Hitung',
          coalesce(dok.nomor,'~'),coalesce(dok.id,'ffffffff-ffff-ffff-ffff-ffffffffffff'))) end
      else '{}'::jsonb end order by lower(m.nama),m.id)
    from outlet.bahan m join outlet.bahan_outlet bo on bo.bahan_id = m.id and bo.outlet_id = v_outlet
    cross join lateral (
      select max(s.satuan) filter(where s.urutan = 1) as dasar,
        jsonb_agg(jsonb_build_object('id',s.id,'nama',s.satuan,'faktor',s.konversi_ke_dasar)
          order by s.konversi_ke_dasar desc,s.urutan) as daftar
      from outlet.bahan_satuan s where s.bahan_id = m.id and s.status = 'aktif'
    ) u
    where m.status = 'aktif' and m.dihapus_pada is null and bo.berlaku and u.dasar is not null
  ),'[]');
end $$;

create function public.outlet_simpan_opname(data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  cakupan text := outlet.periksa_opname(null,true,false);
  tujuan text := outlet.periksa_opname(data->>'outlet_id',true,true);
  id_dok uuid := (data->>'id')::uuid;
  permintaan uuid := (data->>'permintaan')::uuid;
  tgl date := (data->>'tanggal')::date;
  final boolean := coalesce((data->>'final')::boolean,false);
  hasil outlet.aksi_stok_opname;
  dok outlet.stok_opname;
  baris record;
  rincian record;
  unit outlet.bahan_satuan;
  bahan outlet.bahan;
  dipilih uuid[] := '{}';
  unit_dipilih uuid[];
  detail jsonb;
  satuan_dasar text;
  v_bahan_id uuid;
  jumlah numeric;
  fisik numeric;
  sistem numeric;
  kolom text;
  sudah_dihitung boolean := false;
  skema_galat text;
  tabel_galat text;
  batas_galat text;
begin
  hasil := outlet.ulangi_aksi_opname(permintaan,'simpan',id_dok);
  if hasil.permintaan is not null then
    return jsonb_build_object('id',hasil.opname_id,'outlet_id',hasil.outlet_id,'revisi',hasil.revisi);
  end if;
  if tgl is null or not isfinite(tgl) then raise exception 'Tanggal dokumen wajib diisi.'; end if;
  if jsonb_typeof(data->'baris') is distinct from 'array' then raise exception 'Daftar barang tidak valid.'; end if;

  if id_dok is not null then
    select * into dok from outlet.stok_opname o where o.id = id_dok
      and (cakupan is null or o.outlet_id = cakupan) for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if dok.status <> 'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Opname sudah berubah. Muat ulang detail.'; end if;
    if dok.outlet_id <> tujuan then raise exception 'Outlet dokumen bernomor tidak bisa diubah.'; end if;
  end if;

  perform from hrd.outlet h where h.id = tujuan and (
    id_dok is not null or (not h.ditutup and hrd.outlet_snapshot(h)->>'status' <> 'Tutup')
  ) for share;
  if not found then raise exception 'Outlet tidak tersedia atau sudah Tutup.'; end if;

  if id_dok is null then
    insert into outlet.stok_opname(outlet_id,nomor,tanggal,status,catatan)
    values(tujuan,outlet.nomor_opname(tujuan,tgl),tgl,'Draf',nullif(btrim(data->>'catatan'),''))
    returning * into dok;
  else
    update outlet.stok_opname o set tanggal = tgl, catatan = nullif(btrim(data->>'catatan'),''),
      revisi = o.revisi+1, diubah_oleh = auth.uid(), diubah_pada = clock_timestamp()
    where o.id = dok.id returning * into dok;
    delete from outlet.stok_opname_baris l where l.opname_id = dok.id
      and not exists (select from jsonb_array_elements(data->'baris') b where (b->>'bahan_id')::uuid = l.bahan_id);
  end if;

  perform from outlet.bahan m where m.id in (
    select (b->>'bahan_id')::uuid from jsonb_array_elements(data->'baris') b
  ) order by m.id for share;
  for baris in select * from jsonb_array_elements(data->'baris') with ordinality loop
    v_bahan_id := (baris.value->>'bahan_id')::uuid;
    if v_bahan_id = any(dipilih) then raise exception 'Barang yang sama hanya boleh satu baris.'; end if;
    dipilih := array_append(dipilih,v_bahan_id);
    select m.* into bahan from outlet.bahan m
      join outlet.bahan_outlet bo on bo.bahan_id = m.id and bo.outlet_id = tujuan
      where m.id = v_bahan_id and m.status = 'aktif' and m.dihapus_pada is null and bo.berlaku;
    if not found then raise exception 'Barang tidak aktif atau tidak berlaku untuk outlet.'; end if;
    select s.satuan into satuan_dasar from outlet.bahan_satuan s
      where s.bahan_id = bahan.id and s.urutan = 1 and s.status = 'aktif';
    if not found then raise exception 'Satuan dasar tidak aktif atau tidak sah untuk %.',bahan.nama; end if;

    fisik := null;
    unit_dipilih := '{}';
    detail := '{}';
    if jsonb_typeof(baris.value->'satuan') is distinct from 'array' then
      raise exception 'Daftar satuan % tidak valid.',bahan.nama;
    end if;
    for rincian in select value from jsonb_array_elements(baris.value->'satuan') loop
      select * into unit from outlet.bahan_satuan s where s.bahan_id = bahan.id
        and s.id = (rincian.value->>'id')::uuid and s.status = 'aktif';
      if not found or unit.satuan is distinct from rincian.value->>'nama'
        or unit.konversi_ke_dasar is distinct from (rincian.value->>'faktor')::numeric then
        raise exception 'Satuan % sudah berubah. Muat ulang dan periksa jumlahnya.',bahan.nama;
      end if;
      if unit.id = any(unit_dipilih) then raise exception 'Satuan % hanya boleh satu kali.',bahan.nama; end if;
      unit_dipilih := array_append(unit_dipilih,unit.id);
      jumlah := (rincian.value->>'jumlah')::numeric;
      if jumlah < 0 or jumlah >= 1e15 or jumlah <> round(jumlah,3) then
        raise exception 'Jumlah % tidak sah. Gunakan maksimal tiga desimal.',bahan.nama;
      end if;
      if jumlah is not null then
        fisik := coalesce(fisik,0)+jumlah*unit.konversi_ke_dasar;
        detail := detail || jsonb_build_object(unit.id::text,jumlah);
      end if;
    end loop;
    if fisik >= 1e15 or fisik <> round(fisik,3) then
      raise exception 'Jumlah dasar % tidak sah. Gunakan maksimal tiga desimal.',bahan.nama;
    end if;
    sudah_dihitung := sudah_dihitung or fisik is not null;

    insert into outlet.stok_opname_baris as l(opname_id,bahan_id,urutan,nama,satuan_dasar,satuan,fisik,catatan)
    select dok.id,bahan.id,baris.ordinality,bahan.nama,satuan_dasar,
      jsonb_agg(jsonb_build_object('id',s.id,'nama',s.satuan,'faktor',s.konversi_ke_dasar,'jumlah',detail->s.id::text)
        order by s.konversi_ke_dasar desc,s.urutan),fisik,nullif(btrim(baris.value->>'catatan'),'')
    from outlet.bahan_satuan s where s.bahan_id = bahan.id and s.status = 'aktif'
    on conflict on constraint stok_opname_baris_opname_id_bahan_id_key do update
      set urutan = excluded.urutan,nama = excluded.nama,satuan_dasar = excluded.satuan_dasar,
        satuan = excluded.satuan,fisik = excluded.fisik,catatan = excluded.catatan;
  end loop;

  if final then
    if not sudah_dihitung then raise exception 'Isi hitungan minimal satu barang, termasuk jika hasilnya 0.'; end if;
    update outlet.stok_opname set status = 'Tersimpan',final_oleh = auth.uid(),final_pada = clock_timestamp()
      where id = dok.id;
    for baris in
      select l.* from outlet.stok_opname_baris l where l.opname_id = dok.id and l.fisik is not null order by l.bahan_id
    loop
      perform from outlet.stok_saldo s where s.outlet_id = tujuan and s.bahan_id = baris.bahan_id for update;
      if not found then raise exception 'Pasangan bahan dan outlet tidak ditemukan.'; end if;
      kolom := case when outlet.opname_awal(tujuan,baris.bahan_id) then 'Awal' else 'Selisih Hitung' end;
      sistem := outlet.saldo_sebelum_posisi(tujuan,baris.bahan_id,tgl,kolom,dok.nomor,dok.id);
      update outlet.stok_opname_baris set stok_sistem = sistem,
        selisih_hitung = case when kolom = 'Awal' then 0 else baris.fisik-sistem end where id = baris.id;
      perform outlet.terapkan_gerakan_stok(tujuan,baris.bahan_id,tgl,kolom,dok.nomor,dok.id,
        baris.fisik-sistem,'Opname',dok.id,false,baris.catatan);
    end loop;
  end if;

  insert into outlet.stok_opname_riwayat(opname_id,status)
  values(dok.id,case when final then 'Tersimpan' else 'Draf' end);
  insert into outlet.aksi_stok_opname(pelaku,permintaan,opname_id,outlet_id,revisi,aksi)
  values(auth.uid(),permintaan,dok.id,tujuan,dok.revisi,'simpan');
  return jsonb_build_object('id',dok.id,'outlet_id',tujuan,'revisi',dok.revisi);
exception
when check_violation then
  get stacked diagnostics skema_galat = schema_name, tabel_galat = table_name, batas_galat = constraint_name;
  if skema_galat = 'outlet' and (
    (tabel_galat = 'kartu_stok' and batas_galat in ('kartu_stok_perubahan_check','kartu_stok_stok_setelah_check'))
    or (tabel_galat = 'stok_saldo' and batas_galat = 'stok_saldo_saldo_check')
  ) then
    raise exception 'Jumlah barang di luar batas pencatatan stok.';
  end if;
  raise;
when numeric_value_out_of_range then
  raise exception 'Jumlah barang di luar batas pencatatan stok.';
end $$;

create function outlet.akhiri_opname(data jsonb,p_aksi text)
returns void language plpgsql set search_path = '' as $$
declare
  cakupan text := outlet.periksa_opname(null,true,false);
  id_dok uuid := (data->>'id')::uuid;
  permintaan uuid := (data->>'permintaan')::uuid;
  alasan text := nullif(btrim(data->>'alasan'),'');
  hasil outlet.aksi_stok_opname;
  dok outlet.stok_opname;
  sumber record;
begin
  hasil := outlet.ulangi_aksi_opname(permintaan,p_aksi,id_dok);
  if hasil.permintaan is not null then return; end if;
  select * into dok from outlet.stok_opname o
    where o.id = id_dok and (cakupan is null or o.outlet_id = cakupan) for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Opname sudah berubah. Muat ulang detail.'; end if;

  if p_aksi = 'hapus' then
    if dok.status <> 'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    delete from outlet.stok_opname where id = dok.id;
  else
    if dok.status <> 'Tersimpan' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if alasan is null then raise exception 'Alasan Void wajib diisi.'; end if;
    perform from hrd.outlet h where h.id = dok.outlet_id for share;
    perform from outlet.bahan m where m.id in (
      select b.bahan_id from outlet.stok_opname_baris b where b.opname_id = dok.id and b.fisik is not null
    ) order by m.id for share;
    update outlet.stok_opname set status = 'Void',revisi = revisi+1,void_oleh = auth.uid(),void_pada = clock_timestamp()
      where id = dok.id;
    for sumber in
      select k.* from outlet.kartu_stok k where k.outlet_id = dok.outlet_id and k.posisi_id = dok.id
        and k.dokumen_id = dok.id and k.jenis_dokumen = 'Opname' and k.kolom_daftar in ('Awal','Selisih Hitung')
      order by k.bahan_id
    loop
      perform outlet.terapkan_gerakan_stok(dok.outlet_id,sumber.bahan_id,dok.tanggal,sumber.kolom_daftar,
        dok.nomor,dok.id,-sumber.perubahan,'Opname',dok.id,true,alasan);
    end loop;
    insert into outlet.stok_opname_riwayat(opname_id,status,alasan) values(dok.id,'Void',alasan);
  end if;
  insert into outlet.aksi_stok_opname(pelaku,permintaan,opname_id,outlet_id,revisi,aksi)
  values(auth.uid(),permintaan,dok.id,dok.outlet_id,dok.revisi+1,p_aksi);
end $$;

create function public.outlet_hapus_opname(data jsonb)
returns void language sql security definer set search_path = '' as $$
  select outlet.akhiri_opname(data,'hapus')
$$;
create function public.outlet_void_opname(data jsonb)
returns void language sql security definer set search_path = '' as $$
  select outlet.akhiri_opname(data,'void')
$$;

create function public.outlet_jadwal_opname(data jsonb default '{}')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_outlet text := outlet.periksa_opname(data->>'outlet_id',false,false);
  hari date := (now() at time zone 'Asia/Jakarta')::date;
begin
  return jsonb_build_object('tanggal',hari,
    'draf',coalesce((
      select jsonb_agg(jsonb_build_object('id',o.id,'nomor',o.nomor,'outlet_id',o.outlet_id)
        order by o.nomor desc)
      from outlet.stok_opname o where o.status = 'Draf' and o.tanggal = hari
        and (v_outlet is null or o.outlet_id = v_outlet)
    ),'[]'),
    'baris',coalesce((
      select jsonb_agg(jsonb_build_object(
        'item_id',m.id,'jenis_item','bahan','nama',m.nama,'outlet_id',h.id,'outlet_nama',h.nama,
        'jadwal',m.frekuensi_opname,'terakhir',s.terakhir_opname,
        'sudah_nomor',sudah.nomor,'draf_nomor',draf.nomor
      ) order by lower(m.nama),h.id)
      from outlet.bahan m join outlet.bahan_outlet bo on bo.bahan_id = m.id and bo.berlaku
      join hrd.outlet h on h.id = bo.outlet_id and not h.ditutup and hrd.outlet_snapshot(h)->>'status' = 'Buka'
      left join outlet.stok_saldo s on s.outlet_id = h.id and s.bahan_id = m.id
      left join lateral (
        select o.nomor from outlet.stok_opname o join outlet.stok_opname_baris b on b.opname_id = o.id
        where o.outlet_id = h.id and o.status = 'Tersimpan' and o.tanggal = hari and b.bahan_id = m.id and b.fisik is not null
        order by o.nomor desc limit 1
      ) sudah on true
      left join lateral (
        select o.nomor from outlet.stok_opname o join outlet.stok_opname_baris b on b.opname_id = o.id
        where o.outlet_id = h.id and o.status = 'Draf' and o.tanggal = hari and b.bahan_id = m.id
        order by o.nomor desc limit 1
      ) draf on true
      where m.monitor and m.status = 'aktif' and m.dihapus_pada is null and jsonb_typeof(m.frekuensi_opname) = 'object'
        and (v_outlet is null or h.id = v_outlet)
    ),'[]')
  );
end $$;

revoke all on function outlet.periksa_opname(text,boolean,boolean), outlet.ulangi_aksi_opname(uuid,text,uuid),
  outlet.akhiri_opname(jsonb,text), outlet.opname_awal(text,uuid) from public, anon, authenticated;
revoke all on function public.outlet_daftar_opname(jsonb), public.outlet_detail_opname(jsonb),
  public.outlet_opsi_opname(jsonb), public.outlet_simpan_opname(jsonb), public.outlet_hapus_opname(jsonb),
  public.outlet_void_opname(jsonb), public.outlet_jadwal_opname(jsonb) from public, anon, authenticated;
grant execute on function public.outlet_daftar_opname(jsonb), public.outlet_detail_opname(jsonb),
  public.outlet_opsi_opname(jsonb), public.outlet_simpan_opname(jsonb), public.outlet_hapus_opname(jsonb),
  public.outlet_void_opname(jsonb), public.outlet_jadwal_opname(jsonb) to authenticated;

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

  v_daftar := coalesce(v_daftar,'[]') || coalesce((
    select jsonb_agg(jsonb_build_object('jenis','PO Outlet','id',p.id,'nomor',p.nomor) order by p.nomor)
    from outlet.purchase_order p join outlet.purchase_order_baris l on l.po_id=p.id
    where p.status='Draf' and l.bahan_id=v_id
  ), '[]');
  v_daftar := v_daftar || coalesce((
    select jsonb_agg(jsonb_build_object('jenis','Stok Opname','id',o.id,'nomor',o.nomor) order by o.nomor)
    from outlet.stok_opname o join outlet.stok_opname_baris l on l.opname_id = o.id
    where o.status = 'Draf' and l.bahan_id = v_id
  ), '[]');
  if jsonb_array_length(v_daftar)>0 then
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

create or replace function hrd.outlet_dipakai(p_outlet text) returns boolean
language sql stable set search_path = '' as $$
  select
    exists(select 1 from hrd.karyawan where outlet_id = p_outlet)
    or exists(select 1 from hrd.pengajuan_data where outlet_id = p_outlet)
    or exists(select 1 from hrd.pengajuan where outlet_id = p_outlet)
    or exists(select 1 from hrd.kerusakan where outlet_id = p_outlet)
    or exists(select 1 from hrd.absen_kejadian where outlet_id = p_outlet)
    or exists(select 1 from hrd.jam_kerja_outlet where outlet_id = p_outlet)
    or exists(select 1 from hrd.wallet_outlet where outlet_id = p_outlet)
    or exists(select 1 from hrd.log_checkpoint where outlet_id = p_outlet)
    or exists(select 1 from hrd.ambil_barang where outlet_id = p_outlet)
    or exists(select 1 from hrd.titipan where asal_id = p_outlet)
    or exists(select 1 from hrd.freelance where outlet_daftar_id = p_outlet)
    or exists(select 1 from hrd.freelance_shift where outlet_id = p_outlet)
    or exists(select 1 from hrd.jadwal_omzet where outlet_id = p_outlet)
    or exists(select 1 from hrd.jadwal_outlet_versi where outlet_id = p_outlet)
    or exists(select 1 from hrd.berkah_outlet where outlet_id = p_outlet)
    or exists(select 1 from hrd.berkah_hasil where outlet_id = p_outlet)
    or exists(select 1 from hrd.p55_pembagian where outlet_id = p_outlet)
    or exists(select 1 from hrd.p57_transfer where outlet_id = p_outlet)
    or exists(select 1 from ck.pembeli where outlet_id = p_outlet)
    or exists(select 1 from hrd.rute_param where p_outlet = any(outlet))
    or exists(select 1 from hrd.rute_pengecualian where p_outlet = any(outlet))
    or exists(select 1 from outlet.stok_saldo where outlet_id = p_outlet and saldo <> 0)
    or exists(select 1 from outlet.kartu_stok where outlet_id = p_outlet)
    or exists(select 1 from outlet.purchase_order where outlet_id = p_outlet)
    or exists(select 1 from outlet.stok_opname where outlet_id = p_outlet)
$$;

create or replace function public.outlet_detail_stok(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_outlet text;
  v_bahan_id uuid := nullif(btrim(coalesce(data->>'bahan_id', '')), '')::uuid;
  v_hasil jsonb;
begin
  v_outlet := outlet.periksa_outlet_stok(data->>'outlet_id', true);
  if v_bahan_id is null then
    raise exception 'TIDAK_DITEMUKAN';
  end if;

  select jsonb_build_object(
    'outlet_id', o.id,
    'outlet_nama', o.nama,
    'bahan_id', b.id,
    'sku', b.sku,
    'nama', b.nama,
    'satuan_dasar', u.satuan,
    'sumber', case when b.tautan_ck_item_id is not null then 'CK' else 'Supplier luar' end,
    'monitor', b.monitor,
    'min_stok', case when b.monitor then coalesce(bo.min_stok, b.min_stok) else null end,
    'saldo', coalesce(s.saldo, 0),
    'harga_modal', coalesce(s.harga_modal, bo.harga_modal_awal),
    'status_stok', outlet.hitung_status_stok(coalesce(s.saldo, 0), b.monitor, coalesce(bo.min_stok, b.min_stok)),
    'terakhir_opname', s.terakhir_opname,
    'satuan', coalesce((
      select jsonb_agg(jsonb_build_object(
        'satuan', su.satuan,
        'konversi_ke_dasar', su.konversi_ke_dasar,
        'urutan', su.urutan
      ) order by su.urutan)
      from outlet.bahan_satuan su
      where su.bahan_id = b.id and (su.status = 'aktif' or su.urutan = 1)
    ), '[]'::jsonb),
    'kartu_stok', coalesce((
      select jsonb_agg(jsonb_build_object(
        'urutan_simpan', k.urutan_simpan,
        'tanggal', k.tanggal,
        'jenis_mutasi', k.jenis_mutasi,
        'kolom_daftar', k.kolom_daftar,
        'perubahan', k.perubahan,
        'stok_setelah', k.stok_setelah,
        'jenis_dokumen', k.jenis_dokumen,
        'dokumen_id', k.dokumen_id,
        'nomor_dokumen', d.nomor,
        'posisi_id', k.posisi_id,
        'posisi_nomor', k.posisi_nomor,
        'catatan', k.catatan,
        'dibuat_pada', k.dibuat_pada
      ) order by k.urutan_simpan desc)
      from outlet.kartu_stok k
      left join outlet.stok_opname d on d.id = k.dokumen_id and k.jenis_dokumen = 'Opname'
        and d.outlet_id = k.outlet_id
      where k.outlet_id = o.id and k.bahan_id = b.id
    ), '[]'::jsonb),
    'riwayat_harga', '[]'::jsonb
  )
  into v_hasil
  from outlet.bahan_outlet bo
  join outlet.bahan b on b.id = bo.bahan_id and b.dihapus_pada is null
  join hrd.outlet o on o.id = bo.outlet_id and o.id not in ('00', 'HO')
  left join outlet.bahan_satuan u on u.bahan_id = b.id and u.urutan = 1
  left join outlet.stok_saldo s on s.outlet_id = o.id and s.bahan_id = b.id
  where bo.outlet_id = v_outlet
    and bo.bahan_id = v_bahan_id
    and bo.berlaku;

  if v_hasil is null then
    raise exception 'TIDAK_DITEMUKAN';
  end if;

  return v_hasil;
end $$;
