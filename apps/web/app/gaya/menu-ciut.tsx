"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@ssn/ui/components/popover";
import { SidebarMenuButton, SidebarMenuItem } from "@ssn/ui/components/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { IkonMenu } from "./menu-ikon";
import { menuPath, type MenuGroup, type Workspace } from "./workspaces";

type Panel = { nama: string; disematkan: boolean } | null;

export function usePanelSubgrup(ciut: boolean, ruang: string) {
  const [panel, aturPanel] = useState<Panel>(null);
  const [keadaan, aturKeadaan] = useState({ ciut, ruang });
  const jeda = useRef<number | undefined>(undefined);
  if (keadaan.ciut !== ciut || keadaan.ruang !== ruang) {
    aturKeadaan({ ciut, ruang });
    aturPanel(null);
  }
  const tunda = (aksi?: () => void, lama?: number) => {
    window.clearTimeout(jeda.current);
    if (aksi) jeda.current = window.setTimeout(aksi, lama);
  };
  useEffect(() => () => window.clearTimeout(jeda.current), [ciut, ruang]);
  return { panel, aturPanel, tunda };
}

export function SubgrupMenu({ space, grup, current, kendali, ciut, children }: {
  space: Workspace;
  grup: MenuGroup;
  current: string;
  kendali: ReturnType<typeof usePanelSubgrup>;
  ciut: boolean;
  children: ReactNode;
}) {
  const { panel, aturPanel, tunda } = kendali;
  const buka = ciut && panel?.nama === grup.name;
  const pemicu = useRef<HTMLButtonElement>(null);
  const isi = useRef<HTMLDivElement>(null);
  const lewatKeyboard = useRef(false);
  const kembalikanFokus = useRef(false);
  const [fokusKeyboard, aturFokusKeyboard] = useState(false);
  const berisiAktif = !!grup.children?.includes(current);
  const [bukaDaftar, setBukaDaftar] = useState(berisiAktif);
  const [menuLalu, setMenuLalu] = useState({ current, ciut });
  const [daftarTerpasang, setDaftarTerpasang] = useState(!ciut);
  if (menuLalu.current !== current || menuLalu.ciut !== ciut) {
    setMenuLalu({ current, ciut });
    if (menuLalu.ciut !== ciut || berisiAktif) setBukaDaftar(berisiAktif);
  }
  if (!ciut && !daftarTerpasang) setDaftarTerpasang(true);
  useEffect(() => {
    if (!ciut) return;
    const jeda = window.setTimeout(() => setDaftarTerpasang(false), 280);
    return () => window.clearTimeout(jeda);
  }, [ciut]);

  const tutup = () => aturPanel((lama) => (lama?.nama === grup.name ? null : lama));
  const fokusAwal = (wadah: HTMLElement | null) =>
    (wadah?.querySelector<HTMLElement>('[aria-current="page"]') ?? wadah?.querySelector<HTMLElement>("a"))?.focus();
  const bukaPanel = (keyboard: boolean) => {
    tunda();
    lewatKeyboard.current = keyboard;
    aturPanel({ nama: grup.name, disematkan: true });
    if (keyboard && buka) fokusAwal(isi.current);
  };
  const sorot = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    tunda(
      buka
        ? undefined
        : () => {
            lewatKeyboard.current = false;
            aturPanel({ nama: grup.name, disematkan: false });
          },
      120,
    );
  };
  const tinggalkan = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    tunda(() => aturPanel((lama) => (lama?.disematkan ? lama : null)), 250);
  };
  const tombolPanel = (event: KeyboardEvent<HTMLDivElement>) => {
    const daftar = [...event.currentTarget.querySelectorAll<HTMLElement>("a")];
    const kini = daftar.indexOf(document.activeElement as HTMLElement);
    const pindah = (urutan: number) => daftar[(urutan + daftar.length) % daftar.length]?.focus();
    if (event.key === "Tab") {
      if (event.shiftKey ? kini <= 0 : kini === daftar.length - 1) {
        if (event.shiftKey) event.preventDefault();
        pemicu.current?.focus();
        tutup();
      }
      return;
    }
    if (event.key === "ArrowDown") pindah(kini + 1);
    else if (event.key === "ArrowUp") pindah(kini < 0 ? -1 : kini - 1);
    else if (event.key === "Home") pindah(0);
    else if (event.key === "End") pindah(-1);
    else if (event.key === "ArrowLeft") {
      kembalikanFokus.current = true;
      tutup();
    } else return;
    event.preventDefault();
  };

  return (
    <SidebarMenuItem>
      <Popover open={buka} onOpenChange={(terbuka) => !terbuka && tutup()}>
        <Tooltip open={ciut && fokusKeyboard && !buka} onOpenChange={(terbuka) => !terbuka && aturFokusKeyboard(false)}>
          <PopoverTrigger asChild>
            <TooltipTrigger asChild>
              <SidebarMenuButton
                ref={pemicu}
                type="button"
                aria-label={grup.name}
                aria-current={ciut && berisiAktif ? "true" : undefined}
                aria-expanded={ciut ? buka : bukaDaftar}
                aria-haspopup={ciut ? "dialog" : undefined}
                data-ikon-subgrup={ciut ? grup.name : undefined}
                data-current-group={berisiAktif}
                isActive={ciut && berisiAktif}
                className="ssn-sidebar-menu-button ssn-subgrup data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                onPointerEnter={ciut ? sorot : undefined}
                onPointerLeave={ciut ? tinggalkan : undefined}
                onFocus={(event) => aturFokusKeyboard(event.currentTarget.matches(":focus-visible"))}
                onBlur={() => aturFokusKeyboard(false)}
                onClick={(event) => {
                  event.preventDefault();
                  if (!ciut) setBukaDaftar(!bukaDaftar);
                  else if (buka && panel.disematkan && event.detail > 0) tutup();
                  else bukaPanel(event.detail === 0);
                }}
                onKeyDown={(event) => {
                  if (!ciut || event.key !== "ArrowRight") return;
                  event.preventDefault();
                  bukaPanel(true);
                }}
              >
                <IkonMenu nama={grup.name} />
                <span className="ssn-sidebar-copy">{grup.name}</span>
                {ciut && berisiAktif && (
                  <span aria-hidden="true" data-tanda-aktif
                    className="absolute left-0 top-1/2 h-[22px] w-[3px] -translate-y-1/2 rounded-full bg-primary" />
                )}
              </SidebarMenuButton>
            </TooltipTrigger>
          </PopoverTrigger>
          <TooltipContent side="right">{grup.name}</TooltipContent>
        </Tooltip>
        <PopoverContent
          ref={isi}
          side="right"
          align="start"
          sideOffset={14}
          collisionPadding={8}
          aria-label={"Menu " + grup.name}
          className="max-h-(--radix-popover-content-available-height) w-60 overflow-y-auto p-1.5"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (lewatKeyboard.current) fokusAwal(event.target as HTMLElement);
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (kembalikanFokus.current) pemicu.current?.focus();
            kembalikanFokus.current = false;
          }}
          onEscapeKeyDown={() => {
            tunda();
            kembalikanFokus.current = !!panel?.disematkan || !!isi.current?.contains(document.activeElement);
          }}
          onPointerEnter={(event) => event.pointerType === "mouse" && tunda()}
          onPointerLeave={tinggalkan}
          onKeyDown={tombolPanel}
        >
          <p className="px-2.5 py-1.5 text-sm font-semibold">{grup.name}</p>
          <ul className="flex flex-col gap-0.5">
            {grup.children?.map((nama) => (
              <li key={nama}>
                <Link
                  href={menuPath(space, nama)}
                  aria-current={nama === current ? "page" : undefined}
                  className="ssn-menu-row ssn-menu-child w-full focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring"
                  onClick={() => {
                    kembalikanFokus.current = lewatKeyboard.current;
                    tutup();
                  }}
                >
                  <IkonMenu nama={nama} className="size-4 shrink-0" />
                  <span>{nama}</span>
                </Link>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
      {daftarTerpasang && (
        <div
          className="ssn-subgrup-daftar"
          data-subgrup={grup.name}
          data-open={!ciut && bukaDaftar ? "true" : undefined}
          aria-hidden={!ciut && bukaDaftar ? undefined : "true"}
          inert={!ciut && bukaDaftar ? undefined : true}
        >
          <div className="min-h-0 overflow-hidden">
            <ul className="ml-3.5 flex flex-col gap-1 border-l border-sidebar-border py-1 pl-2.5">
              {children}
            </ul>
          </div>
        </div>
      )}
    </SidebarMenuItem>
  );
}
