"use client";

import { bulanAcuanJadwal, HARI_JADWAL, kebutuhanPerHari } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { GalatMuat } from "../../central-kitchen/_bersama/muat";
import { Status } from "../../central-kitchen/_bersama/tabel";
import { labelBulanJadwal, useBulanJadwal } from "./bulan";
import { TabelJadwal, type LayarTab } from "./tabel-jadwal";

export function Butuh(layar: LayarTab) {
  const bulan = layar.data.hari_ini.slice(0, 7) + "-01";
  const acuan = bulanAcuanJadwal(bulan) + "-01";
  const hasil = useBulanJadwal(bulan);
  const data = hasil.data;
  const kebutuhan = data && kebutuhanPerHari({
    bulanTarget: bulan, outlet: layar.data.outlet.map(({ id }) => id),
    omzet: data.omzet, abaikan: data.abaikan, tanggalMerah: data.tanggal_merah.map(({ tanggal }) => tanggal),
    tangga: layar.data.kebutuhan.aturan.tangga,
  });
  return <TabelJadwal layar={layar} tabel={{
    judul: "Butuh per hari", kolom: ["Outlet", "Status", ...HARI_JADWAL], kolomAngka: [...HARI_JADWAL],
    toolbar: <p className="text-sm text-muted-foreground">Jadwal {labelBulanJadwal(bulan)} · Acuan {labelBulanJadwal(acuan)}</p>,
    memuat: !data && hasil.menyegarkan,
    pesan: hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />,
    rows: (kebutuhan ?? []).map(({ outlet_id, hari }) => {
      const jumlah = hari.filter(({ orang }) => orang !== null).length;
      return {
        id: outlet_id,
        sel: [
          outlet_id + " · " + layar.data.outlet.find(({ id }) => id === outlet_id)?.nama,
          jumlah === 0 ? <Status nilai="Belum ada data omzet" varian="Belum diisi" /> :
            jumlah < 7 ? <Status nilai="Data belum lengkap" varian="Menunggu" /> : <Status nilai="Ada data omzet" varian="Selesai" />,
          ...hari.map(({ orang }) => orang ?? "—"),
        ],
      };
    }),
  }} />;
}
