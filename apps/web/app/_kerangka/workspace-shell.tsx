// Kiranism/next-shadcn-dashboard-starter · src/app/dashboard/layout.tsx + src/components/layout/{app-sidebar,header}.tsx
"use client";
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { ChevronDown, ChevronsUpDown, LogOut, PanelLeft } from "lucide-react";
import { formatNamaOrang } from "@ssn/domain";
import { labelPeran } from "@ssn/domain/peran";
import { useAkses, keluar, type Akses } from "../masuk/sesi";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import { MenuSearch } from "../gaya/menu-search";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Button } from "@ssn/ui/components/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../gaya/b/_ui/breadcrumb";
import {
  Sidebar,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@ssn/ui/components/sidebar";
import { MenuLinks, WorkspaceBrand } from "../gaya/navigation";
import { usePathname } from "next/navigation";
import { centralKitchen, crew, menuItems, menuPath, outlet, type Workspace } from "../gaya/workspaces";
import { ThemeToggle } from "../gaya/theme-toggle";
import { LoncengPengumuman } from "../_hrd/lonceng-pengumuman";
import { PengingatWajib } from "../_hrd/pengingat";
import { PilihanOutletNavbar } from "../outlet/_bersama/pilih-outlet-navbar";
import { Separator } from "../gaya/b/_ui/separator";
import { merekRuang } from "./merek";

type JejakDetail = { path: string; label: string; kembali: () => void; anak?: string; hrefDetail?: string };
const AturJejakDetail = createContext<(detail: JejakDetail | null) => void>(() => {});

export function useJejakDetail(label: string | undefined, kembali: () => void, anak?: string, hrefDetail?: string) {
  const path = usePathname();
  const atur = useContext(AturJejakDetail);
  useEffect(() => {
    if (!label) return;
    atur({ path, label, kembali, anak, hrefDetail });
    return () => atur(null);
  }, [atur, path, label, kembali, anak, hrefDetail]);
}

function MenuAkun({ akses, ruang, onError }: { akses: Extract<Akses, { status: "aktif" }>; ruang: string; onError: () => void }) {
  const { isMobile, state } = useSidebar();
  const kecil = !isMobile && state === "collapsed";
  const nama = formatNamaOrang(akses.nama);
  const inisial = nama
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  return (
    <SidebarFooter className="group-data-[collapsible=icon]:px-1">
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu modal={isMobile}>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton size="lg" tooltip={nama + " · " + (labelPeran[akses.peran] ?? "Crew")}>
                <span className="sr-only">Menu akun </span>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground">
                  {inisial}
                </span>
                <span className="grid min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:sr-only">
                  <span className="truncate font-medium">{nama}</span>
                  <span className="text-xs">{(labelPeran[akses.peran] ?? "Crew")}</span>
                </span>
                <ChevronsUpDown className="ml-auto group-data-[collapsible=icon]:hidden" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent navigationLabel="Akun" side={kecil ? "right" : "top"}
              align={kecil ? "end" : "start"}
              className={kecil ? "w-56 max-w-(--radix-dropdown-menu-content-available-width)"
                : "w-(--radix-dropdown-menu-trigger-width) min-w-0"}>
              <DropdownMenuLabel className="flex min-w-0 items-center gap-2 p-2">
                <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground">
                  {inisial}
                </span>
                <span className="grid min-w-0 gap-0.5">
                  <span className="truncate">{nama}</span>
                  <span className="whitespace-normal text-xs font-normal text-muted-foreground">{(labelPeran[akses.peran] ?? "Crew")} · {ruang}</span>
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => {
                  void keluar().catch(onError);
                }}
              >
                <LogOut aria-hidden="true" /> Keluar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  );
}

const kunciSidebar = "ssn-sidebar-aplikasi";
const bacaSidebar = () => localStorage.getItem(kunciSidebar) === "terbuka";
const sidebarAwal = () => false;

function pantauSidebar(ubah: () => void) {
  window.addEventListener(kunciSidebar, ubah);
  window.addEventListener("storage", ubah);
  return () => {
    window.removeEventListener(kunciSidebar, ubah);
    window.removeEventListener("storage", ubah);
  };
}

function TombolSidebar() {
  const { isMobile, open, openMobile, setOpenMobile } = useSidebar();
  return (
    <Button type="button" data-sidebar="trigger" variant="ghost" size="icon" className="h-7 w-7"
      aria-label="Buka atau tutup menu" aria-expanded={isMobile ? openMobile : open}
      onClick={() => {
        if (isMobile) {
          setOpenMobile(!openMobile);
        } else {
          localStorage.setItem(kunciSidebar, open ? "tertutup" : "terbuka");
          window.dispatchEvent(new Event(kunciSidebar));
        }
      }}>
      <PanelLeft />
    </Button>
  );
}

export function WorkspaceShell({
  children,
  space,
  areas,
}: {
  children: ReactNode;
  space: Workspace;
  areas: Workspace[];
}) {
  const pathname = usePathname();
  const akses = useAkses();
  const [logoutError, setLogoutError] = useState(false);
  const [jejakDetail, aturJejak] = useState<JejakDetail | null>(null);
  const detail = jejakDetail?.path === pathname ? jejakDetail : null;
  const item = menuItems(space).find((item) => item.path === pathname);
  const screen = pathname === "/outlet/spk/" ? "Tanda tangan SPK" : item?.name ?? (pathname.startsWith("/outlet/pengumuman") ? "Pengumuman" : space.home);
  const group = item?.group.children || item?.group.subgroups ? item.group : undefined;
  const menuGrup = group?.children;
  const menuPertama = menuGrup?.[0] ?? group?.subgroups?.[0]?.children[0];
  const subgroup = item?.subgroup;
  const ck = space.slug === centralKitchen.slug;
  const ruangOutlet = space.slug === outlet.slug;
  const tampilPilihOutlet = ruangOutlet && !["Daftar Outlet", "Supplier", "Monitoring Inventory"].includes(screen);
  const gayaTautan = "truncate hover:underline focus-visible:underline underline-offset-4";
  const beranda = menuPath(space, space.home);
  const sidebarTerbuka = useSyncExternalStore(pantauSidebar, bacaSidebar, sidebarAwal);
  return (
    <div data-template="b" data-merek={merekRuang(space.slug, akses)}>
      {(ruangOutlet || space.slug === crew.slug) && akses.status === "aktif" && akses.teamOutlet &&
        <PengingatWajib membaca={pathname.startsWith("/outlet/pengumuman")} />}
      <SidebarProvider
        open={sidebarTerbuka}
        className="h-dvh"
        style={{ "--sidebar-width-icon": "3.25rem" } as CSSProperties}
      >
        <Sidebar collapsible="icon" variant="inset">
          <SidebarHeader className="pb-3 group-data-[collapsible=icon]:gap-5 group-data-[collapsible=icon]:px-1">
            <WorkspaceBrand space={space} areas={areas} />
          </SidebarHeader>
          <MenuLinks space={space} current={screen} />

          {akses.status === "aktif" && <MenuAkun akses={akses} ruang={space.name} onError={() => setLogoutError(true)} />}
        </Sidebar>
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden outline-none md:ring-1 md:ring-foreground/10">
          <header className="flex shrink-0 flex-wrap items-center gap-1 border-b px-3 py-2 sm:h-14 sm:flex-nowrap sm:gap-3 sm:px-4 sm:py-0">
            <TombolSidebar />
            <Separator orientation="vertical" className="hidden h-4 data-vertical:self-center sm:block" />
            <Breadcrumb
              aria-label="Jejak halaman"
              className="order-last w-full min-w-0 sm:order-none sm:w-auto"
            >
              <BreadcrumbList className={"flex-nowrap gap-0.5 whitespace-nowrap [&_[data-slot=breadcrumb-separator]>svg]:size-2.5 sm:[&_[data-slot=breadcrumb-separator]>svg]:size-3.5 text-xs sm:gap-1.5 sm:text-sm" +
                (detail ? " max-sm:gap-0 max-sm:[&_[data-slot=breadcrumb-separator]>svg]:size-2" : "") +
                (detail?.anak ? " max-sm:flex-wrap" : "")}>
                {(screen !== space.home || item) && (
                  <>
                    <BreadcrumbItem className={detail ? "shrink-0" : "min-w-0"}>
                      <BreadcrumbLink className={gayaTautan} render={<Link href={beranda} />}>
                        {space.name}
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                  </>
                )}
                {group && menuPertama && (
                  <>
                    <BreadcrumbItem className={detail ? "shrink-0" : "min-w-0"}>
                      {ck ? (
                        <DropdownMenu modal={false}>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              className={"inline-flex min-w-0 items-center gap-0.5 rounded-md px-1 py-0.5 underline-offset-4 hover:bg-muted hover:text-foreground hover:underline focus-visible:underline data-[state=open]:bg-muted data-[state=open]:text-foreground data-[state=open]:underline" +
                                (detail ? " max-sm:px-0" : "")}
                              title={group.name}
                            >
                              <span className="truncate">{group.name}</span>
                              <ChevronDown aria-hidden className={detail ? "hidden size-3 shrink-0 sm:block" : "size-3 shrink-0"} />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="min-w-44">
                            {menuGrup?.map((nama) => (
                              <DropdownMenuItem key={nama} asChild>
                                <Link
                                  href={menuPath(space, nama)}
                                  aria-current={nama === screen ? "page" : undefined}
                                  className="aria-[current=page]:bg-muted aria-[current=page]:font-semibold"
                                >
                                  {nama}
                                </Link>
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <BreadcrumbLink className={gayaTautan} title={group.name}
                          render={<Link href={menuPath(space, menuPertama)} />}>
                          {group.name}
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                  </>
                )}
                {subgroup && (
                  <>
                    <BreadcrumbItem className="min-w-0">
                      <BreadcrumbLink className={gayaTautan} render={<Link href={menuPath(space, subgroup.children[0]!)} />}>
                        {subgroup.name}
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                  </>
                )}
                {detail && item && (
                  <>
                    <BreadcrumbItem className="shrink-0">
                      <BreadcrumbLink className={gayaTautan} render={
                        <Link href={item.path} onNavigate={(e) => {
                          e.preventDefault();
                          detail.kembali();
                        }} />
                      }>{screen}</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                  </>
                )}
                {detail?.anak && detail.hrefDetail && <>
                  <BreadcrumbItem className="min-w-0">
                    <BreadcrumbLink className={gayaTautan} render={<Link href={detail.hrefDetail} />}>
                      {detail.label}
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                </>}
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage className="truncate font-semibold" title={detail?.anak ?? detail?.label ?? screen}>
                    {detail?.anak ?? detail?.label ?? screen}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            {tampilPilihOutlet ? (
              <div className="flex min-w-0 flex-1 items-center justify-end gap-1 sm:ms-auto sm:flex-none sm:justify-normal sm:gap-3">
                <PilihanOutletNavbar tampil={tampilPilihOutlet} />
                <MenuSearch space={space} tanpaJarakKiri />
                {akses.status === "aktif" && <LoncengPengumuman penerima={akses.teamOutlet} />}
                <ThemeToggle />
              </div>
            ) : (
              <>
                <MenuSearch space={space} />
                {akses.status === "aktif" && <LoncengPengumuman penerima={akses.teamOutlet} />}
                <ThemeToggle />
              </>
            )}
            {akses.status !== "aktif" && (
              <Link href="/masuk/" className="text-xs underline">
                Masuk (Head Office/CK)
              </Link>
            )}
          </header>
          {logoutError && <p role="alert">Gagal keluar. Coba lagi.</p>}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 p-4 md:px-6">
              <AturJejakDetail.Provider value={aturJejak}>{children}</AturJejakDetail.Provider>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
