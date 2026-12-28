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
begin
  f := 'outlet.json_versi_ekstra(uuid)'::regprocedure;
  asli := pg_get_functiondef(f);
  baru := replace(asli,
    '''tiktok'', p.harga_tiktok
        ),
        ''resep''',
    '''tiktok'', p.harga_tiktok,
          ''harga_saluran_aktif'', p.harga_saluran_aktif
        ),
        ''resep''');
  if baru = asli then raise exception 'P181: output ekstra tidak ditemukan'; end if;
  execute baru;

  f := 'outlet.json_versi_utama(uuid)'::regprocedure;
  asli := pg_get_functiondef(f);
  baru := replace(asli,
    '''tiktok'', v.harga_tiktok
    ),
    ''favorit''',
    '''tiktok'', v.harga_tiktok
    ),
    ''harga_saluran_aktif'', v.harga_saluran_aktif,
    ''favorit''');
  if baru = asli then raise exception 'P181: output utama tidak ditemukan'; end if;
  execute baru;

  f := 'outlet.json_versi_paket(uuid)'::regprocedure;
  asli := pg_get_functiondef(f);
  baru := replace(asli,
    '''tiktok'', v.harga_tiktok
    ),
    ''favorit''',
    '''tiktok'', v.harga_tiktok
    ),
    ''harga_saluran_aktif'', v.harga_saluran_aktif,
    ''favorit''');
  if baru = asli then raise exception 'P181: output paket tidak ditemukan'; end if;
  execute baru;

  f := 'public.outlet_produk_simpan(jsonb)'::regprocedure;
  asli := pg_get_functiondef(f);
  baru := replace(asli,
    'harga_qpon, harga_tiktok
      ) values (',
    'harga_qpon, harga_tiktok, harga_saluran_aktif
      ) values (');
  baru := replace(baru,
    'harga_qpon, harga_tiktok,
      favorit, jual_semua',
    'harga_qpon, harga_tiktok, harga_saluran_aktif,
      favorit, jual_semua');
  baru := replace(baru,
    'outlet.parse_harga(v_harga->''tiktok'')
      ) returning id into v_pil_id;',
    'outlet.parse_harga(v_harga->''tiktok''),
        coalesce((v_pilihan->>''harga_saluran_aktif'')::boolean, false)
      ) returning id into v_pil_id;');
  baru := replace(baru,
    'outlet.parse_harga(v_harga->''tiktok''),
      coalesce((v_versi->>''favorit'')::boolean, false),',
    'outlet.parse_harga(v_harga->''tiktok''),
      coalesce((v_versi->>''harga_saluran_aktif'')::boolean, false),
      coalesce((v_versi->>''favorit'')::boolean, false),');
  if baru = asli then raise exception 'P181: simpan produk tidak ditemukan'; end if;
  execute baru;

  f := 'public.outlet_produk_ekstra_salin(jsonb)'::regprocedure;
  asli := pg_get_functiondef(f);
  baru := replace(asli,
    'harga_qpon, harga_tiktok
    ) values (',
    'harga_qpon, harga_tiktok, harga_saluran_aktif
    ) values (');
  baru := replace(baru,
    'r_pil.harga_qpon, r_pil.harga_tiktok
    ) returning id into v_pil_baru;',
    'r_pil.harga_qpon, r_pil.harga_tiktok, r_pil.harga_saluran_aktif
    ) returning id into v_pil_baru;');
  if baru = asli then raise exception 'P181: salin ekstra tidak ditemukan'; end if;
  execute baru;
end $$;
