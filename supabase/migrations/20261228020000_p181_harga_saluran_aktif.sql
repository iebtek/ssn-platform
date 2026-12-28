-- P181-A: simpan status sakelar tanpa membuang harga saluran yang sudah diisi.
alter table outlet.produk_utama_versi
  add column harga_saluran_aktif boolean not null default false;
alter table outlet.produk_paket_versi
  add column harga_saluran_aktif boolean not null default false;
alter table outlet.produk_ekstra_pilihan
  add column harga_saluran_aktif boolean not null default false;

update outlet.produk_utama_versi
set harga_saluran_aktif = true
where harga_grabfood is not null or harga_gofood is not null or harga_shopeefood is not null
   or harga_qpon is not null or harga_tiktok is not null;
update outlet.produk_paket_versi
set harga_saluran_aktif = true
where harga_grabfood is not null or harga_gofood is not null or harga_shopeefood is not null
   or harga_qpon is not null or harga_tiktok is not null;
update outlet.produk_ekstra_pilihan
set harga_saluran_aktif = true
where harga_grabfood is not null or harga_gofood is not null or harga_shopeefood is not null
   or harga_qpon is not null or harga_tiktok is not null;

do $$
declare
  f regprocedure;
  asli text;
  baru text;
  sebelum text;
begin
  f := 'outlet.json_versi_ekstra(uuid)'::regprocedure;
  asli := pg_get_functiondef(f);
  sebelum := asli;
  baru := replace(asli,
    '''tipe'', p.tipe,
        ''harga'', jsonb_build_object(',
    '''tipe'', p.tipe,
        ''harga_saluran_aktif'', p.harga_saluran_aktif,
        ''harga'', jsonb_build_object(');
  if baru = sebelum then raise exception 'P181: output ekstra tidak ditemukan'; end if;
  execute baru;

  f := 'outlet.json_versi_utama(uuid)'::regprocedure;
  asli := pg_get_functiondef(f);
  sebelum := asli;
  baru := replace(asli,
    '''tiktok'', v.harga_tiktok
    ),
    ''favorit''',
    '''tiktok'', v.harga_tiktok
    ),
    ''harga_saluran_aktif'', v.harga_saluran_aktif,
    ''favorit''');
  if baru = sebelum then raise exception 'P181: output utama tidak ditemukan'; end if;
  execute baru;

  f := 'outlet.json_versi_paket(uuid)'::regprocedure;
  asli := pg_get_functiondef(f);
  sebelum := asli;
  baru := replace(asli,
    '''tiktok'', v.harga_tiktok
    ),
    ''favorit''',
    '''tiktok'', v.harga_tiktok
    ),
    ''harga_saluran_aktif'', v.harga_saluran_aktif,
    ''favorit''');
  if baru = sebelum then raise exception 'P181: output paket tidak ditemukan'; end if;
  execute baru;

  f := 'public.outlet_produk_simpan(jsonb)'::regprocedure;
  asli := pg_get_functiondef(f);
  sebelum := asli;
  baru := replace(asli,
    'harga_qpon, harga_tiktok
      ) values (',
    'harga_qpon, harga_tiktok, harga_saluran_aktif
      ) values (');
  if baru = sebelum then raise exception 'P181: kolom ekstra tidak ditemukan'; end if;
  sebelum := baru;
  baru := replace(baru,
    'harga_qpon, harga_tiktok,
    favorit, jual_semua',
    'harga_qpon, harga_tiktok, harga_saluran_aktif,
    favorit, jual_semua');
  if baru = sebelum then raise exception 'P181: kolom paket tidak ditemukan'; end if;
  sebelum := baru;
  baru := replace(baru,
    'harga_qpon, harga_tiktok,
      favorit, jual_semua',
    'harga_qpon, harga_tiktok, harga_saluran_aktif,
      favorit, jual_semua');
  if baru = sebelum then raise exception 'P181: kolom utama tidak ditemukan'; end if;
  sebelum := baru;
  baru := replace(baru,
    'outlet.parse_harga(v_harga->''tiktok'')
      ) returning id into v_pil_id;',
    'outlet.parse_harga(v_harga->''tiktok''),
        coalesce((v_pilihan->>''harga_saluran_aktif'')::boolean, false)
      ) returning id into v_pil_id;');
  if baru = sebelum then raise exception 'P181: nilai ekstra tidak ditemukan'; end if;
  sebelum := baru;
  baru := replace(baru,
    'outlet.parse_harga(v_harga->''tiktok''),
      coalesce((v_versi->>''favorit'')::boolean, false),',
    'outlet.parse_harga(v_harga->''tiktok''),
      coalesce((v_versi->>''harga_saluran_aktif'')::boolean, false),
      coalesce((v_versi->>''favorit'')::boolean, false),');
  if baru = sebelum then raise exception 'P181: nilai utama tidak ditemukan'; end if;
  sebelum := baru;
  baru := replace(baru,
    '    outlet.parse_harga(v_harga->''tiktok''),
    coalesce((v_versi->>''favorit'')::boolean, false),',
    '    outlet.parse_harga(v_harga->''tiktok''),
    coalesce((v_versi->>''harga_saluran_aktif'')::boolean, false),
    coalesce((v_versi->>''favorit'')::boolean, false),');
  if baru = sebelum then raise exception 'P181: nilai paket tidak ditemukan'; end if;
  execute baru;

  f := 'public.outlet_produk_ekstra_salin(jsonb)'::regprocedure;
  asli := pg_get_functiondef(f);
  sebelum := asli;
  baru := replace(asli,
    'harga_qpon, harga_tiktok
    ) values (',
    'harga_qpon, harga_tiktok, harga_saluran_aktif
    ) values (');
  if baru = sebelum then raise exception 'P181: kolom salin ekstra tidak ditemukan'; end if;
  sebelum := baru;
  baru := replace(baru,
    'r_pil.harga_qpon, r_pil.harga_tiktok
    ) returning id into v_pil_baru;',
    'r_pil.harga_qpon, r_pil.harga_tiktok, r_pil.harga_saluran_aktif
    ) returning id into v_pil_baru;');
  if baru = sebelum then raise exception 'P181: nilai salin ekstra tidak ditemukan'; end if;
  execute baru;
end $$;
