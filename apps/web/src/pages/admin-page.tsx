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
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useForm } from "react-hook-form";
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
  const form = useForm<PlaceholderValues>({
    resolver: zodResolver(placeholderSchema),
    defaultValues: { username: "" },
  });

  function onSubmit(values: PlaceholderValues) {
    createPlaceholder.mutate(values, { onSuccess: () => form.reset() });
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
        <Card className="bg-gradient-to-b from-card to-marker-soft/15 ring-marker-border/30">
          <CardHeader>
            <CardTitle>Pending users</CardTitle>
            <CardDescription>
              Create a placeholder user for someone who has not linked an account yet.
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
              <Button type="submit" variant="accent" disabled={createPlaceholder.isPending}>
                {createPlaceholder.isPending ? "Creating..." : "Create pending user"}
              </Button>
            </form>

            {errorMessage ? <p className="mt-4 text-sm text-destructive">{errorMessage}</p> : null}
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-b from-card to-marker-soft/15 ring-marker-border/30">
          <CardHeader>
            <CardTitle>Placeholders</CardTitle>
            <CardDescription>
              Linked placeholders become active accounts.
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
                    <Badge variant={user.status === "pending" ? "secondary" : "outline"}>
                      {user.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
