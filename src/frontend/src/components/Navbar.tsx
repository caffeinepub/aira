import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  ChevronDown,
  LogOut,
  Search,
  Sparkles,
  User,
} from "lucide-react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useGetCallerUserProfile } from "../hooks/useQueries";

type Page = "home" | "create" | "discover" | "library";

interface NavbarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

export default function Navbar({
  currentPage,
  onNavigate,
  searchQuery = "",
  onSearchChange,
}: NavbarProps) {
  const { login, clear, loginStatus, identity } = useInternetIdentity();
  const qc = useQueryClient();
  const { data: profile } = useGetCallerUserProfile();
  const isAuthenticated = !!identity;

  const handleLogin = async () => {
    try {
      await login();
    } catch (e: any) {
      if (e?.message === "User is already authenticated") {
        await clear();
        setTimeout(() => login(), 300);
      }
    }
  };

  const handleLogout = async () => {
    await clear();
    qc.clear();
  };

  const navLinks: { label: string; page: Page }[] = [
    { label: "Home", page: "home" },
    { label: "Create", page: "create" },
    { label: "Discover", page: "discover" },
    { label: "Library", page: "library" },
  ];

  const initials = profile?.name ? profile.name.slice(0, 2).toUpperCase() : "A";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <div className="max-w-[1120px] mx-auto px-6 h-16 flex items-center gap-6">
        {/* Logo */}
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="flex items-center gap-2 shrink-0"
          data-ocid="nav.link"
        >
          <img
            src="/assets/generated/aira-logo-transparent.dim_80x80.png"
            alt="Aira"
            className="w-8 h-8"
          />
          <span className="text-xl font-bold gradient-text">Aira</span>
        </button>

        {/* Nav Links */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <button
              type="button"
              key={link.page}
              onClick={() => onNavigate(link.page)}
              data-ocid={`nav.${link.page}.link`}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === link.page
                  ? "text-foreground bg-accent"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Search */}
        <div className="flex-1 max-w-xs ml-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search AI Videos"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              data-ocid="nav.search_input"
              className="pl-9 rounded-full bg-accent border-border text-sm h-9"
            />
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                className="relative p-2 text-muted-foreground hover:text-foreground transition-colors"
                data-ocid="nav.bell.button"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                    data-ocid="nav.user.button"
                  >
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="gradient-btn text-white text-xs font-bold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <ChevronDown className="w-3 h-3 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="bg-popover border-border"
                >
                  <DropdownMenuItem className="text-muted-foreground" disabled>
                    <User className="w-4 h-4 mr-2" />
                    {profile?.name ?? "My Account"}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={handleLogout}
                    data-ocid="nav.logout.button"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Button
              onClick={handleLogin}
              disabled={loginStatus === "logging-in"}
              data-ocid="nav.signin.button"
              className="gradient-btn text-white font-semibold rounded-full px-5 h-9 text-sm border-0"
            >
              <Sparkles className="w-4 h-4 mr-1" />
              {loginStatus === "logging-in" ? "Signing in..." : "Sign In"}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
