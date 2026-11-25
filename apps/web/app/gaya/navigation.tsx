"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconInnerShadowTop, IconDashboard, IconListDetails, IconFileDescription } from "@tabler/icons-react";
import {
  EllipsisVertical,
  ArrowLeft,
  ClipboardList,
  LayoutDashboard,
  Package,
  ReceiptText,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@ssn/ui/components/sidebar";

export const destinations = [
  { name: "Beranda CK", path: "", icon: LayoutDashboard },
  { name: "Daftar Stok", path: "stok/", icon: Package },
  { name: "Faktur Pembelian", path: "faktur/", icon: ReceiptText },
];
export type Option = "a" | "b" | "c";

export function useScreen(option: Option) {
  const pathname = usePathname();
  return destinations.find((item) => pathname === "/gaya/" + option + "/" + item.path)?.name ?? "Beranda CK";
}

export function MenuLinks({ option, className }: { option: Option; className?: string }) {
  const screen = useScreen(option);
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      {destinations.map(({ name, path, icon }, index) => {
        const Icon = option === "c" ? [IconDashboard, IconListDetails, IconFileDescription][index] : icon;
        return (
          <SidebarMenuItem key={path}>
            <SidebarMenuButton asChild tooltip={name} isActive={name === screen} className={className}>
              <Link
                href={"/gaya/" + option + "/" + path}
                aria-current={name === screen ? "page" : undefined}
                onClick={() => setOpenMobile(false)}
              >
                <Icon />
                <span>{name}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

export function WorkspaceBrand({ compact = false }: { compact?: boolean }) {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton asChild size={compact ? "default" : "lg"} tooltip="Pilih tampilan">
          <Link href="/gaya/">
            {compact ? (
              <IconInnerShadowTop />
            ) : (
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <ClipboardList className="size-4" />
              </span>
            )}
            <span className="grid flex-1 text-left leading-tight">
              <strong className="truncate">Central Kitchen</strong>
              {!compact && <span className="truncate text-xs">SSN Platform</span>}
            </span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

export function GalleryLink() {
  const { isMobile } = useSidebar();
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" tooltip="Inventory" aria-label="Menu Inventory">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-sm">
                IN
              </span>
              <span className="grid flex-1 text-left text-sm leading-tight">
                <span className="font-medium">Inventory</span>
                <span className="text-xs text-muted-foreground">Central Kitchen</span>
              </span>
              <EllipsisVertical className="ms-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side={isMobile ? "top" : "right"} className="min-w-48">
            <DropdownMenuItem asChild>
              <Link href="/gaya/">
                <ArrowLeft />
                Pilih tampilan
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
