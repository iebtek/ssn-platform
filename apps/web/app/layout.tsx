import type { Metadata } from "next";
import type { ReactNode } from "react";
import { WorkspaceShell } from "./gaya/workspace-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "SSN Platform · Seblak Ngambek",
  description: "Workspace Central Kitchen, Outlet dan Head Office Seblak Ngambek.",
  icons: { icon: "/brand/maskot.png", apple: "/brand/maskot.png" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.classList.toggle('dark',localStorage.getItem('ssn-theme')==='dark')}catch{}",
          }}
        />
      </head>
      <body>
        <WorkspaceShell>{children}</WorkspaceShell>
      </body>
    </html>
  );
}
