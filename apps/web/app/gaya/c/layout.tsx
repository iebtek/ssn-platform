// shadcn-ui/ui · apps/v4/registry/new-york-v4/blocks/dashboard-01/{page,components/app-sidebar,components/site-header}.tsx
"use client";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { CirclePlus } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@ssn/ui/components/sidebar";
import { Separator } from "@ssn/ui/components/separator";
import { GalleryLink, MenuLinks, useScreen, WorkspaceBrand } from "../navigation";

function QuickCreate() {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          className="min-w-8 bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
        >
          <Link href="/gaya/c/faktur/" onClick={() => setOpenMobile(false)}>
            <CirclePlus />
            <span>Buat faktur</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const screen = useScreen("c");
  return (
    <div data-template="c">
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 72)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as CSSProperties
        }
      >
        <Sidebar variant="inset" collapsible="offcanvas">
          <SidebarHeader>
            <WorkspaceBrand compact />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <div className="flex flex-col gap-2">
                <QuickCreate />
                <MenuLinks option="c" />
              </div>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <GalleryLink />
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="min-w-0">
          <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b">
            <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
              <span className="text-base font-medium">{screen}</span>
            </div>
          </header>
          <div className="@container/main flex min-w-0 flex-1 flex-col gap-2">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
