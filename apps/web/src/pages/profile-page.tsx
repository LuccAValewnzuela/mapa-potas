import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMe } from "@/hooks/use-auth";
import { useStatsRanking } from "@/hooks/use-stats-ranking";
import { useUserStats } from "@/hooks/use-user-stats";
import { isApiError } from "@/lib/api";
import { Loader2Icon, RotateCcwIcon } from "lucide-react";

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

export function ProfilePage() {
  const me = useMe();
  const user = me.data;
  const stats = useUserStats(user?.username ?? null);
  const ranking = useStatsRanking({ enabled: Boolean(stats.data && stats.data.total > 0) });

  const error = stats.error ?? ranking.error;
  const errorMessage = error
    ? isApiError(error)
      ? error.message
      : "Could not load your stats"
    : null;

  const rankIndex =
    user && ranking.data ? ranking.data.findIndex((entry) => entry.id === user.id) : -1;
  const rank = rankIndex >= 0 ? rankIndex + 1 : null;
  const isLoading = stats.isPending || (ranking.isEnabled && ranking.isPending);

  if (!user) return null;

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <UserAvatar displayName={user.displayName} className="size-12 text-sm" />
              <div className="min-w-0 flex-1">
                <CardTitle className="truncate">{user.displayName}</CardTitle>
                <CardDescription>@{user.username}</CardDescription>
              </div>
              <span className="rounded-full border border-marker-border/50 bg-marker-soft px-2.5 py-1 text-sm font-semibold tabular-nums">
                #{rank} / {ranking.data?.length}
              </span>
              <div className="flex shrink-0 gap-2">
                <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                  {user.role}
                </Badge>
                <Badge variant={user.status === "active" ? "accent" : "secondary"}>
                  {user.status}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Member since {new Date(user.createdAt).toLocaleDateString()}
            </p>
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
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {isLoading ? (
          <Card>
            <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" />
              Loading stats...
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardHeader>
                <CardDescription>Total potas</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tabular-nums">
                  {stats.data?.total ?? "—"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>This month</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tabular-nums">
                  {stats.data?.month ?? "—"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>Last pota</CardDescription>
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
