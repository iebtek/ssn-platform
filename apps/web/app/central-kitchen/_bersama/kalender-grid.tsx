import { bulan, setelah, tanggal, urutHari } from "./tanggal-ck";
import type { Periode } from "./rentang-tanggal";

const untukPembaca = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});
const judulBulan = new Intl.DateTimeFormat("id-ID", {
  month: "long", year: "numeric", timeZone: "UTC",
});

export default function Kalender({ awal, rentang, pilih, min, maks }: { awal: string; rentang: Periode; pilih: (d: string) => void; min?: string; maks?: string }) {
  const offset = urutHari(awal);
  const hariTerakhir = bulan(awal, 1);
  const jumlahHari = Number(setelah(hariTerakhir, -1).slice(-2));
  const sel = Math.ceil((offset + jumlahHari) / 7) * 7;
  const [dari, sampai] = rentang;
  const akhir = sampai || dari;
  return (
    <section className="min-w-0 text-center" aria-label={judulBulan.format(tanggal(awal))}>
      <h2 className="mb-2 px-8 font-semibold">{judulBulan.format(tanggal(awal))}</h2>
      <div className="grid grid-cols-7 text-sm">
        {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => (
          <span key={h} className="mb-1 text-muted-foreground">{h}</span>
        ))}
        {Array.from({ length: sel }, (_, i) => {
          const hari = setelah(awal, i - offset);
          const luar = hari < awal || hari >= hariTerakhir;
          const terpilih = !luar && hari >= dari && hari <= akhir;
          const ujung = terpilih && (hari === dari || hari === akhir);
          const pita = terpilih && dari !== akhir;
          return (
            <div key={hari} className={"my-0.5 flex min-w-0 justify-center " + (pita
              ? "bg-primary/15 " + (hari === dari || i % 7 === 0 ? "rounded-l-full " : "")
                + (hari === akhir || i % 7 === 6 ? "rounded-r-full" : "") : "")}>
              {luar ? (
                <span aria-hidden="true" className="grid size-8 place-items-center text-muted-foreground">
                  {Number(hari.slice(-2))}
                </span>
              ) : (
                <button type="button" aria-label={untukPembaca.format(tanggal(hari))}
                  aria-pressed={terpilih} disabled={Boolean((min && hari < min) || (maks && hari > maks))}
                  onClick={() => pilih(hari)}
                  className={"size-8 rounded-full focus-visible:outline-2 focus-visible:outline-ring " +
                    (ujung ? "bg-primary text-primary-foreground" : "hover:bg-muted") + " disabled:opacity-50 disabled:hover:bg-transparent"}>
                  {Number(hari.slice(-2))}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
