"use client";

import { useState } from "react";
import Link from "next/link";
import { Boxes, ChevronRight, GalleryVerticalEnd, LayoutDashboard, PanelsTopLeft, ReceiptText } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader,
  SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail,
  SidebarTrigger, useSidebar,
} from "@ssn/ui/components/sidebar";
import { Dashboard } from "../dashboard";
import { InvoiceForm } from "../invoice";
import { StockList } from "../stock-list";

const destinations = [
  { label: "Beranda CK", icon: LayoutDashboard },
  { label: "Daftar Stok", icon: Boxes },
  { label: "Faktur Pembelian", icon: ReceiptText },
] as const;
type Screen = (typeof destinations)[number]["label"];

function WorkspaceNavigation({ screen, navigate }: { screen: Screen; navigate: (next: Screen) => void }) {
  const { setOpenMobile } = useSidebar();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex h-12 items-center gap-2 overflow-hidden px-2 group-data-[collapsible=icon]:px-0">
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"><GalleryVerticalEnd className="size-4" /></span>
          <div className="whitespace-nowrap leading-tight group-data-[collapsible=icon]:hidden">
            <strong className="block text-sm font-semibold">SSN Platform</strong><span className="text-xs text-muted-foreground">Central Kitchen</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Operasional</SidebarGroupLabel>
          <nav aria-label="Menu Central Kitchen">
            <SidebarMenu>
              {destinations.map(({ label, icon: Icon }) => (
                <SidebarMenuItem key={label}>
                  <SidebarMenuButton isActive={screen === label} tooltip={label} aria-label={label}
                    aria-current={screen === label ? "page" : undefined}
                    onClick={() => { navigate(label); setOpenMobile(false); }}>
                    <Icon /><span>{label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenuButton asChild tooltip="Bandingkan gaya">
          <Link href="/gaya/" aria-label="Bandingkan gaya"><PanelsTopLeft /><span>Bandingkan gaya</span></Link>
        </SidebarMenuButton>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

export function StockWorkspace() {
  const [screen, setScreen] = useState<Screen>("Daftar Stok");
  function navigate(next: Screen) {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }

  return (
    <SidebarProvider data-theme="workspace" className="bg-background text-foreground">
      <WorkspaceNavigation screen={screen} navigate={navigate} />
      <SidebarInset className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4 text-sm">
          <SidebarTrigger />
          <span aria-hidden="true" className="h-4 border-l" />
          <nav aria-label="Lokasi halaman" className="flex items-center gap-2">
            <span className="text-muted-foreground">Central Kitchen</span>
            <ChevronRight className="size-3 text-muted-foreground" />
            <span aria-current="page">{screen}</span>
          </nav>
        </header>
        <div className="mx-auto w-full max-w-screen-2xl px-4 py-6 md:p-8">
          {screen === "Beranda CK" && <Dashboard />}
          <div hidden={screen !== "Daftar Stok"}><StockList workspace /></div>
          <div hidden={screen !== "Faktur Pembelian"}><InvoiceForm theme="workspace" /></div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
