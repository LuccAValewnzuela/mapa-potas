import { useMe, useLogout } from "@/hooks/use-auth";
import { userAvatarUrl } from "@/lib/api";
import { UserRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useLoginDialog } from "../auth/login-dialog-context";
import { UserAvatar } from "../user-avatar";
import { Button } from "../ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "../ui/dropdown-menu";


const APP_TITLE = "Mapa potas";

export function AppHeader() {
    const me = useMe();
    const logout = useLogout();
    const navigate = useNavigate();
    const { openLoginDialog } = useLoginDialog();
    const user = me.data ?? null;

    return (
        <header className="relative z-50 flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-card px-4 shadow-sm sm:h-16 sm:px-6">
            <span className="absolute inset-x-0 top-0 h-0.5 bg-marker" aria-hidden="true" />
            <div className="flex min-w-0 items-center gap-2.5">
                <img src="/favicon.png" alt="" aria-hidden className="object-contain size-6 sm:size-7" />
                <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">
                    <Link to="/">
                        {APP_TITLE}
                    </Link>
                </h1>
            </div>

            {user ? (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="gap-2">
                            <UserAvatar
                                displayName={user.displayName}
                                src={userAvatarUrl(user.username, user.avatarKey)}
                                className="size-6 text-[0.6rem]"
                            />
                            <span className="hidden max-w-32 truncate sm:inline">
                                {user.displayName}
                            </span>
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
                        <DropdownMenuItem onSelect={() => navigate("/")}>Map</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => navigate("/profile")}>Profile</DropdownMenuItem>
                        {user.needsLink ? (
                            <DropdownMenuItem onSelect={() => navigate("/link")}>
                                Complete setup
                            </DropdownMenuItem>
                        ) : null}
                        {user.role === "admin" && user.status === "active" ? (
                            <DropdownMenuItem onSelect={() => navigate("/admin")}>
                                Admin
                            </DropdownMenuItem>
                        ) : null}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            disabled={logout.isPending}
                            onSelect={() => logout.mutate()}
                        >
                            Log out
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : (
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label="Register"
                        onClick={() => navigate("/register")}
                    >
                        <span className="hidden sm:inline">Register</span>
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label="Log in"
                        onClick={openLoginDialog}
                    >
                        <UserRound />
                        <span className="hidden sm:inline">Log in</span>
                    </Button>
                </div>
            )}
        </header>
    );
}
