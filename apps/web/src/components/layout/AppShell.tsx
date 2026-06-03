import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { CommandMenuProvider } from "@/components/CommandMenu";

const TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/commissions": "Commissions",
  "/payouts": "Payouts",
  "/agents": "Agents",
  "/schools": "Schools",
  "/payments": "Payments",
  "/reports": "Reports",
  "/audit": "Audit Log",
  "/settings": "Settings",
  "/profile": "Profile",
};

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const match = Object.keys(TITLES).find((p) => pathname.startsWith(p));
    document.title = match ? `${TITLES[match]} · Meridian` : "Meridian";
  }, [pathname]);

  return (
    <CommandMenuProvider>
      <div className="flex h-full">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar onMenuClick={() => setSidebarOpen(true)} />
          <main className="flex-1 overflow-auto bg-muted/30 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </CommandMenuProvider>
  );
}
