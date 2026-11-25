"use client";

import Link from "next/link";
import { useState } from "react";
import { Boxes, LayoutDashboard, ReceiptText, Soup } from "lucide-react";
import { Dashboard } from "./dashboard";
import { InvoiceForm } from "./invoice";
import { StockList } from "./stock-list";

const themes = [
  { id: "A", name: "Bersih Netral" },
  { id: "B", name: "Hangat" },
  { id: "C", name: "Padat Data" },
  { id: "D", name: "Pusat Kendali" },
  { id: "E", name: "Buku Stok" },
] as const;

const screens = [
  { id: "dashboard", label: "Beranda CK", mobileLabel: "Beranda CK", icon: LayoutDashboard },
  { id: "stock", label: "Daftar Stok", mobileLabel: "Daftar Stok", icon: Boxes },
  { id: "invoice", label: "Faktur Pembelian", mobileLabel: "Faktur", icon: ReceiptText },
] as const;

type Theme = (typeof themes)[number]["id"];
type Screen = (typeof screens)[number]["id"];

export function StylePreview({
  initialTheme = "D",
  initialScreen = "dashboard",
}: {
  initialTheme?: Theme;
  initialScreen?: Screen;
}) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [screen, setScreen] = useState<Screen>(initialScreen);

  function navigate(next: Screen) {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="preview" data-theme={theme}>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><Soup /></span>
          <div><strong>SSN Platform</strong><span>Central Kitchen</span></div>
        </div>
        <nav className="navigation" aria-label="Menu Central Kitchen">
          {screens.map(({ id, label, mobileLabel, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-current={screen === id ? "page" : undefined}
              onClick={() => navigate(id)}
            >
              <Icon aria-hidden="true" />
              <span className="nav-full">{label}</span>
              <span className="nav-short">{mobileLabel}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="workspace">
        <header className="theme-bar">
          <div className="theme-caption">
            <strong>Pratinjau Gaya</strong>
            <span className="active-theme-name">{themes.find((option) => option.id === theme)?.name}</span>
            <span>Data Fiktif</span>
            <Link href="/gaya/stok/" className="text-xs underline underline-offset-2">Coba versi shadcn</Link>
          </div>
          <fieldset className="theme-options">
            <legend className="sr-only">Pilih Gaya Tampilan</legend>
            {themes.map(({ id, name }) => (
              <label key={id} className="theme-option">
                <input
                  type="radio"
                  name="tema"
                  value={id}
                  checked={theme === id}
                  onChange={() => setTheme(id)}
                  className="sr-only"
                  aria-label={`${id} — ${name}`}
                />
                <span className="theme-letter">{id}</span>
                <span className="theme-name">{name}</span>
              </label>
            ))}
          </fieldset>
        </header>
        <main className="content">
          {screen === "dashboard" && <Dashboard />}
          <div hidden={screen !== "stock"}><StockList /></div>
          <div hidden={screen !== "invoice"}><InvoiceForm theme={theme} /></div>
        </main>
      </div>
    </div>
  );
}
