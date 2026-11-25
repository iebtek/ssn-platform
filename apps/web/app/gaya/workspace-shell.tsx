// Kiranism/next-shadcn-dashboard-starter · src/app/dashboard/layout.tsx + src/components/layout/{app-sidebar,header}.tsx
"use client";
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
  SidebarTrigger,
} from "@ssn/ui/components/sidebar";
import { MenuLinks, WorkspaceBrand } from "./navigation";
import { usePathname } from "next/navigation";
import { centralKitchen, menuItems, menuPath, workspaces } from "./workspaces";
import { ThemeToggle } from "./theme-toggle";
import { Separator } from "./b/_ui/separator";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const space = workspaces.find((item) => pathname.split("/")[1] === item.slug) ?? centralKitchen;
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
            <WorkspaceBrand space={space} />
          </SidebarHeader>
          <SidebarContent className="overflow-x-hidden">
            <SidebarGroup className="group-data-[collapsible=icon]:px-1">
              <SidebarGroupLabel>Ruang kerja</SidebarGroupLabel>
              <MenuLinks space={space} current={screen} />
            </SidebarGroup>
          </SidebarContent>

          <SidebarRail />
        </Sidebar>
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden outline-none md:ring-1 md:ring-foreground/10">
          <header className="flex h-14 shrink-0 items-center gap-1 border-b px-2 sm:gap-3 sm:px-4">
            <SidebarTrigger />
            <Separator orientation="vertical" className="hidden h-4 data-vertical:self-center sm:block" />
            <Breadcrumb aria-label="Jejak halaman" className="min-w-0">
              <BreadcrumbList className="flex-nowrap gap-0.5 whitespace-nowrap [&_[data-slot=breadcrumb-separator]>svg]:size-2.5 sm:[&_[data-slot=breadcrumb-separator]>svg]:size-3.5 text-xs sm:gap-1.5 sm:text-sm">
                <BreadcrumbItem className="shrink-0">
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
                <BreadcrumbItem className="min-w-0 shrink-0">
                  <BreadcrumbPage className="truncate font-semibold" title={screen}>
                    {screen}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <MenuSearch space={space} />
            <ThemeToggle />
          </header>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
            <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 md:px-6">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
