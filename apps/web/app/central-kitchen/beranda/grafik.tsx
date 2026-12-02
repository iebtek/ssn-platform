"use client";

import { formatRupiah } from "../_bersama/format-rupiah";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@ssn/ui/components/chart";
import { tanggalPendek, type TitikGrafik } from "./data";

const config = {
  penjualan: { label: "Penjualan", color: "var(--chart-1)" },
  pembelian: { label: "Pembelian", color: "var(--chart-2)" },
} satisfies ChartConfig;

const idPola = { penjualan: "dotted-background-pattern-penjualan", pembelian: "dotted-background-pattern-pembelian" };

export default function Grafik({ data }: { data: TitikGrafik[] }) {
  return (
    <ChartContainer config={config} className="aspect-auto h-44 w-full sm:h-52">
      <AreaChart accessibilityLayer data={data} margin={{ left: 3, right: 3, bottom: 2 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="tanggal" tickFormatter={tanggalPendek} tickLine={false} axisLine={false} tickMargin={8} minTickGap={18} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent numberFormatter={formatRupiah}
          labelFormatter={(label) => tanggalPendek(String(label))} />} />
        <defs>
          {Object.entries(config).map(([key, { color }]) => (
            <pattern key={key} id={idPola[key as keyof typeof idPola]} width="7" height="7" patternUnits="userSpaceOnUse">
              <circle cx="5" cy="5" r="1.5" fill={color} opacity={0.5} />
            </pattern>
          ))}
        </defs>
        {(["pembelian", "penjualan"] as const).map((key) => (
          <Area key={key} dataKey={key} type="monotone" baseValue={0} fill={`url(#${idPola[key]})`}
            fillOpacity={0.4} stroke={`var(--color-${key})`} strokeWidth={0.8} isAnimationActive={false} />
        ))}
      </AreaChart>
    </ChartContainer>
  );
}
