import { useMe } from "@/hooks/use-auth";
import { useEventsDetail } from "@/hooks/use-events-detail";
import { useDeletePhoto, useUploadPhoto } from "@/hooks/use-photos";
import {
    isApiError,
    isSupportedPhotoType,
    MAX_PHOTO_UPLOAD_BYTES,
    PHOTO_ACCEPT_ATTRIBUTE,
    photoUrl,
    userAvatarUrl,
    type Event,
    type Photo,
} from "@/lib/api";
import { formatEventDate } from "@/lib/utils";
import {
    ImageIcon,
    Loader2Icon,
    MapPinIcon,
    PlusIcon,
    RotateCcwIcon,
    Trash2Icon,
} from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { Button, buttonVariants } from "../ui/button";
import { UserAvatar } from "../user-avatar";
import { CommentSection } from "./comment-section";
import { PanelShell } from "./panel-shell";
import { useDeleteEvent } from "@/hooks/use-events";

type EventPanelProps = {
    event: Event;
    onClose: () => void;
    onBack?: () => void;
};

function toErrorMessage(error: unknown, fallback: string) {
    return isApiError(error) ? error.message : fallback;
}

export function EventPanel({ event, onClose, onBack }: EventPanelProps) {
    const meQuery = useMe();
    const detailQuery = useEventsDetail(event.id);
    const uploadPhoto = useUploadPhoto(event.id);
    const deletePhoto = useDeletePhoto(event.id);
    const deleteEvent = useDeleteEvent();
    const [uploadError, setUploadError] = useState<string | null>(null);

    const me = meQuery.data;
    const isAdmin = me?.role === "admin" && me.status === "active";
    const canAddPhoto = Boolean(
        me && me.status === "active" && (isAdmin || me.id === event.userId),
    );

    function canDeletePhoto(photo: Photo) {
        return Boolean(
            me && me.status === "active" && (isAdmin || photo.uploadedBy === me.id),
        );
    }

    const canDeleteEvent = Boolean(me && me.status === "active" && (isAdmin || event.userId === me.id));

    const onDelete = () => {
        deleteEvent.mutate(event.id);
        onClose();
    };

    function handleFileChange(changeEvent: ChangeEvent<HTMLInputElement>) {
        const file = changeEvent.currentTarget.files?.[0];
        changeEvent.currentTarget.value = "";
        if (!file) return;

        if (!isSupportedPhotoType(file.type)) {
            setUploadError("Elige una imagen JPEG, PNG, WebP o GIF.");
            return;
        }
        if (file.size === 0) {
            setUploadError("La foto está vacía.");
            return;
        }
        if (file.size > MAX_PHOTO_UPLOAD_BYTES) {
            setUploadError("La foto debe pesar 10 MB o menos.");
            return;
        }

        setUploadError(null);
        uploadPhoto.mutate(file, {
            onError: (error) => setUploadError(toErrorMessage(error, "No se pudo añadir la foto")),
        });
    }

    const photos = detailQuery.data?.photos ?? [];

    return (
        <PanelShell
            title={event.displayName}
            subtitle={
                <span className="flex flex-col gap-1">
                    <time dateTime={event.occurredAt}>{formatEventDate(event.occurredAt)}</time>
                    {event.place ? (
                        <span className="flex items-center gap-1">
                            <MapPinIcon className="size-3.5" />
                            {event.place.name}
                        </span>
                    ) : null}
                </span>
            }
            onClose={onClose}
            onBack={onBack}
        >
            <div className="flex flex-col gap-6">
                <div className="flex justify-between">
                    <div className="flex items-center gap-3">
                        <UserAvatar
                            displayName={event.displayName}
                            src={userAvatarUrl(event.username, event.avatarKey)}
                        />
                        <p className="text-sm text-muted-foreground">@{event.username}</p>
                    </div>

                    {canDeleteEvent && (
                        <Button 
                            type="button"
                            variant="destructive"
                            onClick={onDelete}
                            disabled={deleteEvent.isPending}
                            aria-label="Eliminar pota"
                        >
                            <Trash2Icon />
                            Delete pota
                        </Button>
                    )}
                </div>

                <section>
                    <h3 className="text-sm font-semibold">Nota</h3>
                    {event.note ? (
                        <p className="mt-2 border-l-2 border-border pl-4 text-sm leading-relaxed whitespace-pre-wrap">
                            {event.note}
                        </p>
                    ) : (
                        <p className="mt-2 text-sm italic text-muted-foreground">Sin nota</p>
                    )}
                </section>

                <section>
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold">Fotos</h3>
                        {canAddPhoto ? (
                            <label
                                className={buttonVariants({
                                    variant: "outline",
                                    size: "xs",
                                    className: "cursor-pointer",
                                })}
                            >
                                <input
                                    type="file"
                                    accept={PHOTO_ACCEPT_ATTRIBUTE}
                                    className="sr-only"
                                    onChange={handleFileChange}
                                    disabled={uploadPhoto.isPending}
                                    aria-label="Añadir foto"
                                />
                                {uploadPhoto.isPending ? (
                                    <Loader2Icon className="animate-spin" />
                                ) : (
                                    <PlusIcon />
                                )}
                                {uploadPhoto.isPending ? "Añadiendo..." : "Añadir foto"}
                            </label>
                        ) : null}
                    </div>

                    {uploadError ? (
                        <p className="mt-2 text-xs text-destructive" role="alert">
                            {uploadError}
                        </p>
                    ) : null}

                    <div className="mt-2">
                        {detailQuery.isPending ? (
                            <p
                                className="flex items-center gap-2 text-sm text-muted-foreground"
                                role="status"
                            >
                                <Loader2Icon className="size-4 animate-spin" />
                                Cargando fotos...
                            </p>
                        ) : detailQuery.isError ? (
                            <div
                                className="flex flex-wrap items-center gap-2 rounded-md border border-dashed p-3 text-sm text-muted-foreground"
                                role="alert"
                            >
                                <span>{toErrorMessage(detailQuery.error, "No se pudieron cargar las fotos")}</span>
                                <Button
                                    type="button"
                                    size="xs"
                                    variant="outline"
                                    onClick={() => void detailQuery.refetch()}
                                >
                                    <RotateCcwIcon />
                                    Reintentar
                                </Button>
                            </div>
                        ) : photos.length === 0 ? (
                            <div className="flex aspect-video flex-col items-center justify-center gap-1 rounded-md border border-dashed bg-muted text-muted-foreground">
                                <ImageIcon className="size-5" />
                                <span className="text-sm">Aún no hay fotos</span>
                            </div>
                        ) : (
                            <div className="polaroid-grid mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
                                {photos.map((photo) => (
                                    <div
                                        key={photo.id}
                                        className="polaroid-frame group relative"
                                    >
                                        <img
                                            src={photoUrl(photo.id)}
                                            alt="Foto de pota"
                                            loading="lazy"
                                            className="object-cover"
                                        />
                                        {canDeletePhoto(photo) ? (
                                            <Button
                                                type="button"
                                                size="icon-xs"
                                                variant="destructive"
                                                className="absolute top-1 right-1 opacity-80 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                                                aria-label="Eliminar foto"
                                                onClick={() => deletePhoto.mutate(photo.id)}
                                                disabled={deletePhoto.isPending}
                                            >
                                                <Trash2Icon />
                                            </Button>
                                        ) : null}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                <CommentSection
                    eventId={event.id}
                    comments={detailQuery.data?.comments ?? []}
                    isLoading={detailQuery.isPending}
                    isError={detailQuery.isError}
                    error={detailQuery.error}
                    onRetry={() => void detailQuery.refetch()}
                />
            </div>
        </PanelShell>
    );
}
