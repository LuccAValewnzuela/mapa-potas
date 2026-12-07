import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLink, useLinkableUsers, useMe } from "@/hooks/use-auth";
import { isApiError } from "@/lib/api";
import { cn } from "cn";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  Loader2Icon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

const PAGE_SIZE = 10;

export function LinkPage() {
  const me = useMe();
  const linkable = useLinkableUsers();
  const link = useLink();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const users = useMemo(() => linkable.data ?? [], [linkable.data]);
  const error = link.error ?? linkable.error;
  const errorMessage = error
    ? isApiError(error)
      ? error.message
      : "Could not load pending users"
    : null;

  const filteredUsers = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return users;
    return users.filter((user) => user.username.toLowerCase().includes(term));
  }, [query, users]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const visibleUsers = filteredUsers.slice(pageStart, pageStart + PAGE_SIZE);

  function handleSearchChange(value: string) {
    setQuery(value);
    setPage(1);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selectedId) return;
    link.mutate(
      { placeholderUserId: selectedId },
      { onSuccess: () => navigate("/", { replace: true }) },
    );
  }

  return (
    <div className="flex h-full justify-center overflow-auto p-4">
      <Card className="h-fit w-full max-w-lg bg-gradient-to-b from-card to-marker-soft/15 ring-marker-border/30">
        <CardHeader>
          <CardTitle>Link your account</CardTitle>
          <CardDescription>
            Choose a pending user created by an administrator. Their username becomes yours, and
            your nick ({me.data?.displayName}) becomes the display name. This cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {linkable.isPending ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" />
              Loading pending users...
            </p>
          ) : errorMessage && users.length === 0 ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-destructive">{errorMessage}</p>
              <Button type="button" variant="outline" onClick={() => void linkable.refetch()}>
                Retry
              </Button>
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-muted-foreground">
                No pending users are available. Ask an administrator to create one, then try again.
              </p>
              <Button type="button" variant="outline" onClick={() => void linkable.refetch()}>
                Retry
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="relative">
                <SearchIcon
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => handleSearchChange(event.target.value)}
                  placeholder="Search pending users..."
                  aria-label="Search pending users"
                  className="pr-8 pl-8 [&::-webkit-search-cancel-button]:hidden"
                />
                {query ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="absolute top-1/2 right-1 -translate-y-1/2"
                    onClick={() => handleSearchChange("")}
                    aria-label="Clear search"
                  >
                    <XIcon />
                  </Button>
                ) : null}
              </div>

              <form onSubmit={onSubmit} className="flex flex-col gap-4">
                {visibleUsers.length === 0 ? (
                  <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                    <p>No pending users match “{query.trim()}”.</p>
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      onClick={() => handleSearchChange("")}
                    >
                      Clear search
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {visibleUsers.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => setSelectedId(user.id)}
                        className={cn(
                          "rounded-lg border p-3 text-left transition-colors hover:bg-muted/50",
                          selectedId === user.id && "border-marker-border bg-marker-soft",
                        )}
                      >
                        <span className="block font-medium">@{user.username}</span>
                        <span className="block text-xs text-muted-foreground">
                          Created {new Date(user.createdAt).toLocaleDateString()}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {errorMessage ? <p className="text-sm text-destructive">{errorMessage}</p> : null}

                {filteredUsers.length > PAGE_SIZE ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {filteredUsers.length} pending users
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(currentPage - 1)}
                        disabled={currentPage <= 1 || link.isPending}
                        aria-label="Previous page"
                      >
                        <ChevronLeftIcon />
                        Previous
                      </Button>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        Page {currentPage} of {totalPages}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(currentPage + 1)}
                        disabled={currentPage >= totalPages || link.isPending}
                        aria-label="Next page"
                      >
                        Next
                        <ChevronRightIcon />
                      </Button>
                    </div>
                  </div>
                ) : filteredUsers.length > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {filteredUsers.length} pending{" "}
                    {filteredUsers.length === 1 ? "user" : "users"}
                  </p>
                ) : null}

                <Button type="submit" variant="accent" disabled={!selectedId || link.isPending}>
                  {link.isPending ? "Linking..." : "Link account"}
                </Button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
