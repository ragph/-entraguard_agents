import { Link } from "react-router-dom";
import { Bell, Menu, Search, LogOut, Sun, Moon, UserCircle, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth";
import { useColorMode } from "@/lib/colorMode";
import { useCommandMenu } from "@/components/CommandMenu";

export function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const { session, logout, isAdmin } = useAuth();
  const { mode, toggle } = useColorMode();
  const cmd = useCommandMenu();

  return (
    <header className="flex h-16 items-center gap-3 border-b border-border/70 bg-card/60 px-4 backdrop-blur-sm sm:px-6">
      <button
        className="rounded-md p-2 text-muted-foreground hover:bg-accent lg:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <button
        onClick={cmd.open}
        aria-label="Open command menu"
        className="hidden h-10 max-w-sm flex-1 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm text-muted-foreground transition-colors hover:bg-accent sm:flex"
      >
        <Search className="h-4 w-4" />
        <span>Search or jump to…</span>
        <kbd className="ml-auto hidden items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground md:inline-flex">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          onClick={toggle}
        >
          {mode === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>

        {/* Notifications — honest empty state until real notifications ship */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Notifications">
              <Bell className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
            <div className="px-2.5 py-6 text-center text-sm text-muted-foreground">
              You're all caught up.
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="ml-1 flex items-center gap-2.5 rounded-md p-1 pr-2 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Account menu"
            >
              <Avatar name={session?.user.email ?? "?"} className="h-8 w-8" />
              <div className="hidden text-left leading-tight sm:block">
                <p className="text-sm font-medium">{session?.user.email}</p>
                <Badge
                  variant={isAdmin ? "default" : "neutral"}
                  className="mt-0.5 px-1.5 py-0 text-[10px] font-medium tracking-normal"
                >
                  {session?.user.role}
                </Badge>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{session?.user.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {!isAdmin && (
              <DropdownMenuItem asChild>
                <Link to="/profile"><UserCircle className="h-4 w-4 text-muted-foreground" /> Profile</Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
              <Link to="/change-password"><KeyRound className="h-4 w-4 text-muted-foreground" /> Change password</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => logout()} className="text-destructive focus:text-destructive">
              <LogOut className="h-4 w-4" /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
