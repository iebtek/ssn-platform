"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
import { alamatLama, berandaTerpisah, menuPath, namaMenuGrup, outlet, type Workspace } from "./workspaces";
import { useAkses } from "../masuk/sesi";
import { merekRuang } from "../_kerangka/merek";
import { IkonMenu } from "./menu-ikon";
import { SubgrupMenu, usePanelSubgrup } from "./menu-ciut";
import { DaftarMenu, tampilkanMenuAktif } from "./menu-gulir";

const workspaceIcons = {
  "central-kitchen": ChefHat,
  outlet: Users,
  [outlet.slug]: Store,
  "head-office": Building2,
};

export function LegacyBadge() {
  return (
      <span className="ssn-sidebar-copy shrink-0 rounded border px-1 text-[0.625rem] leading-4 text-muted-foreground">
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
        className="workspace-logo relative rounded-md focus-visible:outline-2"
        data-snara={snara || lokasiDitunggu}
      >
        <span className="workspace-logo-full flex h-16 items-center" aria-hidden={compact}>
          {lokasiDitunggu ? <span data-logo={compact ? undefined : "menunggu"} className="h-16 w-[125px]" /> : snara ? (
            <Image src="/brand/logo-snara-food-panjang.png" alt={compact ? "" : usaha} width={620} height={208} unoptimized className="h-[42px] w-[125px]" />
          ) : (
            <Image src="/brand/logo.png" alt={compact ? "" : usaha} width={920} height={470} unoptimized className="h-16 w-auto rounded-md object-contain" />
          )}
        </span>
        {!isMobile && <span className="workspace-logo-compact" aria-hidden={!compact}>
          {lokasiDitunggu ? <span data-logo={compact ? "menunggu" : undefined} className="block size-8" /> : snara ? (
            <Image src="/brand/logo-snara-food-simbol.png" alt={compact ? usaha : ""} width={32} height={32} unoptimized />
          ) : (
            <Image src="/brand/maskot.png" alt={compact ? "Kepala maskot Seblak Ngambek" : ""} width={32} height={32} unoptimized className="rounded-md" />
          )}
        </span>}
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
                <span aria-hidden={compact} className="workspace-copy ssn-sidebar-copy flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold">{space.name} </span>
                  <span className="whitespace-nowrap text-xs text-muted-foreground">{space.subtitle}</span>
                </span>
                <ChevronsUpDown className="workspace-chevron ssn-sidebar-copy ml-auto text-muted-foreground" />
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
      <span className="ssn-sidebar-copy">{name}</span>
    </>
  );
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        tooltip={name}
        isActive={aktif}
        className={"ssn-sidebar-menu-button max-md:h-11" + (anak
          ? " ssn-menu-child focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-4 focus-visible:outline-sidebar-ring"
          : "")}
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

function LabelGrup({ nama, ciut }: { nama: string; ciut: boolean }) {
  const [tampil, setTampil] = useState(!ciut);
  const teks = useRef<HTMLSpanElement>(null);
  if (!ciut && !tampil) setTampil(true);
  useLayoutEffect(() => {
    if (!ciut || !tampil) return;
    const animasi = teks.current?.getAnimations() ?? [];
    let berlaku = true;
    void Promise.allSettled(animasi.map((gerak) => gerak.finished)).then(() => {
      if (berlaku) setTampil(false);
    });
    return () => { berlaku = false; };
  }, [ciut, tampil]);
  return tampil ? <span ref={teks} className="ssn-sidebar-copy">{nama}</span> : null;
}

export function MenuLinks({ space, current }: { space: Workspace; current: string }) {
  const { state, isMobile } = useSidebar();
  const ciut = state === "collapsed" && !isMobile;
  const grup = space.groups.filter((group) => namaMenuGrup(group).length > 0);
  const kendali = usePanelSubgrup(ciut, space.slug);
  return (
    <DaftarMenu kunci={[space.slug, current, ...grup.flatMap(namaMenuGrup)].join("|")}>
      <nav aria-label={"Menu " + space.name} className="ssn-sidebar-nav flex shrink-0 flex-col gap-3">
        {berandaTerpisah(space) && (
          <SidebarGroup data-beranda>
            <SidebarGroupLabel><LabelGrup nama="Ruang kerja" ciut={ciut} /></SidebarGroupLabel>
            <SidebarMenu>
              <BarisMenu space={space} name={space.home} current={current} />
            </SidebarMenu>
          </SidebarGroup>
        )}
        {grup.map((group) => {
          const berlabel = !!(group.children || group.subgroups);
          return (
            <SidebarGroup key={space.slug + group.name}>
              <SidebarGroupLabel data-tanpa-judul={!berlabel || undefined}>
                {berlabel && <LabelGrup nama={group.name} ciut={ciut} />}
              </SidebarGroupLabel>
              <SidebarMenu aria-label={group.name}>
                {(berlabel ? group.children ?? [] : [group.name]).map((name) => (
                  <BarisMenu key={name} space={space} name={name} current={current} legacy={group.legacy} />
                ))}
                {group.subgroups?.map((subgroup) => (
                  <SubgrupMenu key={subgroup.name} space={space} grup={subgroup} current={current} kendali={kendali} ciut={ciut}>
                    {subgroup.children?.map((name) => (
                      <BarisMenu key={name} space={space} name={name} current={current} anak />
                    ))}
                  </SubgrupMenu>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          );
        })}
      </nav>
    </DaftarMenu>
  );
}
