"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ssn/ui/components/command";
import { alamatLama, berandaTerpisah, menuItems, menuPath, type Workspace } from "./workspaces";

export function MenuSearch({ space, tanpaJarakKiri }: { space: Workspace; tanpaJarakKiri?: boolean }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <>
      <button
        type="button"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={(event) => { event.currentTarget.focus(); setOpen(true); }}
        className={(tanpaJarakKiri ? "" : "ms-auto ") + "flex h-8 shrink-0 items-center gap-2 rounded-lg px-2.5 text-sm text-muted-foreground sm:w-44 sm:border sm:bg-card md:w-56 lg:w-72"}
      >
        <Search className="size-4" />
        <span className="sr-only sm:not-sr-only">Cari menu…</span>
        <kbd className="ms-auto hidden rounded border bg-muted px-1.5 font-mono text-xs text-foreground sm:block">
          ⌘ K
        </kbd>
      </button>
      <CommandDialog
        title="Cari menu"
        description={"Pilih menu " + space.name}
        open={open}
        onOpenChange={setOpen}
      >
        <CommandInput placeholder="Cari menu…" />
        <CommandList>
          <CommandEmpty>Menu tidak ditemukan.</CommandEmpty>
          <CommandGroup heading={space.name}>
            {[
              ...(berandaTerpisah(space) ? [{ name: space.home, path: menuPath(space, space.home), group: { legacy: false } }] : []),
              ...menuItems(space, false),
            ].map(({ name, path, group }) => (
              <CommandItem
                key={name}
                disabled={group.legacy && !alamatLama}
                onSelect={() => {
                  setOpen(false);
                  if (group.legacy) window.open(alamatLama, "_blank", "noopener,noreferrer");
                  else router.push(path);
                }}
              >
                <Search />
                {name}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
