-- Klon uji memuat skema Storage sebelum menjalankan migrasi HRD.
-- Awalan hrd_ menandai kebijakan yang dibuat ulang saat migrasi dijalankan.
drop policy p57_unggah_bukti on storage.objects;
drop policy p57_baca_bukti on storage.objects;

create policy hrd_p57_unggah_bukti on storage.objects for insert to authenticated with check (
  bucket_id='hrd-bukti-transfer' and public.peran_saya() in ('finance','owner')
  and split_part(name,'/',1)=auth.uid()::text
);
create policy hrd_p57_baca_bukti on storage.objects for select to authenticated using (
  bucket_id='hrd-bukti-transfer' and public.hrd_p57_boleh_bukti(name)
);
