"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  Archive,
  Building2,
  Check,
  ChefHat,
  ChevronRight,
  ChevronsUpDown,
  ClipboardList,
  Factory,
  Folder,
  LayoutDashboard,
  Package,
  ReceiptText,
  Send,
  ShoppingBasket,
  Store,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@ssn/ui/components/sidebar";
import { menuPath, workspaces, type MenuGroup, type Workspace } from "./workspaces";

const icons = {
  Stok: Warehouse,
  Pembelian: ReceiptText,
  "Bahan Baku": ShoppingBasket,
  Produksi: Factory,
  "Penjualan ke Outlet": Truck,
  Absensi: Users,
  Pengajuan: Send,
  "Menu lain": Folder,
  HRD: ClipboardList,
  "Logistik dan Maintenance": Truck,
  Inventory: Archive,
};
const workspaceIcons = { "central-kitchen": ChefHat, outlet: Store, "head-office": Building2 };

export function LegacyBadge() {
  return (
    <span className="shrink-0 rounded border px-1 text-[0.625rem] leading-4 text-muted-foreground">
      di aplikasi lama
    </span>
  );
}

export function WorkspaceBrand({ space }: { space: Workspace }) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const compact = state === "collapsed" && !isMobile;
  const Icon = workspaceIcons[space.slug as keyof typeof workspaceIcons];
  return (
    <>
      <Link
        href={menuPath(space, space.home)}
        aria-label={"Logo Seblak Ngambek · " + space.home}
        onClick={() => setOpenMobile(false)}
        className="flex w-fit max-w-full items-center rounded-md bg-brand-plate focus-visible:outline-2"
      >
        {compact ? (
          <Image
            src="/brand/maskot.png"
            alt="Kepala maskot Seblak Ngambek"
            width={32}
            height={32}
            unoptimized
            className="rounded-md"
          />
        ) : (
          <Image
            src="/brand/logo.png"
            alt="Seblak Ngambek"
            width={920}
            height={470}
            unoptimized
            className="h-16 w-auto rounded-md object-contain"
          />
        )}
      </Link>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu modal={isMobile}>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                tooltip="Pilih workspace"
                aria-label={"Pilih workspace, " + space.name}
              >
                <Icon />
                <span className="truncate font-medium">{space.name}</span>
                <ChevronsUpDown className="ml-auto" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              navigationLabel="Pemilih workspace"
              align="start"
              side={isMobile ? "bottom" : "right"}
              sideOffset={isMobile ? 4 : 8}
              className="w-72 max-w-[calc(100vw-2rem)]"
            >
              <DropdownMenuLabel>Workspace</DropdownMenuLabel>
              {workspaces.map((item) => {
                const ItemIcon = workspaceIcons[item.slug as keyof typeof workspaceIcons];
                return (
                  <DropdownMenuItem key={item.slug} asChild>
                    <Link href={menuPath(item, item.home)} onClick={() => setOpenMobile(false)}>
                      <span className="flex size-7 items-center justify-center rounded-md border">
                        <ItemIcon className="size-4" />
                      </span>
                      {item.name}
                      {space === item && <Check className="ml-auto" />}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </>
  );
}

function MenuBranch({ group, space, current }: { group: MenuGroup; space: Workspace; current: string }) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const active = group.children?.includes(current) ?? group.name === current;
  const [open, setOpen] = useState(active);
  const Icon = icons[group.name as keyof typeof icons] ?? Package;
  if (!group.children)
    return (
      <SidebarMenuItem>
        <SidebarMenuButton asChild tooltip={group.name} isActive={active}>
          <Link
            href={menuPath(space, group.name)}
            aria-current={active ? "page" : undefined}
            onClick={() => setOpenMobile(false)}
          >
            <Icon />
            <span>{group.name}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );

  function childLink(name: string) {
    return (
      <Link
        href={menuPath(space, name)}
        aria-current={name === current ? "page" : undefined}
        onClick={() => setOpenMobile(false)}
        className="flex min-h-7 items-center gap-2 rounded-md px-2 text-sm hover:bg-accent aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground"
      >
        <span>{name}</span>
        {group.legacy && <LegacyBadge />}
      </Link>
    );
  }
  if (state === "collapsed" && !isMobile)
    return (
      <SidebarMenuItem>
        <DropdownMenu modal={isMobile}>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton tooltip={group.name} aria-label={group.name} isActive={active}>
              <Icon />
              <span>{group.name}</span>
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            navigationLabel={group.name}
            side="right"
            align="start"
            sideOffset={16}
            className="min-w-56"
          >
            <DropdownMenuLabel>{group.name}</DropdownMenuLabel>
            {group.children.map((name) => (
              <DropdownMenuItem key={name} asChild>
                {childLink(name)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  return (
    <SidebarMenuItem>
      <SidebarMenuButton className="h-auto min-h-8 py-1" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon />
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span>{group.name}</span>
          {group.legacy && <LegacyBadge />}
        </span>
        <ChevronRight className={"ml-auto transition-transform " + (open ? "rotate-90" : "")} />
      </SidebarMenuButton>
      {open && (
        <ul className="mx-3.5 flex flex-col gap-0.5 border-l border-sidebar-border px-2.5 py-1">
          {group.children.map((name) => (
            <li key={name}>{childLink(name)}</li>
          ))}
        </ul>
      )}
    </SidebarMenuItem>
  );
}

export function MenuLinks({ space, current }: { space: Workspace; current: string }) {
  const { setOpenMobile } = useSidebar();
  return (
    <nav aria-label={"Menu " + space.name}>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton tooltip={space.home} isActive={current === space.home} asChild>
            <Link
              href={menuPath(space, space.home)}
              aria-current={current === space.home ? "page" : undefined}
              onClick={() => setOpenMobile(false)}
            >
              <LayoutDashboard />
              <span>{space.home}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
        {space.groups.map((group) => (
          <MenuBranch
            key={space.slug + group.name + (group.children?.includes(current) ? current : "")}
            group={group}
            space={space}
            current={current}
          />
        ))}
      </SidebarMenu>
    </nav>
  );
}
