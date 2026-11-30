create or replace function public.ck_beranda(data jsonb default '{}'::jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  hari date := (now() at time zone 'Asia/Jakarta')::date;
  larang_harga boolean := not public.boleh_lihat_harga();
begin
  perform ck.periksa_akses();
  return (
    with
    stok as (
      select s.item_id as id, coalesce(b.nama,p.nama) as nama, coalesce(u.satuan,p.satuan_hasil) as satuan,
        s.jenis_item as jenis, s.saldo, b.min_stok as minimum, s.status_stok as status
      from ck.stok_saldo s
      left join ck.bahan b on s.jenis_item='bahan' and b.id=s.item_id and b.status='aktif' and b.dihapus_pada is null
      left join ck.bahan_satuan u on u.bahan_id=b.id and u.urutan=1
      left join ck.produk p on s.jenis_item='produk' and p.id=s.item_id and p.status='aktif' and p.dihapus_pada is null
      where s.status_stok in ('Minus','Di bawah Min') and coalesce(b.id,p.id) is not null
    ),
    hitung as (
      select distinct on (r.item_id) r.item_id, o.tanggal, o.nomor
      from ck.stok_opname_baris r join ck.stok_opname o on o.id=r.opname_id
      where r.jenis_item='bahan' and r.stok_fisik is not null and o.status='Tersimpan' and o.tanggal<=hari
      order by r.item_id,o.tanggal desc,o.nomor desc
    ),
    jadwal as (
      select b.id,b.nama,b.frekuensi_opname as jadwal,h.tanggal as terakhir,h.nomor
      from ck.bahan b left join hitung h on h.item_id=b.id
      where b.status='aktif' and b.dihapus_pada is null and jsonb_typeof(b.frekuensi_opname)='object'
    ),
    penyesuaian as (
      select k.jenis_dokumen,k.dokumen_id,k.posisi_id,max(k.dibuat_pada) as waktu
      from ck.kartu_stok k
      where k.kolom_daftar='Telat Input'
      group by k.jenis_dokumen,k.dokumen_id,k.posisi_id,k.jenis_item,k.item_id
      having sum(k.perubahan)<>0
    ),
    telat as (
      select distinct on (k.jenis_dokumen,k.dokumen_id)
        k.dokumen_id as id,
        case k.jenis_dokumen when 'invoice' then 'Faktur' when 'waste' then 'Terbuang' else 'Log' end as jenis,
        coalesce(f.nomor,t.nomor) as nomor, coalesce(f.tanggal,t.tanggal) as tanggal,
        (k.waktu at time zone 'Asia/Jakarta')::date as simpan, o.tanggal as opname
      from penyesuaian k
      left join ck.faktur f on k.jenis_dokumen='invoice' and f.id=k.dokumen_id and f.status='Diterima'
      left join ck.stok_terbuang t on k.jenis_dokumen='waste' and t.id=k.dokumen_id and t.status='Tersimpan'
      join ck.stok_opname o on o.id=k.posisi_id and o.status='Tersimpan'
      where (k.waktu at time zone 'Asia/Jakarta')::date between hari-6 and hari
        and coalesce(f.id,t.id) is not null
      order by k.jenis_dokumen,k.dokumen_id,k.waktu desc,o.tanggal desc
    ),
    saldo_lalu as (
      select jenis_item,item_id,greatest(sum(perubahan),0) as saldo
      from ck.kartu_stok where tanggal<=hari-7 and not larang_harga group by jenis_item,item_id
    ),
    harga_lalu as (
      select distinct on (h.bahan_id) h.bahan_id,h.harga_modal_sesudah
      from ck.riwayat_harga_bahan h join ck.faktur f on f.id=h.faktur_id
      where h.tanggal<=hari-7 and not h.void and not larang_harga
      order by h.bahan_id,h.tanggal desc,f.dibuat_pada desc,f.nomor desc
    ),
    pembelian as (
      select tanggal,sum(total) as nilai from ck.faktur
      where status='Diterima' and tanggal between hari-89 and hari and not larang_harga
      group by tanggal
    ),
    penjualan as (
      select n.tanggal,sum(n.total) as nilai from ck.penjualan n
      where n.status='Final' and n.tanggal between hari-89 and hari and not larang_harga
      group by n.tanggal
    ),
    log_aktif as (
      select l.*,p.nama,p.satuan_hasil,v.hasil_standar,v.toleransi_waste_pct
      from ck.log_produksi l join ck.produk p on p.id=l.produk_id
      join ck.resep_versi v on v.id=l.versi_id where l.status<>'Void' and l.tanggal<=hari
    ),
    rencana as (
      select b.id,h.nomor,p.nama,b.batch,coalesce(l.status,'Belum dicatat') status
      from ck.rencana_produksi h join ck.rencana_baris b on b.rencana_id=h.id
      join ck.produk p on p.id=b.produk_id
      left join log_aktif l on l.rencana_baris_id=b.id
      where h.tanggal=hari and h.status in ('Aktif','Selesai') and b.void_pada is null
      union all
      select l.id,l.nomor,l.nama,l.batch,l.status from log_aktif l
      where l.tanggal=hari and (l.rencana_baris_id is null or not exists (
        select from ck.rencana_baris rb join ck.rencana_produksi rh on rh.id=rb.rencana_id
        where rb.id=l.rencana_baris_id and rh.tanggal=hari and rh.status in ('Aktif','Selesai') and rb.void_pada is null))
    ),
    packing as (
      select k.log_id,sum(k.jumlah_terbuang+coalesce(b.isi,0)) terpakai,
        sum(k.jumlah_terbuang+coalesce(b.gagal,0)) gagal
      from ck.log_packing_kejadian k left join lateral (
        select sum(p.isi*p.jumlah) isi,sum(p.isi*p.tidak_lolos) gagal from ck.log_packing p where p.kejadian_id=k.id
      ) b on true where k.tanggal<=hari group by k.log_id
    ),
    belum as (
      select l.id,l.nomor,l.nama,l.satuan_hasil satuan,l.tanggal,l.hasil_real-coalesce(p.terpakai,0) sisa
      from log_aktif l left join packing p on p.log_id=l.id
      where l.tanggal<hari and l.status<>'Selesai' and l.hasil_real>coalesce(p.terpakai,0)
    ),
    butuh as (
      select k.item_id kunci,sum(k.jumlah) butuh
      from ck.rencana_produksi h cross join lateral jsonb_to_recordset(ck.kebutuhan_rencana(h.id))
        as k(jenis_item text,item_id uuid,jumlah numeric)
      where h.tanggal between hari and hari+1 and h.status='Aktif' and k.jenis_item='bahan'
      group by k.item_id
    ),
    kurang as (
      select b.id,b.nama,u.satuan,k.butuh,coalesce(s.saldo,0) stok,k.butuh-coalesce(s.saldo,0) kurang
      from butuh k join ck.bahan b on b.id=k.kunci and b.dihapus_pada is null
      left join ck.bahan_satuan u on u.bahan_id=b.id and u.urutan=1
      left join ck.stok_saldo s on s.jenis_item='bahan' and s.item_id=b.id
      where k.butuh>coalesce(s.saldo,0)
    ),
    waste as (
      select l.produk_id id,l.nama,
        coalesce(sum(greatest(l.hasil_standar*l.batch-l.hasil_real,0)+coalesce(p.gagal,0))*100
          /nullif(sum(l.hasil_standar*l.batch),0),0) persen,
        (array_agg(l.toleransi_waste_pct order by l.tanggal desc,l.id))[1] toleransi
      from log_aktif l left join packing p on p.log_id=l.id
      where l.tanggal>=hari-6 group by l.produk_id,l.nama
    ),
    naik as (
      select distinct on (h.bahan_id) h.bahan_id as id,b.nama,h.persen_naik as persen
      from ck.riwayat_harga_bahan h join ck.bahan b on b.id=h.bahan_id
      where not h.void and h.persen_naik>0 and h.tanggal between hari-29 and hari and not larang_harga
        and b.status='aktif' and b.dihapus_pada is null
      order by h.bahan_id,h.persen_naik desc
    )
    select jsonb_build_object(
      'hari',hari, 'waktu',now(),
      'stok',coalesce((select jsonb_agg(to_jsonb(stok) order by (status='Minus') desc,nama,id) from stok),'[]'),
      'jadwal',coalesce((select jsonb_agg(to_jsonb(j) order by j.nama,j.id) from jadwal j),'[]'),
      'telat',coalesce((select jsonb_agg(to_jsonb(telat) order by simpan desc,nomor) from telat),'[]'),
      'nilaiStok',case when not larang_harga then coalesce((select sum(greatest(saldo,0)*harga_modal) from ck.stok_saldo),0) end,
      'nilaiLalu',case when not larang_harga then coalesce((select sum(s.saldo*coalesce(h.harga_modal_sesudah,b.harga_modal_awal)) from saldo_lalu s
        left join ck.bahan b on s.jenis_item='bahan' and b.id=s.item_id left join harga_lalu h on h.bahan_id=b.id),0) end,
      'produksi',jsonb_build_object(
        'rencana',coalesce((select jsonb_agg(to_jsonb(r) order by nama,id) from rencana r),'[]'),
        'kurang',coalesce((select jsonb_agg(to_jsonb(k) order by nama,id) from kurang k),'[]'),
        'belumDikemas',coalesce((select jsonb_agg(to_jsonb(b) order by tanggal,nama,id) from belum b),'[]'),
        'kini',(select jsonb_build_object('batch',coalesce(sum(batch),0),'selesai',count(*) filter(where status='Selesai'),
          'produk',count(distinct produk_id)) from log_aktif where tanggal>=date_trunc('month',hari)::date),
        'batchLalu',coalesce((select sum(batch) from log_aktif where tanggal>=date_trunc('month',hari-interval '1 month')::date
          and tanggal<date_trunc('month',hari)::date),0),
        'waste',coalesce((select jsonb_agg(to_jsonb(w)||jsonb_build_object('diAtas',persen>toleransi) order by persen desc,id) from waste w),'[]')
      ),
      'penjualan',coalesce((select jsonb_agg(to_jsonb(penjualan) order by tanggal) from penjualan),'[]'),
      'pembelian',coalesce((select jsonb_agg(to_jsonb(pembelian) order by tanggal) from pembelian),'[]'),
      'naik',coalesce((select jsonb_agg(to_jsonb(naik) order by persen desc,nama,id) from naik),'[]'),
      'terbuang',case when not larang_harga then coalesce((
        select sum(r.qty_dasar*s.harga_modal) from ck.stok_terbuang_baris r join ck.stok_terbuang t on t.id=r.terbuang_id
        join ck.stok_saldo s on s.jenis_item=r.jenis_item and s.item_id=r.item_id
        where t.status='Tersimpan' and t.tanggal between date_trunc('month',hari)::date and hari
      ),0) end
    )
  );
end $$;

revoke all on function public.ck_beranda(jsonb) from public, anon, authenticated;
grant execute on function public.ck_beranda(jsonb) to authenticated;
