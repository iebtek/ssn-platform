-- PostgreSQL baru mengizinkan nilai enum dipakai setelah migrasi ini selesai.
alter type public.peran add value 'purchasing';
