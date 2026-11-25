// shadcn-ui/ui · apps/v4/registry/new-york-v4/blocks/dashboard-01/components/chart-area-interactive.tsx
"use client";

import * as React from "react";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";

import { formatRupiah } from "@ssn/domain";
import { purchases } from "../demo-data";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ssn/ui/components/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@ssn/ui/components/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ssn/ui/components/select";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";

const chartConfig = {
  fromOrder: {
    label: "Dari PO",
    color: "var(--primary)",
  },
  direct: {
    label: "Tanpa PO",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

export function ChartAreaInteractive() {
  const [timeRange, setTimeRange] = React.useState("30d");
  const filteredData = purchases.slice(-parseInt(timeRange, 10));

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Pembelian 30 hari</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">Nilai Faktur Pembelian harian</span>
          <span className="@[540px]/card:hidden">Faktur harian</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={timeRange}
            onValueChange={(value) => {
              if (value) setTimeRange(value);
            }}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex"
          >
            <ToggleGroupItem value="14d">14 hari</ToggleGroupItem>
            <ToggleGroupItem value="30d">30 hari</ToggleGroupItem>
            <ToggleGroupItem value="7d">7 hari</ToggleGroupItem>
          </ToggleGroup>
          <Select
            value={timeRange}
            onValueChange={(value) => {
              if (value) setTimeRange(value);
            }}
          >
            <SelectTrigger
              className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Periode pembelian"
            >
              <SelectValue placeholder="14 hari" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="14d" className="rounded-lg">
                14 hari
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                30 hari
              </SelectItem>
              <SelectItem value="7d" className="rounded-lg">
                7 hari
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
          <AreaChart data={filteredData}>
            <defs>
              <linearGradient id="fillDesktop" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-fromOrder)" stopOpacity={1.0} />
                <stop offset="95%" stopColor="var(--color-fromOrder)" stopOpacity={0.1} />
              </linearGradient>
              <linearGradient id="fillMobile" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-direct)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--color-direct)" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(value) => {
                const date = new Date(String(value));
                return date.toLocaleDateString("id-ID", {
                  timeZone: "UTC",
                  month: "short",
                  day: "numeric",
                });
              }}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  numberFormatter={formatRupiah}
                  labelFormatter={(value) => {
                    return new Date(String(value)).toLocaleDateString("id-ID", {
                      timeZone: "UTC",
                      month: "short",
                      day: "numeric",
                    });
                  }}
                  indicator="dot"
                />
              }
            />
            <Area
              dataKey="direct"
              type="natural"
              fill="url(#fillMobile)"
              stroke="var(--color-direct)"
              stackId="a"
            />
            <Area
              dataKey="fromOrder"
              type="natural"
              fill="url(#fillDesktop)"
              stroke="var(--color-fromOrder)"
              stackId="a"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
