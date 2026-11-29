import { useLoginDialog } from "@/components/auth/login-dialog-context";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAdminUsers } from "@/hooks/use-admin-users";
import { useMe } from "@/hooks/use-auth";
import { useCreateEvent } from "@/hooks/use-create-event";
import { isApiError, placesApi, type Place } from "@/lib/api";
import type { MapPoint } from "@/lib/map-config";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

type CreatePotaDialogProps = {
    onClose: () => void;
    onCreated: () => void;
} & (
    | { kind: "place"; place: Place }
    | { kind: "point"; point: MapPoint }
);

type CreatePotaValues = {
    userId: string;
    occurredAt: string;
    note: string;
    placeName: string;
};

function toDateTimeLocal(date: Date) {
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function defaultValues(userId = ""): CreatePotaValues {
    return {
        userId,
        occurredAt: toDateTimeLocal(new Date()),
        note: "",
        placeName: "",
    };
}

export function CreatePotaDialog(props: CreatePotaDialogProps) {
    const { onClose, onCreated } = props;
    const coords =
        props.kind === "place"
            ? { lat: props.place.latitude, lng: props.place.longitude }
            : props.point;

    const me = useMe();
    const user = me.data ?? null;
    const isAdmin = Boolean(user && user.status === "active" && user.role === "admin");
    const usersQuery = useAdminUsers({}, { enabled: isAdmin });
    const fetchedUserOptions = (usersQuery.data ?? []).filter(
        (candidate) => candidate.status === "pending" || candidate.status === "active",
    );
    const userOptions =
        fetchedUserOptions.length > 0
            ? fetchedUserOptions
            : user
              ? [
                    {
                      id: user.id,
                      username: user.username,
                      displayName: user.displayName,
                      status: user.status,
                    },
                  ]
              : [];
    const createEvent = useCreateEvent();
    const { openLoginDialog } = useLoginDialog();
    const [submitError, setSubmitError] = useState<string | null>(null);
    const initialValues = useMemo(() => defaultValues(user?.id ?? ""), [user?.id]);
    const form = useForm<CreatePotaValues>({
        resolver: zodResolver(
            z.object({
                userId: z.uuid("Select a user"),
                occurredAt: z.string().min(1, "Pick a date and time"),
                note: z.string().trim().max(500, "Note must be 500 characters or less"),
                placeName:
                    props.kind === "point"
                        ? z
                              .string()
                              .trim()
                              .min(1, "Enter a place name")
                              .max(100, "Place name must be 100 characters or less")
                        : z.string(),
            }),
        ),
        values: initialValues,
    });
    const errors = form.formState.errors;

    function close() {
        form.reset(initialValues);
        setSubmitError(null);
        createEvent.reset();
        onClose();
    }

    async function onSubmit(values: CreatePotaValues) {
        setSubmitError(null);

        try {
            let placeId = props.kind === "place" ? props.place.id : null;

            if (props.kind === "point") {
                const place = await placesApi.create({
                    name: values.placeName.trim(),
                    latitude: coords.lat,
                    longitude: coords.lng,
                });
                placeId = place.id;
            }

            await createEvent.mutateAsync({
                userId: values.userId,
                placeId,
                latitude: coords.lat,
                longitude: coords.lng,
                occurredAt: new Date(values.occurredAt).toISOString(),
                note: values.note.trim() || null,
            });

            toast.success("Pota created");
            form.reset(initialValues);
            onCreated();
        } catch (error) {
            setSubmitError(isApiError(error) ? error.message : "Could not create the pota");
        }
    }

    const isSubmitting = createEvent.isPending;

    return (
        <Dialog
            open
            onOpenChange={(next) => {
                if (!next) close();
            }}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>New pota</DialogTitle>
                    <DialogDescription>
                        {props.kind === "place"
                            ? `At ${props.place.name}`
                            : `Creates a new place at ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`}
                    </DialogDescription>
                </DialogHeader>

                {me.isPending ? (
                    <p className="text-sm text-muted-foreground">Checking your session...</p>
                ) : !user ? (
                    <div className="flex flex-col gap-3">
                        <p className="text-sm text-muted-foreground">
                            You need to be logged in to create a pota.
                        </p>
                        <Button type="button" variant="accent" onClick={openLoginDialog}>
                            Log in
                        </Button>
                    </div>
                ) : (
                    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
                        {isAdmin ? (
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="pota-user">User</Label>
                                <select
                                    id="pota-user"
                                    aria-invalid={Boolean(errors.userId)}
                                    disabled={isSubmitting || usersQuery.isPending}
                                    className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
                                    {...form.register("userId")}
                                >
                                    {usersQuery.isPending ? (
                                        <option value="">Loading users...</option>
                                    ) : userOptions.length === 0 ? (
                                        <option value="">No users available</option>
                                    ) : null}
                                    {userOptions.map((candidate) => (
                                        <option key={candidate.id} value={candidate.id}>
                                            {candidate.displayName} (@{candidate.username}) —{" "}
                                            {candidate.status}
                                        </option>
                                    ))}
                                </select>
                                {usersQuery.isError ? (
                                    <p className="text-xs text-destructive">
                                        {isApiError(usersQuery.error)
                                            ? usersQuery.error.message
                                            : "Could not load users"}
                                    </p>
                                ) : null}
                                {errors.userId ? (
                                    <p className="text-xs text-destructive">
                                        {errors.userId.message}
                                    </p>
                                ) : null}
                            </div>
                        ) : (
                            <input type="hidden" {...form.register("userId")} />
                        )}

                        {props.kind === "point" ? (
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="pota-place-name">Place name</Label>
                                <Input
                                    id="pota-place-name"
                                    placeholder="Where is this?"
                                    maxLength={100}
                                    {...form.register("placeName")}
                                />
                                {errors.placeName ? (
                                    <p className="text-xs text-destructive">
                                        {errors.placeName.message}
                                    </p>
                                ) : null}
                            </div>
                        ) : null}

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="pota-occurred-at">When</Label>
                            <Input
                                id="pota-occurred-at"
                                type="datetime-local"
                                {...form.register("occurredAt")}
                            />
                            {errors.occurredAt ? (
                                <p className="text-xs text-destructive">{errors.occurredAt.message}</p>
                            ) : null}
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="pota-note">Note</Label>
                            <Textarea
                                id="pota-note"
                                rows={3}
                                maxLength={500}
                                placeholder="What happened?"
                                {...form.register("note")}
                            />
                            {errors.note ? (
                                <p className="text-xs text-destructive">{errors.note.message}</p>
                            ) : null}
                        </div>

                        {submitError ? <p className="text-sm text-destructive">{submitError}</p> : null}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={close}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" variant="accent" disabled={isSubmitting}>
                                {isSubmitting ? "Creating..." : "Create pota"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
