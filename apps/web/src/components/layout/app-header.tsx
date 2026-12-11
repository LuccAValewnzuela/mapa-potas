import { useMe, useLogout } from "@/hooks/use-auth";
import { userAvatarUrl } from "@/lib/api";
import { cn } from "cn";
import { LogOutIcon, MenuIcon, UserRound, XIcon } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useLoginDialog } from "../auth/login-dialog-context";
import { UserAvatar } from "../user-avatar";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

const APP_TITLE = "Mapa potas";

function navLinkClassName({ isActive }: { isActive: boolean }) {
  return cn(
    "inline-flex items-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
    isActive
      ? "bg-secondary text-secondary-foreground"
      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
  );
}

export function AppHeader() {
  const me = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  const { openLoginDialog } = useLoginDialog();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const user = me.data ?? null;

  const navItems = [
    { to: "/", label: "Mapa" },
    { to: "/ranking", label: "Ranking" },
    ...(user ? [{ to: "/profile", label: "Perfil" }] : []),
    ...(user?.needsLink ? [{ to: "/link", label: "Vincular" }] : []),
    ...(user?.role === "admin" && user?.status === "active"
      ? [{ to: "/admin", label: "Administración" }]
      : []),
  ];

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  function handleLogout() {
    closeMobileMenu();
    logout.mutate();
  }

  function handleLogin() {
    closeMobileMenu();
    openLoginDialog();
  }

  return (
    <header className="relative z-50 flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-card px-4 shadow-sm sm:h-16 sm:px-6">
      <span className="absolute inset-x-0 top-0 h-0.5 bg-marker" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4">
        <div className="flex min-w-0 shrink-0 items-center gap-2.5">
          <img src="/favicon.png" alt="" aria-hidden className="object-contain size-6 sm:size-7" />
          <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">
            <Link to="/">{APP_TITLE}</Link>
          </h1>
        </div>

        <nav aria-label="Navegación principal" className="hidden min-w-0 flex-1 sm:block">
          <ul className="flex flex-row items-center gap-1">
            {navItems.map((item) => (
              <li key={item.to} className="shrink-0">
                <NavLink to={item.to} end={item.to === "/"} className={navLinkClassName}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {user ? (
        <div className="hidden sm:block">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="lg" className="gap-2">
                <UserAvatar
                  displayName={user.displayName}
                  src={userAvatarUrl(user.username, user.avatarKey)}
                />
                <span className="hidden max-w-32 truncate sm:inline">{user.displayName}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                <span className="block">{user.displayName}</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  @{user.username}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={logout.isPending}
                onSelect={() => logout.mutate()}
              >
                Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <div className="hidden items-center gap-2 sm:flex">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Registrarse"
            onClick={() => navigate("/register")}
          >
            <span className="hidden sm:inline">Registrarse</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Iniciar sesión"
            onClick={openLoginDialog}
          >
            <UserRound />
            <span className="hidden sm:inline">Iniciar sesión</span>
          </Button>
        </div>
      )}

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="sm:hidden"
        aria-label="Abrir menú"
        aria-haspopup="dialog"
        aria-expanded={mobileMenuOpen}
        onClick={() => setMobileMenuOpen(true)}
      >
        <MenuIcon />
      </Button>

      <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DialogContent
          showCloseButton={false}
          className="inset-y-0 right-0 left-auto flex h-full w-[min(20rem,calc(100%-3rem))] max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none rounded-l-xl p-0 duration-200 data-open:slide-in-from-right data-closed:slide-out-to-right"
        >
          <DialogTitle className="sr-only">Navegación principal</DialogTitle>
          <DialogDescription className="sr-only">
            Navega entre páginas y gestiona tu sesión.
          </DialogDescription>

          <div className="flex items-center justify-between border-b px-4 py-3">
            <span className="text-sm font-semibold">{APP_TITLE}</span>
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Cerrar menú">
                <XIcon />
              </Button>
            </DialogClose>
          </div>

          <nav aria-label="Navegación móvil" className="flex flex-col gap-1 overflow-y-auto p-3">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(navLinkClassName({ isActive }), "w-full justify-start px-3 py-2 text-base")
                }
                onClick={closeMobileMenu}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto border-t p-3">
            {user ? (
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={logout.isPending}
                onClick={handleLogout}
              >
                <LogOutIcon />
                {logout.isPending ? "Cerrando sesión..." : "Cerrar sesión"}
              </Button>
            ) : (
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => {
                    closeMobileMenu();
                    navigate("/register");
                  }}
                >
                  Registrarse
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start"
                  onClick={handleLogin}
                >
                  <UserRound />
                  Iniciar sesión
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
