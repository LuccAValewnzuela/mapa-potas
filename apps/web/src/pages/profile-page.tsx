import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMe } from "@/hooks/use-auth";
import { useRemoveAvatar, useUploadAvatar } from "@/hooks/use-avatar";
import { useStatsRanking } from "@/hooks/use-stats-ranking";
import { useUserStats } from "@/hooks/use-user-stats";
import {
  isApiError,
  isSupportedPhotoType,
  MAX_PHOTO_UPLOAD_BYTES,
  PHOTO_ACCEPT_ATTRIBUTE,
  userAvatarUrl,
} from "@/lib/api";
import { formatUserRole, formatUserStatus } from "@/lib/utils";
import {
  CameraIcon,
  Loader2Icon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import { useState, type ChangeEvent } from "react";

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

function toErrorMessage(error: unknown, fallback: string) {
  return isApiError(error) ? error.message : fallback;
}

export function ProfilePage() {
  const me = useMe();
  const user = me.data;
  const uploadAvatar = useUploadAvatar();
  const removeAvatar = useRemoveAvatar();
  const [photoError, setPhotoError] = useState<string | null>(null);
  const stats = useUserStats(user?.username ?? null);
  const ranking = useStatsRanking({ enabled: Boolean(stats.data && stats.data.total > 0) });

  const error = stats.error ?? ranking.error;
  const errorMessage = error
    ? isApiError(error)
      ? error.message
      : "No se pudieron cargar tus estadísticas"
    : null;

  const rankIndex =
    user && ranking.data ? ranking.data.findIndex((entry) => entry.id === user.id) : -1;
  const rank = rankIndex >= 0 ? rankIndex + 1 : null;
  const isLoading = stats.isPending || (ranking.isEnabled && ranking.isPending);

  if (!user) return null;

  const canEditPhoto = user.status === "active";
  const isSavingPhoto = uploadAvatar.isPending || removeAvatar.isPending;
  const mutationError = uploadAvatar.error ?? removeAvatar.error;
  const photoErrorMessage =
    photoError ?? (mutationError ? toErrorMessage(mutationError, "No se pudo actualizar la foto") : null);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!isSupportedPhotoType(file.type)) {
      setPhotoError("Elige una imagen JPEG, PNG, WebP o GIF.");
      return;
    }
    if (file.size === 0) {
      setPhotoError("La foto está vacía.");
      return;
    }
    if (file.size > MAX_PHOTO_UPLOAD_BYTES) {
      setPhotoError("La foto debe pesar 10 MB o menos.");
      return;
    }

    setPhotoError(null);
    removeAvatar.reset();
    uploadAvatar.mutate(file);
  }

  function handleRemovePhoto() {
    setPhotoError(null);
    uploadAvatar.reset();
    removeAvatar.mutate();
  }

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <UserAvatar
                displayName={user.displayName}
                src={userAvatarUrl(user.username, user.avatarKey)}
                className="size-12 text-sm"
              />
              <div className="min-w-0 flex-1">
                <CardTitle className="truncate">{user.displayName}</CardTitle>
                <CardDescription>@{user.username}</CardDescription>
              </div>
              <span className="rounded-full border border-marker-border/50 bg-marker-soft px-2.5 py-1 text-sm font-semibold tabular-nums">
                #{rank} / {ranking.data?.length}
              </span>
              <div className="flex shrink-0 gap-2">
                <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                  {formatUserRole(user.role)}
                </Badge>
                <Badge variant={user.status === "active" ? "accent" : "secondary"}>
                  {formatUserStatus(user.status)}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Miembro desde {new Date(user.createdAt).toLocaleDateString()}
              </p>
              {canEditPhoto ? (
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: isSavingPhoto
                        ? "pointer-events-none cursor-pointer opacity-50"
                        : "cursor-pointer",
                    })}
                  >
                    <input
                      type="file"
                      accept={PHOTO_ACCEPT_ATTRIBUTE}
                      className="sr-only"
                      onChange={handleFileChange}
                      disabled={isSavingPhoto}
                      aria-label={user.avatarKey ? "Cambiar foto de perfil" : "Añadir foto de perfil"}
                    />
                    {uploadAvatar.isPending ? (
                      <Loader2Icon className="animate-spin" />
                    ) : (
                      <CameraIcon />
                    )}
                    {uploadAvatar.isPending
                      ? "Subiendo..."
                      : user.avatarKey
                        ? "Cambiar foto"
                        : "Añadir foto"}
                  </label>
                  {user.avatarKey ? (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={handleRemovePhoto}
                      disabled={isSavingPhoto}
                    >
                      {removeAvatar.isPending ? (
                        <Loader2Icon className="animate-spin" />
                      ) : (
                        <Trash2Icon />
                      )}
                      {removeAvatar.isPending ? "Eliminando..." : "Eliminar foto"}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
            {photoErrorMessage ? (
              <p className="text-xs text-destructive" role="alert">
                {photoErrorMessage}
              </p>
            ) : null}
          </CardContent>
        </Card>

        {errorMessage ? (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-destructive">{errorMessage}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  void stats.refetch();
                  void ranking.refetch();
                }}
              >
                <RotateCcwIcon />
                Reintentar
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {isLoading ? (
          <Card>
            <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" />
              Cargando estadísticas...
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardHeader>
                <CardDescription>Total de potas</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tabular-nums">
                  {stats.data?.total ?? "—"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>Este mes</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tabular-nums">
                  {stats.data?.month ?? "—"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>Última pota</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="truncate text-3xl font-semibold">
                  {formatDate(stats.data?.lastEventAt ?? null)}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
