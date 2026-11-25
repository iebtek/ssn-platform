// satnaing/shadcn-admin · src/components/search.tsx; Kiranism/next-shadcn-dashboard-starter · src/components/search-input.tsx.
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
import { destinations } from "./navigation";

export function MenuSearch({ option, alignStart = false }: { option: "a" | "b"; alignStart?: boolean }) {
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
        aria-label="Cari menu"
        onClick={() => setOpen(true)}
        className={
          option === "a"
            ? (alignStart ? "" : "ms-auto ") +
              "flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border bg-muted/25 px-2 text-sm text-muted-foreground sm:max-w-40 lg:max-w-52 xl:max-w-64"
            : "ms-auto flex h-8 items-center gap-2 rounded-lg px-2.5 text-sm text-muted-foreground sm:w-44 sm:border sm:bg-card md:w-56 lg:w-72"
        }
      >
        <Search className="size-4" />
        <span className={option === "b" ? "hidden sm:inline" : undefined}>Cari menu…</span>
        <kbd className="ms-auto hidden rounded border bg-muted px-1.5 font-mono text-xs text-foreground sm:block">
          ⌘ K
        </kbd>
      </button>
      <CommandDialog
        title="Cari menu"
        description="Pilih layar Central Kitchen."
        open={open}
        onOpenChange={setOpen}
      >
        <CommandInput placeholder="Cari menu…" />
        <CommandList>
          <CommandEmpty>Menu tidak ditemukan.</CommandEmpty>
          <CommandGroup heading="Central Kitchen">
            {destinations.map(({ name, path, icon: Icon }) => (
              <CommandItem
                key={name}
                onSelect={() => {
                  setOpen(false);
                  router.push("/gaya/" + option + "/" + path);
                }}
              >
                <Icon />
                {name}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
