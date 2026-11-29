import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useLink, useLinkableUsers, useMe } from "@/hooks/use-auth";
import { isApiError } from "@/lib/api";
import { cn } from "cn";
import { Loader2Icon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

export function LinkPage() {
  const me = useMe();
  const linkable = useLinkableUsers();
  const link = useLink();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const users = linkable.data ?? [];
  const error = link.error ?? linkable.error;
  const errorMessage = error
    ? isApiError(error)
      ? error.message
      : "Could not load pending users"
    : null;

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
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                {users.map((user) => (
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
              {errorMessage ? <p className="text-sm text-destructive">{errorMessage}</p> : null}
              <Button type="submit" variant="accent" disabled={!selectedId || link.isPending}>
                {link.isPending ? "Linking..." : "Link account"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
