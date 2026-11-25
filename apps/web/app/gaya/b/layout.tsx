// Kiranism/next-shadcn-dashboard-starter · src/app/dashboard/layout.tsx + src/components/layout/{app-sidebar,header}.tsx
"use client";
import { MenuSearch } from "../menu-search";
import type { CSSProperties, ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@ssn/ui/components/sidebar";
import { GalleryLink, MenuLinks, useScreen, WorkspaceBrand } from "../navigation";
import { Separator } from "./_ui/separator";

export default function Layout({ children }: { children: ReactNode }) {
  const screen = useScreen("b");
  return (
    <div data-template="b">
      <SidebarProvider
        defaultOpen={false}
        className="h-dvh"
        style={{ "--sidebar-width-icon": "2.375rem" } as CSSProperties}
      >
        <Sidebar collapsible="icon" variant="inset">
          <SidebarHeader className="group-data-[collapsible=icon]:px-1">
            <WorkspaceBrand />
          </SidebarHeader>
          <SidebarContent className="overflow-x-hidden">
            <SidebarGroup className="group-data-[collapsible=icon]:px-1">
              <SidebarGroupLabel>Ruang kerja</SidebarGroupLabel>
              <MenuLinks
                option="b"
                className="text-sidebar-foreground/80 hover:bg-sidebar-accent/60 data-[active=true]:bg-sidebar-accent"
              />
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <GalleryLink />
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden outline-none md:ring-1 md:ring-foreground/10">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b px-3 md:px-4">
            <SidebarTrigger />
            <Separator orientation="vertical" className="mr-3 ml-1.5 h-4 self-center" />
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="text-muted-foreground">CK</span>
              <ChevronRight className="size-3" />
              {screen}
            </div>
            <MenuSearch option="b" />
          </header>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
            <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 md:px-6">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
