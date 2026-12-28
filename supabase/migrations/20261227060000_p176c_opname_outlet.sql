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
    and s.kolom in ('Awal','Selisih Hitung')
    and (s.tanggal, outlet.urutan_posisi_stok(s.kolom), s.nomor collate "C", s.id)
      > (p_tanggal, outlet.urutan_posisi_stok(p_kolom), p_nomor collate "C", p_posisi)
  order by s.tanggal, outlet.urutan_posisi_stok(s.kolom), s.nomor collate "C", s.id limit 1;

  if tuju.id is not null and p_perubahan <> 0 then
    perform outlet.tambah_kartu_outlet(p_outlet,p_bahan,tuju.tanggal,'Telat Input','Telat Input',
      -p_perubahan,p_jenis_dokumen,p_dokumen,tuju.id,tuju.kolom,tuju.nomor,p_catatan);
  end if;

  if p_void and p_kolom in ('Awal','Selisih Hitung') then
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
