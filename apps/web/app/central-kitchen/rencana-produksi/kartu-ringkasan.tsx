import type { ReactNode } from "react";
import { Card } from "../../gaya/b/_ui/card";
import { kartuIsian } from "../_bersama/kartu-catatan";

export function KartuRingkasan({ judul, baris, tambahan }: {
  judul: string;
  baris: readonly (readonly [label: string, nilai: string])[];
  tambahan?: ReactNode;
}) {
  return <Card className={kartuIsian}>
    <h2 className="font-semibold">{judul}</h2>
    <dl data-kotak-ringkasan className="grid gap-2 rounded-lg border bg-card p-3 text-sm">
      {baris.map(([label, nilai], i) => {
        const total = i === baris.length - 1;
        return <div key={label} className={"grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 " +
          (total ? "border-t pt-2 font-semibold" : "")}>
          <dt className={"whitespace-nowrap " + (total ? "" : "text-muted-foreground")}>{label}</dt>
          <dd className="min-w-0 text-right wrap-anywhere tabular-nums">{nilai}</dd>
        </div>;
      })}
    </dl>
    {tambahan}
  </Card>;
}
