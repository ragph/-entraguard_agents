import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Command } from "cmdk";
import {
  LayoutDashboard,
  Receipt,
  Wallet,
  Users,
  School,
  UserCircle,
  CreditCard,
  BarChart3,
  History,
  Settings,
  Moon,
  Sun,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useColorMode } from "@/lib/colorMode";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

interface CommandMenuContextValue {
  open: () => void;
}
const Ctx = createContext<CommandMenuContextValue | null>(null);

export function useCommandMenu() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCommandMenu must be used within CommandMenuProvider");
  return ctx;
}

export function CommandMenuProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Ctx.Provider value={{ open: () => setOpen(true) }}>
      {children}
      <CommandMenu open={open} setOpen={setOpen} />
    </Ctx.Provider>
  );
}

function CommandMenu({ open, setOpen }: { open: boolean; setOpen: (o: boolean) => void }) {
  const navigate = useNavigate();
  const { isAdmin, logout } = useAuth();
  const { mode, toggle } = useColorMode();

  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  const nav = [
    { label: "Dashboard", icon: LayoutDashboard, to: "/dashboard" },
    { label: "Commissions", icon: Receipt, to: "/commissions" },
    { label: "Payouts", icon: Wallet, to: "/payouts" },
    ...(isAdmin
      ? [
          { label: "Agents", icon: Users, to: "/agents" },
          { label: "Schools", icon: School, to: "/schools" },
          { label: "Payments", icon: CreditCard, to: "/payments" },
          { label: "Reports", icon: BarChart3, to: "/reports" },
          { label: "Audit Log", icon: History, to: "/audit" },
          { label: "Settings", icon: Settings, to: "/settings" },
        ]
      : [{ label: "Profile", icon: UserCircle, to: "/profile" }]),
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Command menu</DialogTitle>
        <Command>
          <div className="border-b border-border px-3">
            <Command.Input
              placeholder="Search or jump to…"
              className="h-12 w-full bg-transparent pr-8 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <Command.List className="max-h-80 overflow-y-auto p-2">
          <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
            No results found.
          </Command.Empty>

          <Command.Group
            heading="Navigation"
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground"
          >
            {nav.map((n) => (
              <Item key={n.to} onSelect={() => run(() => navigate(n.to))}>
                <n.icon className="h-4 w-4 text-muted-foreground" />
                {n.label}
              </Item>
            ))}
          </Command.Group>

          <Command.Group
            heading="Actions"
            className="mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground"
          >
            <Item onSelect={() => run(toggle)}>
              {mode === "dark" ? <Sun className="h-4 w-4 text-muted-foreground" /> : <Moon className="h-4 w-4 text-muted-foreground" />}
              Switch to {mode === "dark" ? "light" : "dark"} mode
            </Item>
            <Item onSelect={() => run(() => logout())}>
              <LogOut className="h-4 w-4 text-muted-foreground" />
              Log out
            </Item>
          </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function Item({ children, onSelect }: { children: ReactNode; onSelect: () => void }) {
  return (
    <Command.Item
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 text-sm text-foreground data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
    >
      {children}
    </Command.Item>
  );
}
