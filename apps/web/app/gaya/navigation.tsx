"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Archive,
  BookOpen,
  Building2,
  Check,
  ChefHat,
  ChevronRight,
  ChevronsUpDown,
  ClipboardList,
  Database,
  Factory,
  Folder,
  IdCard,
  ListChecks,
  Megaphone,
  LayoutDashboard,
  Package,
  Route,
  ReceiptText,
  Send,
  ShoppingBasket,
  Store,
  TriangleAlert,
  Truck,
  Users,
  Warehouse,
  Wallet,
  Wrench,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@ssn/ui/components/sidebar";
import { alamatLama, centralKitchen, menuPath, namaMenuGrup, outlet, type MenuGroup, type Workspace } from "./workspaces";
import { useAkses } from "../masuk/sesi";
import { IkonMenu } from "./menu-ikon";

const icons = {
  Komunikasi: Megaphone,
  Pengumuman: Megaphone,
  Panduan: BookOpen,
  Onboarding: ListChecks,
  "Onboarding Tim": ListChecks,
  "Data diri": IdCard,
  Stok: Warehouse,
  Pembelian: ReceiptText,
  "Bahan Baku": ShoppingBasket,
  Produksi: Factory,
  "Penjualan ke Outlet": Truck,
  Absensi: Users,
  Pengajuan: Send,
  "Menu lain": Folder,
  HRD: ClipboardList,
  Logistik: Route,
  Maintenance: Wrench,
  Finance: Wallet,
  "Data Utama": Database,
  Inventory: Archive,
  Penjualan: Truck,
  "Lapor kerusakan": TriangleAlert,
};
const workspaceIcons = {
  "central-kitchen": ChefHat,
  outlet: Store,
  "head-office": Building2,
};

export function LegacyBadge() {
  return (
    <span className="shrink-0 rounded border px-1 text-[0.625rem] leading-4 text-muted-foreground">
      di aplikasi lama
    </span>
  );
}

export function WorkspaceBrand({ space, areas }: { space: Workspace; areas: Workspace[] }) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const trigger = useRef<HTMLButtonElement>(null);
  const [wide, setWide] = useState(false);
  const [edgeGap, setEdgeGap] = useState(0);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1200px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const compact = state === "collapsed" && !isMobile;
  const Icon = workspaceIcons[space.slug as keyof typeof workspaceIcons];
  const akses = useAkses();
  const crew = space.slug === outlet.slug && akses.status === "aktif";
  const lokasiDitunggu = crew && akses.lokasiKaryawan === undefined;
  const snara = space.slug === centralKitchen.slug || (crew && akses.lokasiKaryawan === "00");
  const usaha = snara ? "Snara Food" : "Seblak Ngambek";
  return (
    <>
      <Link
        href={menuPath(space, space.home)}
        aria-label={lokasiDitunggu ? space.home : "Logo " + usaha + " · " + space.home}
        onClick={() => setOpenMobile(false)}
        className="flex w-fit max-w-full items-center rounded-md focus-visible:outline-2"
      >
        {lokasiDitunggu ? (
          <span aria-hidden="true" data-logo="menunggu" className={compact ? "size-8" : "h-16 w-[125px]"} />
        ) : snara ? (
          compact ? (
            <Image src="/brand/logo-snara-food-simbol.png" alt="Snara Food" width={32} height={32} unoptimized />
          ) : (
            <span className="flex h-16 items-center">
              <Image
                src="/brand/logo-snara-food-panjang.png"
                alt="Snara Food"
                width={620}
                height={208}
                unoptimized
                className="h-[42px] w-[125px]"
              />
            </span>
          )
        ) : compact ? (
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
          <DropdownMenu
            modal={isMobile}
            onOpenChange={(open) => {
              const button = trigger.current;
              const panel = button?.closest("aside")?.parentElement;
              if (open && button && panel) {
                setEdgeGap(panel.getBoundingClientRect().right - button.getBoundingClientRect().right);
              }
            }}
          >
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                ref={trigger}
                className="workspace-trigger"
                data-compact={compact}
                title={compact ? "Pilih workspace" : undefined}
              >
                <span className="sr-only">Pilih workspace{compact ? ", " + space.name : ","} </span>
                <span className="workspace-icon">
                  <Icon className="size-5" />
                </span>
                {!compact && (
                  <>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold">{space.name} </span>
                      <span className="text-xs text-muted-foreground">{space.subtitle}</span>
                    </span>
                    <ChevronsUpDown className="ml-auto text-muted-foreground" />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              navigationLabel="Pemilih workspace"
              align="start"
              side={wide ? "right" : "bottom"}
              sideOffset={wide ? edgeGap + 12 : 8}
              className="workspace-popup max-w-[calc(100vw-1rem)] rounded-xl p-2"
            >
              <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground">
                Area kerja
              </DropdownMenuLabel>
              {areas.map((item) => {
                const ItemIcon = workspaceIcons[item.slug as keyof typeof workspaceIcons];
                return (
                  <DropdownMenuItem key={item.slug} className="workspace-option" asChild>
                    <Link
                      href={menuPath(item, item.home)}
                      aria-current={space === item ? "true" : undefined}
                      onClick={() => setOpenMobile(false)}
                    >
                      <span className="workspace-icon">
                        <ItemIcon className="size-5 text-sidebar-accent-foreground" />
                      </span>
                      <span className="flex flex-col">
                        <span className="font-semibold">{item.name} </span>
                        <span className="text-xs text-muted-foreground">{item.subtitle}</span>
                      </span>
                      {space === item ? (
                        <Check className="ml-auto text-primary" />
                      ) : (
                        <ChevronRight className="ml-auto text-muted-foreground" />
                      )}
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

function MenuBranch({ group, space, current, nested }: {
  group: MenuGroup; space: Workspace; current: string; nested?: boolean;
}) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const active = namaMenuGrup(group).includes(current);
  const [open, setOpen] = useState(active);
  const Icon = icons[group.name as keyof typeof icons] ?? Package;
  function menuLink(name: string, children: ReactNode, className?: string) {
    const props = {
      className,
      onClick: () => setOpenMobile(false),
      "aria-current": name === current ? ("page" as const) : undefined,
    };
    return group.legacy ? (
      <a
        {...props}
        href={alamatLama || undefined}
        target="_blank"
        rel="noopener noreferrer"
        aria-disabled={!alamatLama || undefined}
      >
        {children}
        <LegacyBadge />
      </a>
    ) : (
      <Link {...props} href={menuPath(space, name)}>
        {children}
      </Link>
    );
  }
  if (!group.children && !group.subgroups)
    return (
      <SidebarMenuItem>
        <SidebarMenuButton className="ssn-menu-row" asChild tooltip={group.name} isActive={active}>
          {menuLink(
            group.name,
            <>
              <Icon />
              <span>{group.name}</span>
            </>,
          )}
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  function childLink(name: string) {
    return menuLink(name, <span>{name}</span>, "ssn-menu-row ssn-menu-child");
  }
  if (state === "collapsed" && !isMobile)
    return (
      <SidebarMenuItem>
        <DropdownMenu modal={isMobile}>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              className="ssn-menu-row"
              tooltip={group.name}
              aria-label={group.name}
              data-current-group={active}
            >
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
            {group.children?.map((name) => (
              <DropdownMenuItem key={name} asChild>
                {childLink(name)}
              </DropdownMenuItem>
            ))}
            {group.subgroups?.map((subgroup) => (
              <DropdownMenuSub key={subgroup.name}>
                <DropdownMenuSubTrigger>{subgroup.name}</DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {subgroup.children.map((name) => (
                    <DropdownMenuItem key={name} asChild>{childLink(name)}</DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className={nested ? "ssn-menu-row ssn-menu-child" : "ssn-menu-row"}
        data-current-group={active}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {!nested && <Icon />}
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span>{group.name}</span>
          {group.legacy && <LegacyBadge />}
        </span>
        <ChevronRight className={"ml-auto transition-transform " + (open ? "rotate-90" : "")} />
      </SidebarMenuButton>
      {open && (
        <ul className="ml-3.5 flex flex-col gap-0.5 border-l border-sidebar-border pl-2.5 py-1">
          {group.children?.map((name) => (
            <li key={name}>{childLink(name)}</li>
          ))}
          {group.subgroups?.map((subgroup) => (
            <MenuBranch key={subgroup.name} group={subgroup} space={space} current={current} nested />
          ))}
        </ul>
      )}
    </SidebarMenuItem>
  );
}

function BarisMenu({ space, name, current, legacy, anak }: {
  space: Workspace; name: string; current: string; legacy?: boolean; anak?: boolean;
}) {
  const { setOpenMobile } = useSidebar();
  const aktif = name === current;
  const props = {
    onClick: () => setOpenMobile(false),
    "aria-current": aktif ? ("page" as const) : undefined,
  };
  const isi = (
    <>
      <IkonMenu nama={name} />
      <span>{name}</span>
    </>
  );
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        tooltip={name}
        isActive={aktif}
        className={"max-md:h-11" + (anak ? " ssn-menu-child" : "")}
      >
        {legacy ? (
          <a
            {...props}
            href={alamatLama || undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!alamatLama || undefined}
          >
            {isi}
            <LegacyBadge />
          </a>
        ) : (
          <Link {...props} href={menuPath(space, name)}>
            {isi}
          </Link>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function Subgrup({ space, grup, current }: { space: Workspace; grup: MenuGroup; current: string }) {
  const berisiAktif = namaMenuGrup(grup).includes(current);
  const [buka, setBuka] = useState(berisiAktif);
  const [currentLalu, setCurrentLalu] = useState(current);
  if (current !== currentLalu) {
    setCurrentLalu(current);
    if (berisiAktif) setBuka(true);
  }
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        type="button"
        aria-expanded={buka}
        data-current-group={berisiAktif}
        className={"max-md:h-11" + (berisiAktif ? " [&>svg:first-child]:text-sidebar-accent-foreground" : "")}
        onClick={() => setBuka(!buka)}
      >
        <IkonMenu nama={grup.name} />
        <span>{grup.name}</span>
        <ChevronRight
          aria-hidden="true"
          className={"ml-auto transition-transform motion-reduce:transition-none " + (buka ? "rotate-90" : "")}
        />
      </SidebarMenuButton>
      {buka && (
        <ul className="ml-3.5 flex flex-col gap-1 border-l border-sidebar-border py-1 pl-2.5">
          {grup.children?.map((name) => (
            <BarisMenu key={name} space={space} name={name} current={current} anak />
          ))}
        </ul>
      )}
    </SidebarMenuItem>
  );
}

export function MenuLinks({ space, current }: { space: Workspace; current: string }) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  if (state === "collapsed" && !isMobile)
    return (
      <SidebarGroup className="px-1">
      <nav aria-label={"Menu " + space.name}>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="ssn-menu-row"
              tooltip={space.home}
              isActive={current === space.home}
              asChild
            >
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
              key={space.slug + group.name + (namaMenuGrup(group).includes(current) ? current : "")}
              group={group}
              space={space}
              current={current}
            />
          ))}
        </SidebarMenu>
      </nav>
      </SidebarGroup>
    );
  return (
    <nav aria-label={"Menu " + space.name} className="flex shrink-0 flex-col gap-2">
      <SidebarGroup>
        <SidebarGroupLabel>Ruang kerja</SidebarGroupLabel>
        <SidebarMenu>
          <BarisMenu space={space} name={space.home} current={current} />
        </SidebarMenu>
      </SidebarGroup>
      {space.groups
        .filter((group) => namaMenuGrup(group).length > 0)
        .map((group) => {
          const tunggal = !group.children && !group.subgroups;
          return (
            <SidebarGroup key={space.slug + group.name}>
              {!tunggal && <SidebarGroupLabel>{group.name}</SidebarGroupLabel>}
              <SidebarMenu aria-label={group.name}>
                {(tunggal ? [group.name] : (group.children ?? [])).map((name) => (
                  <BarisMenu key={name} space={space} name={name} current={current} legacy={group.legacy} />
                ))}
                {group.subgroups?.map((subgroup) => (
                  <Subgrup key={subgroup.name} space={space} grup={subgroup} current={current} />
                ))}
              </SidebarMenu>
            </SidebarGroup>
          );
        })}
    </nav>
  );
}
