// Kiranism/next-shadcn-dashboard-starter · src/app/dashboard/layout.tsx + src/components/layout/{app-sidebar,header}.tsx
"use client";
import { useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { labelPeran } from "@ssn/domain/peran";
import { useAkses, keluar, type Akses } from "../masuk/sesi";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import { MenuSearch } from "./menu-search";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./b/_ui/breadcrumb";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@ssn/ui/components/sidebar";
import { MenuLinks, WorkspaceBrand } from "./navigation";
import { usePathname } from "next/navigation";
import { menuItems, menuPath, type Workspace } from "./workspaces";
import { ThemeToggle } from "./theme-toggle";
import { Separator } from "./b/_ui/separator";

function MenuAkun({ akses, onError }: { akses: Extract<Akses, { status: "aktif" }>; onError: () => void }) {
  const { isMobile } = useSidebar();
  const inisial = akses.nama
    .trim()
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
              <SidebarMenuButton size="lg" tooltip={akses.nama + " · " + (labelPeran[akses.peran] ?? "Crew")}>
                <span className="sr-only">Menu akun </span>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground">
                  {inisial}
                </span>
                <span className="grid min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:sr-only">
                  <span className="truncate font-medium">{akses.nama}</span>
                  <span className="text-xs">{(labelPeran[akses.peran] ?? "Crew")}</span>
                </span>
                <ChevronsUpDown className="ml-auto group-data-[collapsible=icon]:hidden" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent navigationLabel="Akun" side="top" align="start">
              <DropdownMenuLabel>
                {akses.nama} · {(labelPeran[akses.peran] ?? "Crew")}
              </DropdownMenuLabel>
              <DropdownMenuItem
                onSelect={() => {
                  void keluar().catch(onError);
                }}
              >
                Keluar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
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
  const item = menuItems(space).find((item) => item.path === pathname);
  const screen = item?.name ?? space.home;
  const group = item?.group.children && item.group.name;
  return (
    <div data-template="b">
      <SidebarProvider
        defaultOpen={false}
        className="h-dvh"
        style={{ "--sidebar-width-icon": "3.25rem" } as CSSProperties}
      >
        <Sidebar collapsible="icon" variant="inset">
          <SidebarHeader className="group-data-[collapsible=icon]:px-1">
            <WorkspaceBrand space={space} areas={areas} />
          </SidebarHeader>
          <SidebarContent className="overflow-x-hidden">
            <SidebarGroup className="group-data-[collapsible=icon]:px-1">
              <SidebarGroupLabel>Ruang kerja</SidebarGroupLabel>
              <MenuLinks space={space} current={screen} />
            </SidebarGroup>
          </SidebarContent>

          {akses.status === "aktif" && <MenuAkun akses={akses} onError={() => setLogoutError(true)} />}
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden outline-none md:ring-1 md:ring-foreground/10">
          <header className="flex shrink-0 flex-wrap items-center gap-1 border-b px-3 py-2 sm:h-14 sm:flex-nowrap sm:gap-3 sm:px-4 sm:py-0">
            <SidebarTrigger />
            <Separator orientation="vertical" className="hidden h-4 data-vertical:self-center sm:block" />
            <Breadcrumb
              aria-label="Jejak halaman"
              className="order-last w-full min-w-0 sm:order-none sm:w-auto"
            >
              <BreadcrumbList className="flex-nowrap gap-0.5 whitespace-nowrap [&_[data-slot=breadcrumb-separator]>svg]:size-2.5 sm:[&_[data-slot=breadcrumb-separator]>svg]:size-3.5 text-xs sm:gap-1.5 sm:text-sm">
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbLink className="truncate" render={<Link href={menuPath(space, space.home)} />}>
                    {space.name}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                {group && (
                  <>
                    <BreadcrumbItem className="min-w-0">
                      <span className="truncate" title={group}>
                        {group}
                      </span>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                  </>
                )}
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage className="truncate font-semibold" title={screen}>
                    {screen}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <MenuSearch space={space} />
            <ThemeToggle />
            {akses.status !== "aktif" && (
              <Link href="/masuk/" className="text-xs underline">
                Masuk (Head Office/CK)
              </Link>
            )}
          </header>
          {logoutError && <p role="alert">Gagal keluar. Coba lagi.</p>}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
            <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 md:px-6">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
