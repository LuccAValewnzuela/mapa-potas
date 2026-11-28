import { CreatePotaDialog } from "@/components/map/create-pota-dialog";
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
import type { MapPoint } from "@/lib/map-config";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { z } from "zod";

const placeholderSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "Use 3-20 lowercase letters, numbers, or _"),
});

type PlaceholderValues = z.infer<typeof placeholderSchema>;

export function AdminPage() {
  const placeholders = useAdminUsers({ placeholder: true });
  const createPlaceholder = useCreatePlaceholder();
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [draft, setDraft] = useState<{ id: string; username: string; point: MapPoint } | null>(
    null,
  );
  const form = useForm<PlaceholderValues>({
    resolver: zodResolver(placeholderSchema),
    defaultValues: { username: "" },
  });

  const lat = Number(latitude);
  const lng = Number(longitude);
  const coordsValid =
    latitude.trim() !== "" &&
    longitude.trim() !== "" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180;

  function onSubmit(values: PlaceholderValues) {
    createPlaceholder.mutate(values, { onSuccess: () => form.reset() });
  }

  function openPota(id: string, username: string) {
    if (!coordsValid) return;
    setDraft({ id, username, point: { lat, lng } });
  }

  const error = createPlaceholder.error ?? placeholders.error;
  const errorMessage = error
    ? isApiError(error)
      ? error.message
      : "Could not load pending users"
    : null;

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Pending users</CardTitle>
            <CardDescription>
              Create a placeholder, then pre-fill its potas before someone links to it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="admin-username">Username</Label>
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
              <Button type="submit" disabled={createPlaceholder.isPending}>
                {createPlaceholder.isPending ? "Creating..." : "Create pending user"}
              </Button>
            </form>

            <div className="mt-6 flex flex-col gap-4 border-t pt-6 sm:flex-row">
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="admin-latitude">Latitude</Label>
                <Input
                  id="admin-latitude"
                  type="number"
                  step="any"
                  min={-90}
                  max={90}
                  value={latitude}
                  onChange={(event) => setLatitude(event.target.value)}
                />
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="admin-longitude">Longitude</Label>
                <Input
                  id="admin-longitude"
                  type="number"
                  step="any"
                  min={-180}
                  max={180}
                  value={longitude}
                  onChange={(event) => setLongitude(event.target.value)}
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Enter coordinates before adding a pota for a pending user.
            </p>
            {errorMessage ? <p className="mt-4 text-sm text-destructive">{errorMessage}</p> : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Placeholders</CardTitle>
            <CardDescription>
              Linked placeholders become active and can no longer receive pre-filled potas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {placeholders.isPending ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2Icon className="size-4 animate-spin" />
                Loading placeholders...
              </p>
            ) : placeholders.data?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pending users yet.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {placeholders.data?.map((user) => (
                  <li
                    key={user.id}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">@{user.username}</p>
                      <p className="text-xs text-muted-foreground">
                        Created {new Date(user.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={user.status === "pending" ? "secondary" : "outline"}>
                        {user.status}
                      </Badge>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={!coordsValid || user.status !== "pending"}
                        onClick={() => openPota(user.id, user.username)}
                      >
                        Add pota
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {draft ? (
        <CreatePotaDialog
          kind="point"
          point={draft.point}
          authorId={draft.id}
          authorLabel={`@${draft.username}`}
          onClose={() => setDraft(null)}
          onCreated={() => setDraft(null)}
        />
      ) : null}
    </div>
  );
}
