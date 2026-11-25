// Kiranism/next-shadcn-dashboard-starter · src/app/dashboard/layout.tsx + src/components/layout/{app-sidebar,header}.tsx
"use client";
import { MenuSearch } from "./menu-search";
import type { CSSProperties, ReactNode } from "react";
import { ChevronRight } from "lucide-react";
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
import { centralKitchen, menuItems, workspaces } from "./workspaces";
import { ThemeToggle } from "./theme-toggle";
import { Separator } from "./b/_ui/separator";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const space = workspaces.find((item) => pathname.split("/")[1] === item.slug) ?? centralKitchen;
  const screen = menuItems(space).find((item) => item.path === pathname)?.name ?? space.home;
  return (
    <div data-template="b">
      <SidebarProvider
        defaultOpen={false}
        className="h-dvh"
        style={{ "--sidebar-width-icon": "2.375rem" } as CSSProperties}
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
          <header className="flex h-14 shrink-0 items-center gap-3 border-b px-3 md:px-4">
            <SidebarTrigger />
            <Separator orientation="vertical" className="mr-3 ml-1.5 h-4 self-center" />
            <nav aria-label="Jejak halaman" className="flex min-w-0 items-center gap-2 text-sm">
              <span className="shrink-0 text-muted-foreground">{space.name}</span>
              <ChevronRight className="size-3" />
              <span className="truncate" aria-current="page">
                {screen}
              </span>
            </nav>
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
