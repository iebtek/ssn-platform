"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Building2, Check, ChefHat, ChevronRight, ChevronsUpDown, Store, Users } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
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
import { alamatLama, berandaTerpisah, menuPath, namaMenuGrup, outlet, type MenuGroup, type Workspace } from "./workspaces";
import { useAkses } from "../masuk/sesi";
import { merekRuang } from "../_kerangka/merek";
import { IkonMenu } from "./menu-ikon";
import { SubgrupCiut, usePanelSubgrup } from "./menu-ciut";
import { DaftarMenu, tampilkanMenuAktif } from "./menu-gulir";

const workspaceIcons = {
  "central-kitchen": ChefHat,
  outlet: Users,
  [outlet.slug]: Store,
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
  const merek = merekRuang(space.slug, akses);
  const lokasiDitunggu = merek === "menunggu";
  const snara = merek === "snara";
  const usaha = snara ? "Snara Food" : "Seblak Ngambek";
  return (
    <>
      <Link
        href={menuPath(space, space.home)}
        aria-label={lokasiDitunggu ? space.home : "Logo " + usaha + " · " + space.home}
        onClick={() => setOpenMobile(false)}
        data-compact={compact}
        className="workspace-logo flex w-fit max-w-full items-center rounded-md focus-visible:outline-2"
      >
        <span className="workspace-logo-full flex h-16 items-center" aria-hidden={compact}>
          {lokasiDitunggu ? <span data-logo="menunggu" className="h-16 w-[125px]" /> : snara ? (
            <Image src="/brand/logo-snara-food-panjang.png" alt="Snara Food" width={620} height={208} unoptimized className="h-[42px] w-[125px]" />
          ) : (
            <Image src="/brand/logo.png" alt="Seblak Ngambek" width={920} height={470} unoptimized className="h-16 w-auto rounded-md object-contain" />
          )}
        </span>
        <span className="workspace-logo-compact" aria-hidden={!compact}>
          {lokasiDitunggu ? <span data-logo="menunggu" className="size-8" /> : snara ? (
            <Image src="/brand/logo-snara-food-simbol.png" alt="Snara Food" width={32} height={32} unoptimized />
          ) : (
            <Image src="/brand/maskot.png" alt="Kepala maskot Seblak Ngambek" width={32} height={32} unoptimized className="rounded-md" />
          )}
        </span>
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
                <span className="workspace-copy flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold">{space.name} </span>
                  <span className="whitespace-nowrap text-xs text-muted-foreground">{space.subtitle}</span>
                </span>
                <ChevronsUpDown className="workspace-chevron ml-auto text-muted-foreground" />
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
                      onClick={() => {
                        setOpenMobile(false);
                        window.dispatchEvent(new Event(tampilkanMenuAktif));
                      }}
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
        className={"ssn-sidebar-menu-button max-md:h-11" + (anak ? " ssn-menu-child" : "")}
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
        className={"ssn-sidebar-menu-button max-md:h-11" + (berisiAktif ? " [&>svg:first-child]:text-sidebar-accent-foreground" : "")}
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

const isiGrup = (group: MenuGroup) =>
  group.children || group.subgroups ? (group.children ?? []) : [group.name];

function MenuCiut({ space, current }: { space: Workspace; current: string }) {
  const kendali = usePanelSubgrup();
  return (
    <>
      {berandaTerpisah(space) && (
        <SidebarGroup className="px-1 py-0">
          <SidebarMenu>
            <BarisMenu space={space} name={space.home} current={current} />
          </SidebarMenu>
        </SidebarGroup>
      )}
      {space.groups
        .filter((group) => namaMenuGrup(group).length > 0)
        .map((group) => (
          <SidebarGroup key={group.name} className="px-1 py-0">
            <SidebarMenu aria-label={group.name} className="mt-1.5 w-8 border-t border-sidebar-border pt-1.5">
              {isiGrup(group).map((name) => (
                <BarisMenu key={name} space={space} name={name} current={current} legacy={group.legacy} />
              ))}
              {group.subgroups?.map((subgroup) => (
                <SubgrupCiut key={subgroup.name} space={space} grup={subgroup} current={current} kendali={kendali} />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
    </>
  );
}

export function MenuLinks({ space, current }: { space: Workspace; current: string }) {
  const { state, isMobile } = useSidebar();
  const ciut = state === "collapsed" && !isMobile;
  const grup = space.groups.filter((group) => namaMenuGrup(group).length > 0);
  return (
    <DaftarMenu kunci={[space.slug, current, ...grup.flatMap(namaMenuGrup)].join("|")}>
      <div className="ssn-sidebar-nav-switch">
        {[
        <nav key="terbuka" aria-label={"Menu " + space.name} aria-hidden={ciut} inert={ciut} className="ssn-sidebar-nav ssn-sidebar-nav-terbuka flex shrink-0 flex-col gap-3">
          {berandaTerpisah(space) && (
            <SidebarGroup>
              <SidebarGroupLabel>Ruang kerja</SidebarGroupLabel>
              <SidebarMenu>
                <BarisMenu space={space} name={space.home} current={current} />
              </SidebarMenu>
            </SidebarGroup>
          )}
          {grup.map((group) => (
            <SidebarGroup key={space.slug + group.name}>
              {(group.children || group.subgroups) && <SidebarGroupLabel>{group.name}</SidebarGroupLabel>}
              <SidebarMenu aria-label={group.name}>
                {isiGrup(group).map((name) => (
                  <BarisMenu key={name} space={space} name={name} current={current} legacy={group.legacy} />
                ))}
                {group.subgroups?.map((subgroup) => (
                  <Subgrup key={subgroup.name} space={space} grup={subgroup} current={current} />
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>,
        ...(!isMobile ? [
          <nav key="ciut" aria-label={"Menu " + space.name} aria-hidden={!ciut} inert={!ciut} className="ssn-sidebar-nav ssn-sidebar-nav-ciut ssn-sidebar-nav-ciut-silang shrink-0 pt-2 pb-1.5">
            <MenuCiut key={space.slug} space={space} current={current} />
          </nav>,
        ] : []),
        ].sort((a, b) => Number(b.key === (ciut ? "ciut" : "terbuka")) - Number(a.key === (ciut ? "ciut" : "terbuka")))}
      </div>
    </DaftarMenu>
  );
}
