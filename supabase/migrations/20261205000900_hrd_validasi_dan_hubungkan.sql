-- Data wilayah Kemendagri 2025. Atribusi dan lisensi MIT di packages/domain/src/karyawan-wilayah.LICENSE.txt.

create table hrd.wilayah (provinsi text not null, kota text not null, primary key(provinsi,kota));
alter table hrd.wilayah enable row level security;
insert into hrd.wilayah values
  ('Aceh','Kabupaten Aceh Selatan'),
  ('Aceh','Kabupaten Aceh Tenggara'),
  ('Aceh','Kabupaten Aceh Timur'),
  ('Aceh','Kabupaten Aceh Tengah'),
  ('Aceh','Kabupaten Aceh Barat'),
  ('Aceh','Kabupaten Aceh Besar'),
  ('Aceh','Kabupaten Pidie'),
  ('Aceh','Kabupaten Aceh Utara'),
  ('Aceh','Kabupaten Simeulue'),
  ('Aceh','Kabupaten Aceh Singkil'),
  ('Aceh','Kabupaten Bireuen'),
  ('Aceh','Kabupaten Aceh Barat Daya'),
  ('Aceh','Kabupaten Gayo Lues'),
  ('Aceh','Kabupaten Aceh Jaya'),
  ('Aceh','Kabupaten Nagan Raya'),
  ('Aceh','Kabupaten Aceh Tamiang'),
  ('Aceh','Kabupaten Bener Meriah'),
  ('Aceh','Kabupaten Pidie Jaya'),
  ('Aceh','Kota Banda Aceh'),
  ('Aceh','Kota Sabang'),
  ('Aceh','Kota Lhokseumawe'),
  ('Aceh','Kota Langsa'),
  ('Aceh','Kota Subulussalam'),
  ('Sumatera Utara','Kabupaten Tapanuli Tengah'),
  ('Sumatera Utara','Kabupaten Tapanuli Utara'),
  ('Sumatera Utara','Kabupaten Tapanuli Selatan'),
  ('Sumatera Utara','Kabupaten Nias'),
  ('Sumatera Utara','Kabupaten Langkat'),
  ('Sumatera Utara','Kabupaten Karo'),
  ('Sumatera Utara','Kabupaten Deli Serdang'),
  ('Sumatera Utara','Kabupaten Simalungun'),
  ('Sumatera Utara','Kabupaten Asahan'),
  ('Sumatera Utara','Kabupaten Labuhanbatu'),
  ('Sumatera Utara','Kabupaten Dairi'),
  ('Sumatera Utara','Kabupaten Toba'),
  ('Sumatera Utara','Kabupaten Mandailing Natal'),
  ('Sumatera Utara','Kabupaten Nias Selatan'),
  ('Sumatera Utara','Kabupaten Pakpak Bharat'),
  ('Sumatera Utara','Kabupaten Humbang Hasundutan'),
  ('Sumatera Utara','Kabupaten Samosir'),
  ('Sumatera Utara','Kabupaten Serdang Bedagai'),
  ('Sumatera Utara','Kabupaten Batu Bara'),
  ('Sumatera Utara','Kabupaten Padang Lawas Utara'),
  ('Sumatera Utara','Kabupaten Padang Lawas'),
  ('Sumatera Utara','Kabupaten Labuhanbatu Selatan'),
  ('Sumatera Utara','Kabupaten Labuhanbatu Utara'),
  ('Sumatera Utara','Kabupaten Nias Utara'),
  ('Sumatera Utara','Kabupaten Nias Barat'),
  ('Sumatera Utara','Kota Medan'),
  ('Sumatera Utara','Kota Pematangsiantar'),
  ('Sumatera Utara','Kota Sibolga'),
  ('Sumatera Utara','Kota Tanjungbalai'),
  ('Sumatera Utara','Kota Binjai'),
  ('Sumatera Utara','Kota Tebing Tinggi'),
  ('Sumatera Utara','Kota Padangsidimpuan'),
  ('Sumatera Utara','Kota Gunungsitoli'),
  ('Sumatera Barat','Kabupaten Pesisir Selatan'),
  ('Sumatera Barat','Kabupaten Solok'),
  ('Sumatera Barat','Kabupaten Sijunjung'),
  ('Sumatera Barat','Kabupaten Tanah Datar'),
  ('Sumatera Barat','Kabupaten Padang Pariaman'),
  ('Sumatera Barat','Kabupaten Agam'),
  ('Sumatera Barat','Kabupaten Lima Puluh Kota'),
  ('Sumatera Barat','Kabupaten Pasaman'),
  ('Sumatera Barat','Kabupaten Kepulauan Mentawai'),
  ('Sumatera Barat','Kabupaten Dharmasraya'),
  ('Sumatera Barat','Kabupaten Solok Selatan'),
  ('Sumatera Barat','Kabupaten Pasaman Barat'),
  ('Sumatera Barat','Kota Padang'),
  ('Sumatera Barat','Kota Solok'),
  ('Sumatera Barat','Kota Sawahlunto'),
  ('Sumatera Barat','Kota Padang Panjang'),
  ('Sumatera Barat','Kota Bukittinggi'),
  ('Sumatera Barat','Kota Payakumbuh'),
  ('Sumatera Barat','Kota Pariaman'),
  ('Riau','Kabupaten Kampar'),
  ('Riau','Kabupaten Indragiri Hulu'),
  ('Riau','Kabupaten Bengkalis'),
  ('Riau','Kabupaten Indragiri Hilir'),
  ('Riau','Kabupaten Pelalawan'),
  ('Riau','Kabupaten Rokan Hulu'),
  ('Riau','Kabupaten Rokan Hilir'),
  ('Riau','Kabupaten Siak'),
  ('Riau','Kabupaten Kuantan Singingi'),
  ('Riau','Kabupaten Kepulauan Meranti'),
  ('Riau','Kota Pekanbaru'),
  ('Riau','Kota Dumai'),
  ('Jambi','Kabupaten Kerinci'),
  ('Jambi','Kabupaten Merangin'),
  ('Jambi','Kabupaten Sarolangun'),
  ('Jambi','Kabupaten Batanghari'),
  ('Jambi','Kabupaten Muaro Jambi'),
  ('Jambi','Kabupaten Tanjung Jabung Barat'),
  ('Jambi','Kabupaten Tanjung Jabung Timur'),
  ('Jambi','Kabupaten Bungo'),
  ('Jambi','Kabupaten Tebo'),
  ('Jambi','Kota Jambi'),
  ('Jambi','Kota Sungai Penuh'),
  ('Sumatera Selatan','Kabupaten Ogan Komering Ulu'),
  ('Sumatera Selatan','Kabupaten Ogan Komering Ilir'),
  ('Sumatera Selatan','Kabupaten Muara Enim'),
  ('Sumatera Selatan','Kabupaten Lahat'),
  ('Sumatera Selatan','Kabupaten Musi Rawas'),
  ('Sumatera Selatan','Kabupaten Musi Banyuasin'),
  ('Sumatera Selatan','Kabupaten Banyuasin'),
  ('Sumatera Selatan','Kabupaten Ogan Komering Ulu Timur'),
  ('Sumatera Selatan','Kabupaten Ogan Komering Ulu Selatan'),
  ('Sumatera Selatan','Kabupaten Ogan Ilir'),
  ('Sumatera Selatan','Kabupaten Empat Lawang'),
  ('Sumatera Selatan','Kabupaten Penukal Abab Lematang Ilir'),
  ('Sumatera Selatan','Kabupaten Musi Rawas Utara'),
  ('Sumatera Selatan','Kota Palembang'),
  ('Sumatera Selatan','Kota Pagar Alam'),
  ('Sumatera Selatan','Kota Lubuk Linggau'),
  ('Sumatera Selatan','Kota Prabumulih'),
  ('Bengkulu','Kabupaten Bengkulu Selatan'),
  ('Bengkulu','Kabupaten Rejang Lebong'),
  ('Bengkulu','Kabupaten Bengkulu Utara'),
  ('Bengkulu','Kabupaten Kaur'),
  ('Bengkulu','Kabupaten Seluma'),
  ('Bengkulu','Kabupaten Mukomuko'),
  ('Bengkulu','Kabupaten Lebong'),
  ('Bengkulu','Kabupaten Kepahiang'),
  ('Bengkulu','Kabupaten Bengkulu Tengah'),
  ('Bengkulu','Kota Bengkulu'),
  ('Lampung','Kabupaten Lampung Selatan'),
  ('Lampung','Kabupaten Lampung Tengah'),
  ('Lampung','Kabupaten Lampung Utara'),
  ('Lampung','Kabupaten Lampung Barat'),
  ('Lampung','Kabupaten Tulang Bawang'),
  ('Lampung','Kabupaten Tanggamus'),
  ('Lampung','Kabupaten Lampung Timur'),
  ('Lampung','Kabupaten Way Kanan'),
  ('Lampung','Kabupaten Pesawaran'),
  ('Lampung','Kabupaten Pringsewu'),
  ('Lampung','Kabupaten Mesuji'),
  ('Lampung','Kabupaten Tulang Bawang Barat'),
  ('Lampung','Kabupaten Pesisir Barat'),
  ('Lampung','Kota Bandar Lampung'),
  ('Lampung','Kota Metro'),
  ('Kepulauan Bangka Belitung','Kabupaten Bangka'),
  ('Kepulauan Bangka Belitung','Kabupaten Belitung'),
  ('Kepulauan Bangka Belitung','Kabupaten Bangka Selatan'),
  ('Kepulauan Bangka Belitung','Kabupaten Bangka Tengah'),
  ('Kepulauan Bangka Belitung','Kabupaten Bangka Barat'),
  ('Kepulauan Bangka Belitung','Kabupaten Belitung Timur'),
  ('Kepulauan Bangka Belitung','Kota Pangkal Pinang'),
  ('Kepulauan Riau','Kabupaten Bintan'),
  ('Kepulauan Riau','Kabupaten Karimun'),
  ('Kepulauan Riau','Kabupaten Natuna'),
  ('Kepulauan Riau','Kabupaten Lingga'),
  ('Kepulauan Riau','Kabupaten Kepulauan Anambas'),
  ('Kepulauan Riau','Kota Batam'),
  ('Kepulauan Riau','Kota Tanjung Pinang'),
  ('Daerah Khusus Ibukota Jakarta','Kabupaten Administrasi Kepulauan Seribu'),
  ('Daerah Khusus Ibukota Jakarta','Kota Administrasi Jakarta Pusat'),
  ('Daerah Khusus Ibukota Jakarta','Kota Administrasi Jakarta Utara'),
  ('Daerah Khusus Ibukota Jakarta','Kota Administrasi Jakarta Barat'),
  ('Daerah Khusus Ibukota Jakarta','Kota Administrasi Jakarta Selatan'),
  ('Daerah Khusus Ibukota Jakarta','Kota Administrasi Jakarta Timur'),
  ('Jawa Barat','Kabupaten Bogor'),
  ('Jawa Barat','Kabupaten Sukabumi'),
  ('Jawa Barat','Kabupaten Cianjur'),
  ('Jawa Barat','Kabupaten Bandung'),
  ('Jawa Barat','Kabupaten Garut'),
  ('Jawa Barat','Kabupaten Tasikmalaya'),
  ('Jawa Barat','Kabupaten Ciamis'),
  ('Jawa Barat','Kabupaten Kuningan'),
  ('Jawa Barat','Kabupaten Cirebon'),
  ('Jawa Barat','Kabupaten Majalengka'),
  ('Jawa Barat','Kabupaten Sumedang'),
  ('Jawa Barat','Kabupaten Indramayu'),
  ('Jawa Barat','Kabupaten Subang'),
  ('Jawa Barat','Kabupaten Purwakarta'),
  ('Jawa Barat','Kabupaten Karawang'),
  ('Jawa Barat','Kabupaten Bekasi'),
  ('Jawa Barat','Kabupaten Bandung Barat'),
  ('Jawa Barat','Kabupaten Pangandaran'),
  ('Jawa Barat','Kota Bogor'),
  ('Jawa Barat','Kota Sukabumi'),
  ('Jawa Barat','Kota Bandung'),
  ('Jawa Barat','Kota Cirebon'),
  ('Jawa Barat','Kota Bekasi'),
  ('Jawa Barat','Kota Depok'),
  ('Jawa Barat','Kota Cimahi'),
  ('Jawa Barat','Kota Tasikmalaya'),
  ('Jawa Barat','Kota Banjar'),
  ('Jawa Tengah','Kabupaten Cilacap'),
  ('Jawa Tengah','Kabupaten Banyumas'),
  ('Jawa Tengah','Kabupaten Purbalingga'),
  ('Jawa Tengah','Kabupaten Banjarnegara'),
  ('Jawa Tengah','Kabupaten Kebumen'),
  ('Jawa Tengah','Kabupaten Purworejo'),
  ('Jawa Tengah','Kabupaten Wonosobo'),
  ('Jawa Tengah','Kabupaten Magelang'),
  ('Jawa Tengah','Kabupaten Boyolali'),
  ('Jawa Tengah','Kabupaten Klaten'),
  ('Jawa Tengah','Kabupaten Sukoharjo'),
  ('Jawa Tengah','Kabupaten Wonogiri'),
  ('Jawa Tengah','Kabupaten Karanganyar'),
  ('Jawa Tengah','Kabupaten Sragen'),
  ('Jawa Tengah','Kabupaten Grobogan'),
  ('Jawa Tengah','Kabupaten Blora'),
  ('Jawa Tengah','Kabupaten Rembang'),
  ('Jawa Tengah','Kabupaten Pati'),
  ('Jawa Tengah','Kabupaten Kudus'),
  ('Jawa Tengah','Kabupaten Jepara'),
  ('Jawa Tengah','Kabupaten Demak'),
  ('Jawa Tengah','Kabupaten Semarang'),
  ('Jawa Tengah','Kabupaten Temanggung'),
  ('Jawa Tengah','Kabupaten Kendal'),
  ('Jawa Tengah','Kabupaten Batang'),
  ('Jawa Tengah','Kabupaten Pekalongan'),
  ('Jawa Tengah','Kabupaten Pemalang'),
  ('Jawa Tengah','Kabupaten Tegal'),
  ('Jawa Tengah','Kabupaten Brebes'),
  ('Jawa Tengah','Kota Magelang'),
  ('Jawa Tengah','Kota Surakarta'),
  ('Jawa Tengah','Kota Salatiga'),
  ('Jawa Tengah','Kota Semarang'),
  ('Jawa Tengah','Kota Pekalongan'),
  ('Jawa Tengah','Kota Tegal'),
  ('Daerah Istimewa Yogyakarta','Kabupaten Kulon Progo'),
  ('Daerah Istimewa Yogyakarta','Kabupaten Bantul'),
  ('Daerah Istimewa Yogyakarta','Kabupaten Gunungkidul'),
  ('Daerah Istimewa Yogyakarta','Kabupaten Sleman'),
  ('Daerah Istimewa Yogyakarta','Kota Yogyakarta'),
  ('Jawa Timur','Kabupaten Pacitan'),
  ('Jawa Timur','Kabupaten Ponorogo'),
  ('Jawa Timur','Kabupaten Trenggalek'),
  ('Jawa Timur','Kabupaten Tulungagung'),
  ('Jawa Timur','Kabupaten Blitar'),
  ('Jawa Timur','Kabupaten Kediri'),
  ('Jawa Timur','Kabupaten Malang'),
  ('Jawa Timur','Kabupaten Lumajang'),
  ('Jawa Timur','Kabupaten Jember'),
  ('Jawa Timur','Kabupaten Banyuwangi'),
  ('Jawa Timur','Kabupaten Bondowoso'),
  ('Jawa Timur','Kabupaten Situbondo'),
  ('Jawa Timur','Kabupaten Probolinggo'),
  ('Jawa Timur','Kabupaten Pasuruan'),
  ('Jawa Timur','Kabupaten Sidoarjo'),
  ('Jawa Timur','Kabupaten Mojokerto'),
  ('Jawa Timur','Kabupaten Jombang'),
  ('Jawa Timur','Kabupaten Nganjuk'),
  ('Jawa Timur','Kabupaten Madiun'),
  ('Jawa Timur','Kabupaten Magetan'),
  ('Jawa Timur','Kabupaten Ngawi'),
  ('Jawa Timur','Kabupaten Bojonegoro'),
  ('Jawa Timur','Kabupaten Tuban'),
  ('Jawa Timur','Kabupaten Lamongan'),
  ('Jawa Timur','Kabupaten Gresik'),
  ('Jawa Timur','Kabupaten Bangkalan'),
  ('Jawa Timur','Kabupaten Sampang'),
  ('Jawa Timur','Kabupaten Pamekasan'),
  ('Jawa Timur','Kabupaten Sumenep'),
  ('Jawa Timur','Kota Kediri'),
  ('Jawa Timur','Kota Blitar'),
  ('Jawa Timur','Kota Malang'),
  ('Jawa Timur','Kota Probolinggo'),
  ('Jawa Timur','Kota Pasuruan'),
  ('Jawa Timur','Kota Mojokerto'),
  ('Jawa Timur','Kota Madiun'),
  ('Jawa Timur','Kota Surabaya'),
  ('Jawa Timur','Kota Batu'),
  ('Banten','Kabupaten Pandeglang'),
  ('Banten','Kabupaten Lebak'),
  ('Banten','Kabupaten Tangerang'),
  ('Banten','Kabupaten Serang'),
  ('Banten','Kota Tangerang'),
  ('Banten','Kota Cilegon'),
  ('Banten','Kota Serang'),
  ('Banten','Kota Tangerang Selatan'),
  ('Bali','Kabupaten Jembrana'),
  ('Bali','Kabupaten Tabanan'),
  ('Bali','Kabupaten Badung'),
  ('Bali','Kabupaten Gianyar'),
  ('Bali','Kabupaten Klungkung'),
  ('Bali','Kabupaten Bangli'),
  ('Bali','Kabupaten Karangasem'),
  ('Bali','Kabupaten Buleleng'),
  ('Bali','Kota Denpasar'),
  ('Nusa Tenggara Barat','Kabupaten Lombok Barat'),
  ('Nusa Tenggara Barat','Kabupaten Lombok Tengah'),
  ('Nusa Tenggara Barat','Kabupaten Lombok Timur'),
  ('Nusa Tenggara Barat','Kabupaten Sumbawa'),
  ('Nusa Tenggara Barat','Kabupaten Dompu'),
  ('Nusa Tenggara Barat','Kabupaten Bima'),
  ('Nusa Tenggara Barat','Kabupaten Sumbawa Barat'),
  ('Nusa Tenggara Barat','Kabupaten Lombok Utara'),
  ('Nusa Tenggara Barat','Kota Mataram'),
  ('Nusa Tenggara Barat','Kota Bima'),
  ('Nusa Tenggara Timur','Kabupaten Kupang'),
  ('Nusa Tenggara Timur','Kabupaten Timor Tengah Selatan'),
  ('Nusa Tenggara Timur','Kabupaten Timor Tengah Utara'),
  ('Nusa Tenggara Timur','Kabupaten Belu'),
  ('Nusa Tenggara Timur','Kabupaten Alor'),
  ('Nusa Tenggara Timur','Kabupaten Flores Timur'),
  ('Nusa Tenggara Timur','Kabupaten Sikka'),
  ('Nusa Tenggara Timur','Kabupaten Ende'),
  ('Nusa Tenggara Timur','Kabupaten Ngada'),
  ('Nusa Tenggara Timur','Kabupaten Manggarai'),
  ('Nusa Tenggara Timur','Kabupaten Sumba Timur'),
  ('Nusa Tenggara Timur','Kabupaten Sumba Barat'),
  ('Nusa Tenggara Timur','Kabupaten Lembata'),
  ('Nusa Tenggara Timur','Kabupaten Rote Ndao'),
  ('Nusa Tenggara Timur','Kabupaten Manggarai Barat'),
  ('Nusa Tenggara Timur','Kabupaten Nagekeo'),
  ('Nusa Tenggara Timur','Kabupaten Sumba Tengah'),
  ('Nusa Tenggara Timur','Kabupaten Sumba Barat Daya'),
  ('Nusa Tenggara Timur','Kabupaten Manggarai Timur'),
  ('Nusa Tenggara Timur','Kabupaten Sabu Raijua'),
  ('Nusa Tenggara Timur','Kabupaten Malaka'),
  ('Nusa Tenggara Timur','Kota Kupang'),
  ('Kalimantan Barat','Kabupaten Sambas'),
  ('Kalimantan Barat','Kabupaten Mempawah'),
  ('Kalimantan Barat','Kabupaten Sanggau'),
  ('Kalimantan Barat','Kabupaten Ketapang'),
  ('Kalimantan Barat','Kabupaten Sintang'),
  ('Kalimantan Barat','Kabupaten Kapuas Hulu'),
  ('Kalimantan Barat','Kabupaten Bengkayang'),
  ('Kalimantan Barat','Kabupaten Landak'),
  ('Kalimantan Barat','Kabupaten Sekadau'),
  ('Kalimantan Barat','Kabupaten Melawi'),
  ('Kalimantan Barat','Kabupaten Kayong Utara'),
  ('Kalimantan Barat','Kabupaten Kubu Raya'),
  ('Kalimantan Barat','Kota Pontianak'),
  ('Kalimantan Barat','Kota Singkawang'),
  ('Kalimantan Tengah','Kabupaten Kotawaringin Barat'),
  ('Kalimantan Tengah','Kabupaten Kotawaringin Timur'),
  ('Kalimantan Tengah','Kabupaten Kapuas'),
  ('Kalimantan Tengah','Kabupaten Barito Selatan'),
  ('Kalimantan Tengah','Kabupaten Barito Utara'),
  ('Kalimantan Tengah','Kabupaten Katingan'),
  ('Kalimantan Tengah','Kabupaten Seruyan'),
  ('Kalimantan Tengah','Kabupaten Sukamara'),
  ('Kalimantan Tengah','Kabupaten Lamandau'),
  ('Kalimantan Tengah','Kabupaten Gunung Mas'),
  ('Kalimantan Tengah','Kabupaten Pulang Pisau'),
  ('Kalimantan Tengah','Kabupaten Murung Raya'),
  ('Kalimantan Tengah','Kabupaten Barito Timur'),
  ('Kalimantan Tengah','Kota Palangkaraya'),
  ('Kalimantan Selatan','Kabupaten Tanah Laut'),
  ('Kalimantan Selatan','Kabupaten Kotabaru'),
  ('Kalimantan Selatan','Kabupaten Banjar'),
  ('Kalimantan Selatan','Kabupaten Barito Kuala'),
  ('Kalimantan Selatan','Kabupaten Tapin'),
  ('Kalimantan Selatan','Kabupaten Hulu Sungai Selatan'),
  ('Kalimantan Selatan','Kabupaten Hulu Sungai Tengah'),
  ('Kalimantan Selatan','Kabupaten Hulu Sungai Utara'),
  ('Kalimantan Selatan','Kabupaten Tabalong'),
  ('Kalimantan Selatan','Kabupaten Tanah Bumbu'),
  ('Kalimantan Selatan','Kabupaten Balangan'),
  ('Kalimantan Selatan','Kota Banjarmasin'),
  ('Kalimantan Selatan','Kota Banjarbaru'),
  ('Kalimantan Timur','Kabupaten Paser'),
  ('Kalimantan Timur','Kabupaten Kutai Kartanegara'),
  ('Kalimantan Timur','Kabupaten Berau'),
  ('Kalimantan Timur','Kabupaten Kutai Barat'),
  ('Kalimantan Timur','Kabupaten Kutai Timur'),
  ('Kalimantan Timur','Kabupaten Penajam Paser Utara'),
  ('Kalimantan Timur','Kabupaten Mahakam Ulu'),
  ('Kalimantan Timur','Kota Balikpapan'),
  ('Kalimantan Timur','Kota Samarinda'),
  ('Kalimantan Timur','Kota Bontang'),
  ('Kalimantan Utara','Kabupaten Bulungan'),
  ('Kalimantan Utara','Kabupaten Malinau'),
  ('Kalimantan Utara','Kabupaten Nunukan'),
  ('Kalimantan Utara','Kabupaten Tana Tidung'),
  ('Kalimantan Utara','Kota Tarakan'),
  ('Sulawesi Utara','Kabupaten Bolaang Mongondow'),
  ('Sulawesi Utara','Kabupaten Minahasa'),
  ('Sulawesi Utara','Kabupaten Kepulauan Sangihe'),
  ('Sulawesi Utara','Kabupaten Kepulauan Talaud'),
  ('Sulawesi Utara','Kabupaten Minahasa Selatan'),
  ('Sulawesi Utara','Kabupaten Minahasa Utara'),
  ('Sulawesi Utara','Kabupaten Minahasa Tenggara'),
  ('Sulawesi Utara','Kabupaten Bolaang Mongondow Utara'),
  ('Sulawesi Utara','Kabupaten Kep. Siau Tagulandang Biaro'),
  ('Sulawesi Utara','Kabupaten Bolaang Mongondow Timur'),
  ('Sulawesi Utara','Kabupaten Bolaang Mongondow Selatan'),
  ('Sulawesi Utara','Kota Manado'),
  ('Sulawesi Utara','Kota Bitung'),
  ('Sulawesi Utara','Kota Tomohon'),
  ('Sulawesi Utara','Kota Kotamobagu'),
  ('Sulawesi Tengah','Kabupaten Banggai'),
  ('Sulawesi Tengah','Kabupaten Poso'),
  ('Sulawesi Tengah','Kabupaten Donggala'),
  ('Sulawesi Tengah','Kabupaten Toli-Toli'),
  ('Sulawesi Tengah','Kabupaten Buol'),
  ('Sulawesi Tengah','Kabupaten Morowali'),
  ('Sulawesi Tengah','Kabupaten Banggai Kepulauan'),
  ('Sulawesi Tengah','Kabupaten Parigi Moutong'),
  ('Sulawesi Tengah','Kabupaten Tojo Una Una'),
  ('Sulawesi Tengah','Kabupaten Sigi'),
  ('Sulawesi Tengah','Kabupaten Banggai Laut'),
  ('Sulawesi Tengah','Kabupaten Morowali Utara'),
  ('Sulawesi Tengah','Kota Palu'),
  ('Sulawesi Selatan','Kabupaten Kepulauan Selayar'),
  ('Sulawesi Selatan','Kabupaten Bulukumba'),
  ('Sulawesi Selatan','Kabupaten Bantaeng'),
  ('Sulawesi Selatan','Kabupaten Jeneponto'),
  ('Sulawesi Selatan','Kabupaten Takalar'),
  ('Sulawesi Selatan','Kabupaten Gowa'),
  ('Sulawesi Selatan','Kabupaten Sinjai'),
  ('Sulawesi Selatan','Kabupaten Bone'),
  ('Sulawesi Selatan','Kabupaten Maros'),
  ('Sulawesi Selatan','Kabupaten Pangkajene dan Kepulauan'),
  ('Sulawesi Selatan','Kabupaten Barru'),
  ('Sulawesi Selatan','Kabupaten Soppeng'),
  ('Sulawesi Selatan','Kabupaten Wajo'),
  ('Sulawesi Selatan','Kabupaten Sidenreng Rappang'),
  ('Sulawesi Selatan','Kabupaten Pinrang'),
  ('Sulawesi Selatan','Kabupaten Enrekang'),
  ('Sulawesi Selatan','Kabupaten Luwu'),
  ('Sulawesi Selatan','Kabupaten Tana Toraja'),
  ('Sulawesi Selatan','Kabupaten Luwu Utara'),
  ('Sulawesi Selatan','Kabupaten Luwu Timur'),
  ('Sulawesi Selatan','Kabupaten Toraja Utara'),
  ('Sulawesi Selatan','Kota Makassar'),
  ('Sulawesi Selatan','Kota Parepare'),
  ('Sulawesi Selatan','Kota Palopo'),
  ('Sulawesi Tenggara','Kabupaten Kolaka'),
  ('Sulawesi Tenggara','Kabupaten Konawe'),
  ('Sulawesi Tenggara','Kabupaten Muna'),
  ('Sulawesi Tenggara','Kabupaten Buton'),
  ('Sulawesi Tenggara','Kabupaten Konawe Selatan'),
  ('Sulawesi Tenggara','Kabupaten Bombana'),
  ('Sulawesi Tenggara','Kabupaten Wakatobi'),
  ('Sulawesi Tenggara','Kabupaten Kolaka Utara'),
  ('Sulawesi Tenggara','Kabupaten Konawe Utara'),
  ('Sulawesi Tenggara','Kabupaten Buton Utara'),
  ('Sulawesi Tenggara','Kabupaten Kolaka Timur'),
  ('Sulawesi Tenggara','Kabupaten Konawe Kepulauan'),
  ('Sulawesi Tenggara','Kabupaten Muna Barat'),
  ('Sulawesi Tenggara','Kabupaten Buton Tengah'),
  ('Sulawesi Tenggara','Kabupaten Buton Selatan'),
  ('Sulawesi Tenggara','Kota Kendari'),
  ('Sulawesi Tenggara','Kota Bau Bau'),
  ('Gorontalo','Kabupaten Gorontalo'),
  ('Gorontalo','Kabupaten Boalemo'),
  ('Gorontalo','Kabupaten Bone Bolango'),
  ('Gorontalo','Kabupaten Pohuwato'),
  ('Gorontalo','Kabupaten Gorontalo Utara'),
  ('Gorontalo','Kota Gorontalo'),
  ('Sulawesi Barat','Kabupaten Pasangkayu'),
  ('Sulawesi Barat','Kabupaten Mamuju'),
  ('Sulawesi Barat','Kabupaten Mamasa'),
  ('Sulawesi Barat','Kabupaten Polewali Mandar'),
  ('Sulawesi Barat','Kabupaten Majene'),
  ('Sulawesi Barat','Kabupaten Mamuju Tengah'),
  ('Maluku','Kabupaten Maluku Tengah'),
  ('Maluku','Kabupaten Maluku Tenggara'),
  ('Maluku','Kabupaten Kepulauan Tanimbar'),
  ('Maluku','Kabupaten Buru'),
  ('Maluku','Kabupaten Seram Bagian Timur'),
  ('Maluku','Kabupaten Seram Bagian Barat'),
  ('Maluku','Kabupaten Kepulauan Aru'),
  ('Maluku','Kabupaten Maluku Barat Daya'),
  ('Maluku','Kabupaten Buru Selatan'),
  ('Maluku','Kota Ambon'),
  ('Maluku','Kota Tual'),
  ('Maluku Utara','Kabupaten Halmahera Barat'),
  ('Maluku Utara','Kabupaten Halmahera Tengah'),
  ('Maluku Utara','Kabupaten Halmahera Utara'),
  ('Maluku Utara','Kabupaten Halmahera Selatan'),
  ('Maluku Utara','Kabupaten Kepulauan Sula'),
  ('Maluku Utara','Kabupaten Halmahera Timur'),
  ('Maluku Utara','Kabupaten Pulau Morotai'),
  ('Maluku Utara','Kabupaten Pulau Taliabu'),
  ('Maluku Utara','Kota Ternate'),
  ('Maluku Utara','Kota Tidore Kepulauan'),
  ('Papua','Kabupaten Jayapura'),
  ('Papua','Kabupaten Kepulauan Yapen'),
  ('Papua','Kabupaten Biak Numfor'),
  ('Papua','Kabupaten Sarmi'),
  ('Papua','Kabupaten Keerom'),
  ('Papua','Kabupaten Waropen'),
  ('Papua','Kabupaten Supiori'),
  ('Papua','Kabupaten Mamberamo Raya'),
  ('Papua','Kota Jayapura'),
  ('Papua Barat','Kabupaten Manokwari'),
  ('Papua Barat','Kabupaten Fak Fak'),
  ('Papua Barat','Kabupaten Teluk Bintuni'),
  ('Papua Barat','Kabupaten Teluk Wondama'),
  ('Papua Barat','Kabupaten Kaimana'),
  ('Papua Barat','Kabupaten Manokwari Selatan'),
  ('Papua Barat','Kabupaten Pegunungan Arfak'),
  ('Papua Selatan','Kabupaten Merauke'),
  ('Papua Selatan','Kabupaten Boven Digoel'),
  ('Papua Selatan','Kabupaten Mappi'),
  ('Papua Selatan','Kabupaten Asmat'),
  ('Papua Tengah','Kabupaten Nabire'),
  ('Papua Tengah','Kabupaten Puncak Jaya'),
  ('Papua Tengah','Kabupaten Paniai'),
  ('Papua Tengah','Kabupaten Mimika'),
  ('Papua Tengah','Kabupaten Puncak'),
  ('Papua Tengah','Kabupaten Dogiyai'),
  ('Papua Tengah','Kabupaten Intan Jaya'),
  ('Papua Tengah','Kabupaten Deiyai'),
  ('Papua Pegunungan','Kabupaten Jayawijaya'),
  ('Papua Pegunungan','Kabupaten Pegunungan Bintang'),
  ('Papua Pegunungan','Kabupaten Yahukimo'),
  ('Papua Pegunungan','Kabupaten Tolikara'),
  ('Papua Pegunungan','Kabupaten Mamberamo Tengah'),
  ('Papua Pegunungan','Kabupaten Yalimo'),
  ('Papua Pegunungan','Kabupaten Lanny Jaya'),
  ('Papua Pegunungan','Kabupaten Nduga'),
  ('Papua Barat Daya','Kabupaten Sorong'),
  ('Papua Barat Daya','Kabupaten Sorong Selatan'),
  ('Papua Barat Daya','Kabupaten Raja Ampat'),
  ('Papua Barat Daya','Kabupaten Tambrauw'),
  ('Papua Barat Daya','Kabupaten Maybrat'),
  ('Papua Barat Daya','Kota Sorong');

-- Bersihkan data lama yang sebelumnya ikut disimpan pada riwayat dan pengajuan.
update hrd.pengajuan_data set data=data-'kk' where data ? 'kk';
update hrd.karyawan_riwayat set sebelum=sebelum-'kk', sesudah=sesudah-'kk'
where sebelum ? 'kk' or sesudah ? 'kk';
alter table hrd.karyawan_rahasia drop column kk;

create function public.hrd_nama_pendaftar(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not hrd.pendaftar(auth.uid()) then raise exception using errcode='42501', message='AKSES_DITOLAK'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap) order by k.nama_lengkap,k.id)
    from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id and o.aktif
    where k.outlet_id=data->>'outlet_id' and k.akun_id is null and not hrd.gmail(k.email) and k.tampil_di_web
      and (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)), '[]');
end $$;
revoke all on function public.hrd_nama_pendaftar(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_nama_pendaftar(jsonb) to authenticated;

create function public.hrd_gmail_pendaftar() returns text
language sql stable security definer set search_path='' as $$
  select left(split_part(alamat_pendaftar,'@',1),3)||'•••'||chr(64)||'gmail.com'
  from public.profil where id=auth.uid() and hrd.pendaftar(auth.uid())
$$;
revoke all on function public.hrd_gmail_pendaftar() from public,anon,authenticated;
grant execute on function public.hrd_gmail_pendaftar() to authenticated;

create function hrd.validasi_nik(nilai text, karyawan text) returns void
language plpgsql set search_path='' as $$
begin
  if nilai is null or nilai !~ '^[0-9]{16}$' then
    raise exception using errcode='P15E1', message='NIK harus tepat 16 angka.', detail='nik';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('hrd.nik:'||nilai,0));
  if exists(select from hrd.karyawan_rahasia r where r.nik=nilai and r.karyawan_id is distinct from karyawan) then
    raise exception using errcode='P15E1', message='NIK sudah dipakai karyawan lain.', detail='nik';
  end if;
end $$;
revoke all on function hrd.validasi_nik(text,text) from public,anon,authenticated;

create function hrd.validasi_pengajuan(isi jsonb, k hrd.karyawan) returns void
language plpgsql set search_path='' as $$
declare
  kolom record;
  tanggal date;
  hari date := (now() at time zone 'Asia/Jakarta')::date;
  provinsi_pilih text := coalesce(isi->>'provinsi',k.provinsi);
  kota_pilih text := coalesce(isi->>'kota',k.kota);
begin
  if isi ? 'nik' then perform hrd.validasi_nik(isi->>'nik',k.id); end if;
  for kolom in select * from (values
    ('telepon','^08[0-9]{8,11}$','Nomor HP harus diawali 08 dan berisi 10–13 angka.'),
    ('kode_pos','^[0-9]{5}$','Kode pos harus tepat 5 angka.'),
    ('tempat_lahir','^[[:alpha:] .-]+$','Tempat lahir hanya boleh berisi huruf, spasi, titik, dan tanda hubung.'),
    ('ukuran_seragam','^(S|M|L|XL|XXL)$','Pilih ukuran seragam S, M, L, XL, atau XXL.'),
    ('jenis_kelamin','^(Laki-laki|Perempuan)$','Pilih jenis kelamin.')
  ) aturan(kunci,pola,pesan)
  loop
    if isi ? kolom.kunci and not coalesce((isi->>kolom.kunci) ~ kolom.pola,false) then
      raise exception using errcode='P15E1',message=kolom.pesan,detail=kolom.kunci;
    end if;
  end loop;
  if isi ? 'tempat_lahir' and not (isi->>'tempat_lahir' ~ '[[:alpha:]]') then
    raise exception using errcode='P15E1',message='Tempat lahir harus berisi huruf.',detail='tempat_lahir';
  end if;
  if isi ? 'alamat' and length(isi->>'alamat')<10 then
    raise exception using errcode='P15E1',message='Alamat minimal 10 karakter.',detail='alamat';
  end if;
  if isi ? 'provinsi' and not exists(select from hrd.wilayah w where w.provinsi=provinsi_pilih) then
    raise exception using errcode='P15E1',message='Pilih provinsi dari daftar.',detail='provinsi';
  end if;
  if (isi ? 'provinsi' or isi ? 'kota') and not exists (
    select from hrd.wilayah w where w.provinsi=provinsi_pilih and w.kota=kota_pilih
  ) then raise exception using errcode='P15E1',message='Pilih kota/kabupaten yang sesuai dengan provinsi.',detail='kota'; end if;
  for kolom in select * from (values ('tanggal_lahir','Umur harus 17–60 tahun.'),
    ('tanggal_tercatat','Tanggal bergabung maksimal 30 hari ke depan.')) aturan(kunci,pesan)
  loop
    if not isi ? kolom.kunci then continue; end if;
    begin
      if not (isi->>kolom.kunci ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') then raise invalid_datetime_format; end if;
      tanggal := (isi->>kolom.kunci)::date;
    exception when datetime_field_overflow or invalid_datetime_format then
      raise exception using errcode='P15E1',message=kolom.pesan,detail=kolom.kunci;
    end;
    if (kolom.kunci='tanggal_tercatat' and tanggal>hari+30)
      or (kolom.kunci='tanggal_lahir' and extract(year from age(hari,tanggal)) not between 17 and 60) then
      raise exception using errcode='P15E1',message=kolom.pesan,detail=kolom.kunci;
    end if;
  end loop;
end $$;
revoke all on function hrd.validasi_pengajuan(jsonb,hrd.karyawan) from public,anon,authenticated;


create or replace function hrd.saring_data(data jsonb, jenis text) returns jsonb
language sql immutable set search_path='' as $$
  select coalesce(jsonb_object_agg(e.key,e.value),'{}') from jsonb_each(data) e
  where e.key=any(case when jenis='hubungkan_akun' then array['nama_lengkap']
    else array['nama_lengkap','nama_panggilan','tempat_lahir','tanggal_lahir','alamat','provinsi','kota','kode_pos',
      'jenis_kelamin','ukuran_seragam','telepon','jenis_rekening','bank','nama_pemilik_rekening','nik','nomor_rekening',
      'shopeepay','gopay','ovo','foto','foto_ktp'] ||
      case when jenis='daftar_baru' then array['jabatan','tanggal_tercatat'] else array[]::text[] end end)
$$;

create or replace function hrd.simpan_isi(id_karyawan text, data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  awal hrd.karyawan;
  akhir hrd.karyawan;
  rahasia hrd.karyawan_rahasia;
begin
  select * into strict awal from hrd.karyawan where id=id_karyawan for update;
  akhir := jsonb_populate_record(awal,data);
  update hrd.karyawan set nama_lengkap=btrim(akhir.nama_lengkap), nama_panggilan=akhir.nama_panggilan,
    tempat_lahir=akhir.tempat_lahir, tanggal_lahir=akhir.tanggal_lahir, alamat=akhir.alamat, provinsi=akhir.provinsi,
    kota=akhir.kota, kode_pos=akhir.kode_pos, jenis_kelamin=akhir.jenis_kelamin, ukuran_seragam=akhir.ukuran_seragam,
    telepon=akhir.telepon, jenis_rekening=akhir.jenis_rekening, bank=akhir.bank, nama_pemilik_rekening=akhir.nama_pemilik_rekening, foto=akhir.foto
    where id=id_karyawan;
  if data ?| array['nik','nomor_rekening','shopeepay','gopay','ovo','foto_ktp'] then
    insert into hrd.karyawan_rahasia(karyawan_id) values(id_karyawan) on conflict do nothing;
    select (jsonb_populate_record(r,data)).* into rahasia from hrd.karyawan_rahasia r where karyawan_id=id_karyawan;
    update hrd.karyawan_rahasia set nik=rahasia.nik,nomor_rekening=rahasia.nomor_rekening,
      shopeepay=rahasia.shopeepay,gopay=rahasia.gopay,ovo=rahasia.ovo,foto_ktp=rahasia.foto_ktp where karyawan_id=id_karyawan;
  end if;
end $$;

create or replace function hrd.rahasia_ringkas(data hrd.karyawan_rahasia) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('nik', hrd.masker(data.nik),
    'nomor_rekening', hrd.masker(data.nomor_rekening), 'shopeepay', hrd.masker(data.shopeepay),
    'gopay', hrd.masker(data.gopay), 'ovo', hrd.masker(data.ovo), 'ada_foto_ktp', data.foto_ktp is not null)
$$;

create or replace function hrd.langkah_onboarding(karyawan text)
returns table (langkah smallint, mulai timestamptz, selesai timestamptz, tuntas boolean, dibaca integer, total integer)
language sql stable set search_path = '' as $$
  with panduan as (
    select d.kategori, c.versi_id, c.dikonfirmasi
    from hrd.panduan_karyawan(karyawan) d
    left join hrd.dokumen_konfirmasi c on c.karyawan_id = karyawan and c.versi_id = d.versi_konfirmasi_id
    where d.ikut_onboarding and d.kategori in ('Peraturan SN','SOP Outlet','SOP CK')
  ), bacaan as (
    select (case when kategori = 'Peraturan SN' then 2 else 3 end)::smallint as langkah,
      count(*)::integer as total, count(versi_id)::integer as dibaca, max(dikonfirmasi) as terakhir
      from panduan group by 1
  ), progres as (
    select l.langkah, l.mulai, case
      when l.langkah = 1 and nullif(btrim(k.nama_lengkap),'') is not null
        and k.tempat_lahir is not null and k.tanggal_lahir is not null and nullif(btrim(k.alamat),'') is not null
        and k.jenis_kelamin is not null and k.ukuran_seragam is not null
        and nullif(btrim(r.nik),'') is not null then l.mulai
      when l.langkah in (2,3) then case when b.total = b.dibaca then b.terakhir end
      when l.langkah = 4 then s.ditandatangani
      else l.selesai end as selesai, b.dibaca, b.total
    from hrd.onboarding_langkah l join hrd.karyawan k on k.id = l.karyawan_id
    left join hrd.karyawan_rahasia r on r.karyawan_id = l.karyawan_id
    left join bacaan b on b.langkah = l.langkah
    left join hrd.spk s on s.karyawan_id = l.karyawan_id
    where l.karyawan_id = karyawan
  )
  select p.langkah,p.mulai,p.selesai,p.selesai is not null,p.dibaca,p.total from progres p order by p.langkah
$$;

create or replace function hrd.periksa_isian_pengajuan(isi jsonb, jenis text, outlet text) returns void
language plpgsql immutable set search_path='' as $$
declare
  kolom record;
  jenis_berubah boolean := jenis='perubahan' and isi ? 'jenis_rekening';
begin
  if jenis='daftar_baru' and coalesce(outlet !~ '[^[:space:]]',true) then
    raise exception using errcode='P15D1',message='Pilih outlet.';
  end if;
  for kolom in select * from (values
    ('jabatan','jabatan'), ('nama_lengkap','nama lengkap'), ('nama_panggilan','nama panggilan'),
    ('tempat_lahir','tempat lahir'), ('tanggal_lahir','tanggal lahir'), ('alamat','alamat'),
    ('provinsi','provinsi'), ('kota','kota/kabupaten'), ('kode_pos','kode pos'), ('jenis_kelamin','jenis kelamin'),
    ('ukuran_seragam','ukuran seragam'), ('telepon','nomor HP'), ('nik','NIK'), ('tanggal_tercatat','tanggal bergabung'),
    ('jenis_rekening','jenis rekening'), ('bank','nama bank atau e-wallet'),
    ('nomor_rekening','nomor rekening atau e-wallet'), ('nama_pemilik_rekening','nama pemilik rekening'),
    ('foto','foto karyawan'), ('foto_ktp','foto KTP')
  ) daftar(kunci,label)
  loop
    if (jenis='daftar_baru' or isi ? kolom.kunci or
        (jenis_berubah and kolom.kunci in ('bank','nomor_rekening','nama_pemilik_rekening')))
      and (jsonb_typeof(isi->kolom.kunci) is distinct from 'string'
        or not (isi->>kolom.kunci ~ '[^[:space:]]')) then
      raise exception using errcode='P15D1',message='Lengkapi ' || kolom.label || '.';
    end if;
  end loop;
  if isi ? 'jenis_rekening' and isi->>'jenis_rekening' not in ('bank','e-wallet') then
    raise exception using errcode='P15D1',message='Pilih jenis rekening Bank atau E-wallet.';
  end if;
end $$;

create or replace function public.hrd_ajukan_data(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  jenis text := data->>'jenis';
  isi jsonb;
  uid uuid := auth.uid();
  k hrd.karyawan;
  outlet text;
  hasil uuid;
  target text;
begin
  if jenis in ('daftar_baru','hubungkan_akun') and hrd.pendaftar(uid) then
    outlet := data->>'outlet_id';
  elsif jenis='perubahan' and public.peran_saya()='crew' then
    select * into strict k from hrd.karyawan where akun_id=uid;
    outlet := k.outlet_id;
  else raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if jsonb_typeof(data->'isi') is distinct from 'object' or length((data->'isi')::text)>25000 then
    raise exception 'Data pengajuan belum valid.';
  end if;
  isi := hrd.saring_data(data->'isi',jenis);
  if jenis='hubungkan_akun' then
    target := data->>'karyawan_id';
    select jsonb_build_object('nama_lengkap',calon->>'nama') into isi
    from jsonb_array_elements(public.hrd_nama_pendaftar(jsonb_build_object('outlet_id',outlet))) calon
    where calon->>'id'=target;
    if isi is null then raise exception 'Pilih nama yang tersedia di outlet.'; end if;
  end if;
  if jenis in ('daftar_baru','perubahan') then
    select coalesce(jsonb_object_agg(key,case when jsonb_typeof(value)='string' then
      to_jsonb(regexp_replace(value#>>'{}','^[[:space:]]+|[[:space:]]+$','','g')) else value end),'{}')
      into isi from jsonb_each(isi);
    if jsonb_typeof(isi->'telepon')='string' then
      isi := jsonb_set(isi,'{telepon}',to_jsonb(regexp_replace(isi->>'telepon','^[+]?628','08')));
    end if;
    perform hrd.periksa_isian_pengajuan(isi, jenis, outlet);
    perform hrd.validasi_pengajuan(isi,k);
  end if;
  if jenis<>'perubahan' and not exists(select from hrd.outlet o where o.id=outlet and o.aktif) then
    raise exception 'Pilih outlet.';
  end if;
  if isi='{}' or ((jenis<>'perubahan' or isi ? 'nama_lengkap') and
    coalesce(length(btrim(isi->>'nama_lengkap')),0) not between 1 and 120) then raise exception 'Isi nama lengkap.'; end if;
  if jenis='daftar_baru' and not coalesce(isi->>'jabatan' in ('Staff','SPV','Wakil SPV','Kasir'),false) then
    raise exception using errcode='P15D1',message='Pilih jabatan.';
  end if;
  if not hrd.foto_sendiri(isi->>'foto','karyawan',uid) or not hrd.foto_sendiri(isi->>'foto_ktp','ktp',uid) then
    raise exception using errcode='P15D1',message='Foto pengajuan belum tersedia.';
  end if;
  insert into hrd.pengajuan_data(pengaju_id,karyawan_id,outlet_id,jenis,data)
    values(uid,coalesce(target,k.id),outlet,jenis,isi) returning id into hasil;
  return hasil;
exception when unique_violation then raise exception 'Masih ada pengajuan yang menunggu persetujuan.';
end $$;

create or replace function public.hrd_detail_pengajuan(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  p hrd.pengajuan_data;
  hasil jsonb;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into p from hrd.pengajuan_data a where a.id=(hrd_detail_pengajuan.data->>'id')::uuid and a.status='Menunggu';
  if p.id is null then return null; end if;
  hasil := jsonb_build_object('id',p.id,'jenis',p.jenis,'outlet_id',p.outlet_id,'dibuat_pada',p.dibuat_pada,
    'baru',(p.data - array['nik','nomor_rekening','shopeepay','gopay','ovo','foto_ktp']) ||
      jsonb_strip_nulls(hrd.rahasia_ringkas(jsonb_populate_record(null::hrd.karyawan_rahasia,p.data)) - 'ada_foto_ktp'),
    'lama',(select public.hrd_detail_karyawan(jsonb_build_object('id',k.id)) from hrd.karyawan k where k.id=p.karyawan_id),
    'kandidat',case when p.jenis='hubungkan_akun' then coalesce((
      select jsonb_agg(to_jsonb(c)-'skor' order by c.skor desc,c.id) from (
        select k.id,k.nama_lengkap,k.jabatan,1 skor
        from hrd.karyawan k where k.id=p.karyawan_id and k.outlet_id=p.outlet_id
          and k.akun_id is null and not hrd.gmail(k.email) and k.tampil_di_web
          and (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
      ) c
    ),'[]') else '[]'::jsonb end);
  return hasil;
end $$;

create or replace function public.hrd_periksa_pengajuan(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  p hrd.pengajuan_data;
  k hrd.karyawan;
  catatan_baru text := nullif(btrim(data->>'catatan'),'');
  alamat text;
  sebelum jsonb;
  setuju boolean := (data->>'setuju')::boolean;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into p from hrd.pengajuan_data a where a.id=(hrd_periksa_pengajuan.data->>'id')::uuid and a.status='Menunggu' for update;
  if not found or setuju is null then raise exception 'Pengajuan sudah ditangani atau tidak ditemukan.'; end if;
  if not setuju then
    if catatan_baru is null then raise exception 'Isi catatan penolakan.'; end if;
    update hrd.pengajuan_data set status='Ditolak',catatan=catatan_baru,
      pemeriksa_id=auth.uid(),diperiksa_pada=now() where id=p.id;
    return p.karyawan_id;
  end if;
  if p.jenis='perubahan' then
    select * into strict k from hrd.karyawan where id=p.karyawan_id and akun_id=p.pengaju_id for update;
    perform hrd.validasi_pengajuan(p.data,k);
    sebelum := hrd.isi_riwayat(k,p.data);
    perform hrd.simpan_isi(k.id,p.data);
  else
    if not hrd.pendaftar(p.pengaju_id) then raise exception 'Pendaftar sudah tidak aktif.'; end if;
    select alamat_pendaftar into alamat from public.profil where id=p.pengaju_id;
    if p.jenis='daftar_baru' then
      if p.data ? 'nik' then perform hrd.validasi_nik(p.data->>'nik',null); end if;
      loop
        insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat,batas_onboarding,status_onboarding)
        values((case when p.outlet_id ~ '^0[0-5]$' then right(p.outlet_id,1) else p.outlet_id end) || '-' ||
          nextval('hrd.nomor_karyawan'),p.outlet_id,btrim(p.data->>'nama_lengkap'),p.data->>'jabatan',true,true,
          coalesce((p.data->>'tanggal_tercatat')::date,(now() at time zone 'Asia/Jakarta')::date),(now() at time zone 'Asia/Jakarta')::date + 5,'Belum selesai')
        on conflict(id) do nothing returning * into k;
        exit when found;
      end loop;
      perform hrd.simpan_isi(k.id,p.data);
    else
      select * into k from hrd.karyawan where id=p.karyawan_id and id=data->>'karyawan_id' and outlet_id=p.outlet_id
        and akun_id is null and not hrd.gmail(email) and tampil_di_web
        and (tanggal_keluar is null or tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date) for update;
      if not found then raise exception 'Pilih karyawan dari outlet pengajuan.'; end if;
      sebelum := hrd.proyeksi(k,false) || jsonb_build_object('email',k.email);
    end if;
    perform hrd.aktifkan_crew(k.id,p.pengaju_id,alamat,p.jenis='hubungkan_akun');
  end if;
  select * into strict k from hrd.karyawan where id=k.id;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
    values(k.id,p.jenis,sebelum,case
      when p.jenis='perubahan' then hrd.isi_riwayat(k,p.data)
      when p.jenis='hubungkan_akun' then hrd.proyeksi(k,false) || jsonb_build_object('email',k.email)
      else hrd.proyeksi(k,false) end);
  update hrd.pengajuan_data set status='Disetujui', karyawan_id=k.id, catatan=catatan_baru,
    pemeriksa_id=auth.uid(),diperiksa_pada=now() where id=p.id;
  return k.id;
end $$;

revoke execute on function public.hrd_impor_karyawan(jsonb) from public,anon,authenticated,service_role;

create function hrd.impor_master(data jsonb, ganti boolean default false) returns jsonb
language plpgsql set search_path='' as $$
declare
  masukan jsonb;
  k hrd.karyawan;
  uid uuid;
  jumlah integer := 0;
  undangan integer := 0;
  ditinjau integer := 0;
begin
  if current_user <> 'postgres' then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  lock table hrd.karyawan in share row exclusive mode;
  if not coalesce(ganti,false) and exists(select from hrd.karyawan) then
    raise exception 'Data karyawan sudah ada.';
  end if;
  if jsonb_typeof(data) is distinct from 'array' or jsonb_array_length(data) not between 1 and 2000 then
    raise exception 'Impor membutuhkan 1–2.000 baris karyawan.';
  end if;
  if exists(select from jsonb_array_elements(data) x group by lower(btrim(x->>'id')) having count(*)>1) then
    raise exception 'ID karyawan ganda.';
  end if;
  for masukan in select * from jsonb_array_elements(data) loop
    masukan := (select coalesce(jsonb_object_agg(key,case when value='""'::jsonb then 'null'::jsonb else value end),'{}')
      from jsonb_each(masukan - array['foto','foto_ktp','akun_id','dibuat_pada']));
    k := jsonb_populate_record(null::hrd.karyawan,masukan);
    if k.tampil_di_web is null or k.wajib_absen is null then raise exception 'Lengkapi status tampil dan wajib absen.'; end if;
    if exists(select from hrd.karyawan lama where lama.id=btrim(k.id) and lama.akun_id is not null
      and lama.email is distinct from lower(btrim(k.email))) then
      raise exception 'Impor tidak boleh mengganti Gmail akun yang sudah terhubung.';
    end if;
    insert into hrd.karyawan (id,outlet_id,nama_lengkap,nama_majoo,jabatan,tampil_di_web,wajib_absen,tarif_jam_khusus,setor_tunai_tetap,
      skema_manual,tanggal_tercatat,batas_onboarding,status_onboarding,status_spk,status_seragam,status_meeting,status_grup,email,
      tanggal_keluar,jenis_resign,id_head_office,jenis_resign_ho,tanggal_keluar_ho,menggantikan_id,catatan)
    values(btrim(k.id),k.outlet_id,k.nama_lengkap,k.nama_majoo,k.jabatan,k.tampil_di_web,k.wajib_absen,k.tarif_jam_khusus,k.setor_tunai_tetap,
      k.skema_manual,k.tanggal_tercatat,k.batas_onboarding,k.status_onboarding,k.status_spk,k.status_seragam,k.status_meeting,k.status_grup,
      lower(btrim(k.email)),k.tanggal_keluar,k.jenis_resign,k.id_head_office,k.jenis_resign_ho,k.tanggal_keluar_ho,k.menggantikan_id,k.catatan)
    on conflict (id) do update set
      outlet_id=excluded.outlet_id,nama_lengkap=excluded.nama_lengkap,nama_majoo=excluded.nama_majoo,
      jabatan=excluded.jabatan,tampil_di_web=excluded.tampil_di_web,wajib_absen=excluded.wajib_absen,
      tarif_jam_khusus=excluded.tarif_jam_khusus,setor_tunai_tetap=excluded.setor_tunai_tetap,skema_manual=excluded.skema_manual,
      tanggal_tercatat=excluded.tanggal_tercatat,batas_onboarding=excluded.batas_onboarding,status_onboarding=excluded.status_onboarding,
      status_spk=excluded.status_spk,status_seragam=excluded.status_seragam,status_meeting=excluded.status_meeting,
      status_grup=excluded.status_grup,email=excluded.email,tanggal_keluar=excluded.tanggal_keluar,jenis_resign=excluded.jenis_resign,
      id_head_office=excluded.id_head_office,jenis_resign_ho=excluded.jenis_resign_ho,tanggal_keluar_ho=excluded.tanggal_keluar_ho,
      menggantikan_id=excluded.menggantikan_id,catatan=excluded.catatan;
    perform hrd.simpan_isi(btrim(k.id),hrd.saring_data(masukan,'perubahan'));
    jumlah := jumlah+1;
  end loop;
  for k in select * from hrd.karyawan kandidat where kandidat.akun_id is null and kandidat.tampil_di_web
    and (kandidat.tanggal_keluar is null or kandidat.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
    and exists(select from jsonb_array_elements(data) x where btrim(x->>'id')=kandidat.id)
  loop
    if not hrd.gmail(k.email) or (select count(*) from hrd.karyawan duplikat where duplikat.email=k.email)>1
      or exists(select from public.undangan u where u.alamat=k.email and (u.peran<>'crew' or not u.aktif))
    then ditinjau := ditinjau+1; continue; end if;
    select id into uid from public.profil where alamat_pendaftar=k.email and hrd.pendaftar(id);
    perform hrd.aktifkan_crew(k.id,uid,k.email);
    undangan := undangan+1;
  end loop;
  return jsonb_build_object('jumlah',jumlah,'undangan',undangan,'perlu_dicek',ditinjau);
end $$;

revoke all on function hrd.impor_master(jsonb,boolean) from public,anon,authenticated,service_role;
