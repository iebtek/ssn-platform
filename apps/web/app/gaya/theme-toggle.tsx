"use client";
import { useEffect } from "react";
import { SunMoon } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";

function toggleTheme(origin?: { clientX: number; clientY: number }) {
  const root = document.documentElement;
  function apply() {
    const dark = root.classList.toggle("dark");
    try {
      localStorage.setItem("ssn-theme", dark ? "dark" : "light");
    } catch {
      /* Theme still works for this visit. */
    }
  }
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }
  root.style.setProperty("--x", origin ? origin.clientX + "px" : "50%");
  root.style.setProperty("--y", origin ? origin.clientY + "px" : "50%");
  document.startViewTransition(apply);
}
export function ThemeToggle() {
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey &&
        event.key.toLowerCase() === "d" &&
        !(
          event.target instanceof HTMLElement &&
          event.target.closest("input, textarea, select, [contenteditable=true]")
        )
      ) {
        event.preventDefault();
        toggleTheme();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Ganti tema terang atau gelap"
          className="shrink-0 text-muted-foreground hover:text-foreground"
          onClick={toggleTheme}
        >
          <SunMoon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Ganti tema · ⌘⇧D</TooltipContent>
    </Tooltip>
  );
}
