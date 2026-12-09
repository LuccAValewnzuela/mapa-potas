import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdminUsers, useCreatePlaceholder } from "@/hooks/use-admin-users";
import { isApiError } from "@/lib/api";
import { formatUserStatus } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  Loader2Icon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const PAGE_SIZE = 10;

const placeholderSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_ñ]{3,20}$/i, "Usa de 3 a 20 caracteres: letras, números, _"),
});

type PlaceholderValues = z.infer<typeof placeholderSchema>;

export function AdminPage() {
  const placeholders = useAdminUsers({ placeholder: true });
  const createPlaceholder = useCreatePlaceholder();
  const form = useForm<PlaceholderValues>({
    resolver: zodResolver(placeholderSchema),
    defaultValues: { username: "" },
  });
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const users = useMemo(() => placeholders.data ?? [], [placeholders.data]);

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

  function onSubmit(values: PlaceholderValues) {
    createPlaceholder.mutate(values, { onSuccess: () => form.reset() });
  }

  const error = createPlaceholder.error ?? placeholders.error;
  const errorMessage = error
    ? isApiError(error)
      ? error.message
      : "No se pudieron cargar los usuarios pendientes"
    : null;

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <Card className="bg-gradient-to-b from-card to-marker-soft/15 ring-marker-border/30">
          <CardHeader>
            <CardTitle>Usuarios pendientes</CardTitle>
            <CardDescription>
              Crea un usuario provisional para alguien que aún no ha vinculado una cuenta.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="admin-username">Nombre de usuario</Label>
                <Input
                  id="admin-username"
                  maxLength={20}
                  placeholder="ana"
                  {...form.register("username")}
                />
                {form.formState.errors.username ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.username.message}
                  </p>
                ) : null}
              </div>
              <Button type="submit" variant="accent" disabled={createPlaceholder.isPending}>
                {createPlaceholder.isPending ? "Creando..." : "Crear usuario pendiente"}
              </Button>
            </form>

            {errorMessage ? <p className="mt-4 text-sm text-destructive">{errorMessage}</p> : null}
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-b from-card to-marker-soft/15 ring-marker-border/30">
          <CardHeader>
            <CardTitle>Provisionales</CardTitle>
            <CardDescription>
              Los provisionales vinculados se convierten en cuentas activas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {placeholders.isPending ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2Icon className="size-4 animate-spin" />
                Cargando provisionales...
              </p>
            ) : users.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no hay usuarios pendientes.</p>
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
                    placeholder="Buscar provisionales..."
                    aria-label="Buscar provisionales"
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

                {filteredUsers.length === 0 ? (
                  <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                    <p>Ningún provisional coincide con “{query.trim()}”.</p>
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
                  <ul className="flex flex-col gap-2">
                    {visibleUsers.map((user) => (
                      <li
                        key={user.id}
                        className="flex items-center justify-between gap-3 rounded-lg border p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">@{user.username}</p>
                          <p className="text-xs text-muted-foreground">
                            Creado {new Date(user.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant={user.status === "pending" ? "secondary" : "outline"}>
                          {formatUserStatus(user.status)}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}

                {filteredUsers.length > PAGE_SIZE ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {filteredUsers.length} provisionales
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(currentPage - 1)}
                        disabled={currentPage <= 1}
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
                        disabled={currentPage >= totalPages}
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
                    {filteredUsers.length === 1 ? "provisional pendiente" : "provisionales pendientes"}
                  </p>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
