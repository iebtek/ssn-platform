import { formatNumber } from "@ssn/domain";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import type { pekanDrafJadwal, periksaJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import { tanggalJadwal } from "./data";

export function PeringatanOutlet({ peringatan, pekan }: {
  peringatan: ReturnType<typeof periksaJadwal>["perOutlet"];
  pekan: ReturnType<typeof pekanDrafJadwal>;
}) {
  const { pimpinanBelumLengkap, hari } = peringatan;
  if (!pimpinanBelumLengkap && !hari.length) return null;
  const rincian = pekan.flatMap((baris) => {
    const catatan = hari.find(({ indeks }) => indeks === baris.indeks);
    if (!catatan) return [];
    const { tanpaPimpinan, jumatTanpaPerempuan, kurang } = catatan;
    return [{ ...baris, isi: [
      tanpaPimpinan ? "Tanpa SPV/Wakil SPV" : "",
      jumatTanpaPerempuan ? "Jumat tanpa karyawan perempuan" : "",
      kurang > 0 ? "Kurang " + formatNumber(kurang) + " orang" : "",
    ].filter(Boolean).join(" · ") }];
  });
  const bagian = [
    { label: "Jika disimpan", rincian: rincian.filter((baris) => !baris.diLuarDraf) },
    { label: "Hanya simulasi", rincian: rincian.filter((baris) => baris.diLuarDraf) },
  ];
  return <div className="[&>[role=status]]:items-start [&>[role=status]>svg]:mt-0.5">
    <PesanInduk menunggu>
      <div className="min-w-0 space-y-2">
        <h2 className="font-semibold">Peringatan Outlet</h2>
        <dl className="space-y-2">
          {pimpinanBelumLengkap && <div className="grid gap-x-4 sm:grid-cols-[9rem_1fr]">
            <dt className="font-medium">SPV/Wakil SPV</dt><dd>Belum lengkap</dd>
          </div>}
          {bagian.filter(({ rincian }) => rincian.length > 0).map(({ label, rincian }) =>
            <div key={label} className="grid gap-x-4 sm:grid-cols-[9rem_1fr]">
              <dt className="font-medium">{label}</dt>
              <dd><ul className="space-y-1">
                {rincian.map((baris) => <li key={baris.tanggal}>
                  <strong>{baris.hari}, {tanggalJadwal(baris.tanggal)}</strong> · {baris.isi}
                </li>)}
              </ul></dd>
            </div>)}
        </dl>
      </div>
    </PesanInduk>
  </div>;
}
