// Kiranism/next-shadcn-dashboard-starter · src/features/overview/components/pie-graph.tsx
"use client";

import { LabelList, Pie, PieChart } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./_ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@ssn/ui/components/chart";

import { categories, stock } from "../demo-data";
const chartData = categories.map((category, index) => ({
  category,
  count: stock.filter((item) => item.category === category).length,
  fill: "var(--chart-" + (index + 1) + ")",
}));
const chartConfig = { count: { label: "Barang" } } satisfies ChartConfig;

export function PieGraph() {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="items-center pb-0">
        <CardTitle>Barang per kategori</CardTitle>
        <CardDescription>Daftar Stok</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 items-center justify-center pb-0">
        <ChartContainer
          config={chartConfig}
          className="[&_.recharts-text]:fill-foreground mx-auto aspect-square max-h-[300px] min-h-[250px]"
        >
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="count" hideLabel />} />
            <Pie
              data={chartData}
              innerRadius={30}
              dataKey="count"
              nameKey="category"
              cornerRadius={8}
              paddingAngle={4}
            >
              <LabelList
                dataKey="count"
                stroke="var(--card)"
                strokeWidth={3}
                paintOrder="stroke"
                fontSize={12}
                fontWeight={500}
                fill="var(--foreground)"
                formatter={(value) => String(value ?? "")}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
