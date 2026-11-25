// satnaing/shadcn-admin · src/features/dashboard/index.tsx
"use client";
import Link from "next/link";
import { Activity, CreditCard, DollarSign, Users } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./_ui/card";
import { metrics } from "../demo-data";
import { Overview } from "./overview";
import { RecentPurchases } from "./recent";

const icons = [DollarSign, Users, CreditCard, Activity];

export default function Dashboard() {
  return (
    <>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Beranda CK</h1>
        <Button asChild>
          <Link href="/gaya/a/faktur/">Buat faktur</Link>
        </Button>
      </div>
      <div className="space-y-4">
        <Tabs value="overview">
          <TabsList>
            <TabsTrigger value="overview">Ringkasan</TabsTrigger>
            <Button variant="ghost" size="sm" className="text-foreground" asChild>
              <Link href="/gaya/a/stok/">Stok</Link>
            </Button>
            <Button variant="ghost" size="sm" className="text-foreground" asChild>
              <Link href="/gaya/a/faktur/">Pembelian</Link>
            </Button>
          </TabsList>
        </Tabs>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric, index) => {
            const Icon = icons[index];
            return (
              <Card key={metric.label}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{metric.label}</CardTitle>
                  <Icon className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{metric.value}</div>
                  <p className="text-xs text-muted-foreground">{metric.detail}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
          <Card className="min-w-0 lg:col-span-4">
            <CardHeader>
              <CardTitle>Pembelian 30 hari</CardTitle>
            </CardHeader>
            <CardContent className="ps-2">
              <Overview />
            </CardContent>
          </Card>
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Faktur terakhir</CardTitle>
              <CardDescription>Pembelian yang sudah final.</CardDescription>
            </CardHeader>
            <CardContent>
              <RecentPurchases />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
