import type { Pengajuan } from "../apps/web/app/outlet/pengajuan-saya/data";

export const contohPengajuan = {
  id: "p89-ajuan", nomor: "P89-AJUAN", nama: "CREW UJI", outlet: "Outlet Uji", outlet_id: "01",
  jenis: "izin", rincian: "tidak_masuk", tanggal: "2026-12-10",
  alasan: "Izin untuk uji alur P89.", status: "Menunggu HRD",
  info: null, sebab: "pribadi", catatan: null, masuk: null, pulang: null, absen_kosong: null,
  nominal: null, nama_absen: null, nama_penerima: null, cek_sistem: "—",
  bukti: [], bukti_tf: null, diperiksa: null, ditransfer: null,
} satisfies Pengajuan;
