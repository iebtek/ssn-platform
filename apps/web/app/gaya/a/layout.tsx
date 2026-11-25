// satnaing/shadcn-admin · src/components/layout/{authenticated-layout,app-sidebar,header}.tsx
"use client";
import { MenuSearch } from "../menu-search";
import type { ReactNode } from "react";
import Link from "next/link";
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
import { Separator } from "@ssn/ui/components/separator";
import { destinations, GalleryLink, MenuLinks, useScreen, WorkspaceBrand } from "../navigation";

export default function Layout({ children }: { children: ReactNode }) {
  const screen = useScreen("a");
  return (
    <div data-template="a">
      <SidebarProvider>
        <Sidebar variant="inset" collapsible="icon">
          <SidebarHeader>
            <WorkspaceBrand />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Umum</SidebarGroupLabel>
              <MenuLinks option="a" />
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <GalleryLink />
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="@container/content min-w-0">
          <header className="z-10 h-16">
            <div className="relative flex h-full items-center gap-3 p-4 sm:gap-4">
              <SidebarTrigger variant="outline" className="max-md:scale-125" />
              <Separator orientation="vertical" className="h-6" />
              {screen === "Beranda CK" && (
                <nav
                  aria-label="Navigasi atas"
                  className="hidden items-center space-x-4 md:flex lg:space-x-6"
                >
                  {destinations.map((item) => (
                    <Link
                      className={
                        item.name === screen
                          ? "text-sm font-medium"
                          : "text-sm font-medium text-muted-foreground"
                      }
                      key={item.path}
                      href={"/gaya/a/" + item.path}
                    >
                      {item.name}
                    </Link>
                  ))}
                </nav>
              )}
              <MenuSearch option="a" alignStart={screen !== "Beranda CK"} />
              <span
                className={
                  (screen === "Beranda CK" ? "" : "ms-auto ") +
                  "flex size-8 items-center justify-center rounded-full bg-muted text-sm"
                }
                aria-label="Inventory"
              >
                IN
              </span>
            </div>
          </header>
          <div className="px-4 py-6 @7xl/content:mx-auto @7xl/content:w-full @7xl/content:max-w-7xl">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
