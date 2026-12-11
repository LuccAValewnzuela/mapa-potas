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
      : "No se pudieron cargar los usuarios pendientes"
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
          <CardTitle>Vincula tu cuenta</CardTitle>
          <CardDescription>
            Elige un usuario pendiente creado por un administrador. Su nombre de usuario pasa a ser
            el tuyo, y tu nick ({me.data?.displayName}) se convierte en el nombre visible. Esto no se
            puede deshacer.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {linkable.isPending ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" />
              Cargando usuarios pendientes...
            </p>
          ) : errorMessage && users.length === 0 ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-destructive">{errorMessage}</p>
              <Button type="button" variant="outline" onClick={() => void linkable.refetch()}>
                Reintentar
              </Button>
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-muted-foreground">
                No hay usuarios pendientes disponibles. Pide a un administrador que cree uno e inténtalo de nuevo.
              </p>
              <Button type="button" variant="outline" onClick={() => void linkable.refetch()}>
                Reintentar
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
                  placeholder="Buscar usuarios pendientes..."
                  aria-label="Buscar usuarios pendientes"
                  className="pr-8 pl-8 [&::-webkit-search-cancel-button]:hidden"
                />
                {query ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="absolute top-1/2 right-1 -translate-y-1/2"
                    onClick={() => handleSearchChange("")}
                    aria-label="Limpiar búsqueda"
                  >
                    <XIcon />
                  </Button>
                ) : null}
              </div>

              <form onSubmit={onSubmit} className="flex flex-col gap-4">
                {visibleUsers.length === 0 ? (
                  <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                    <p>Ningún usuario pendiente coincide con “{query.trim()}”.</p>
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      onClick={() => handleSearchChange("")}
                    >
                      Limpiar búsqueda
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
                          Creado {new Date(user.createdAt).toLocaleDateString()}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {errorMessage ? <p className="text-sm text-destructive">{errorMessage}</p> : null}

                {filteredUsers.length > PAGE_SIZE ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {filteredUsers.length} usuarios pendientes
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(currentPage - 1)}
                        disabled={currentPage <= 1 || link.isPending}
                        aria-label="Página anterior"
                      >
                        <ChevronLeftIcon />
                        Anterior
                      </Button>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        Página {currentPage} de {totalPages}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(currentPage + 1)}
                        disabled={currentPage >= totalPages || link.isPending}
                        aria-label="Página siguiente"
                      >
                        Siguiente
                        <ChevronRightIcon />
                      </Button>
                    </div>
                  </div>
                ) : filteredUsers.length > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {filteredUsers.length}{" "}
                    {filteredUsers.length === 1 ? "usuario pendiente" : "usuarios pendientes"}
                  </p>
                ) : null}

                <Button type="submit" variant="accent" disabled={!selectedId || link.isPending}>
                  {link.isPending ? "Vinculando..." : "Vincular cuenta"}
                </Button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
