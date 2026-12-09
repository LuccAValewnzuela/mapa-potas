import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UserAvatar } from "@/components/user-avatar";
import { useMe } from "@/hooks/use-auth";
import { useStatsRanking } from "@/hooks/use-stats-ranking";
import { userAvatarUrl, type UserStats } from "@/lib/api";
import { cn } from "cn";
import { Loader2Icon } from "lucide-react";
import { useMemo } from "react";


const sortRanking = (a: UserStats, b: UserStats) => {
	if(a.total !== b.total) return a.total > b.total ? -1 : 1;
	if(a.lastEventAt && b.lastEventAt) return a.lastEventAt < b.lastEventAt ? 1 : -1;
	return 0;
};

export function RankingPage() {
	const me = useMe();

	const ranking = useStatsRanking();
	const rankingData = useMemo(() => ranking.data?.sort(sortRanking) ?? [], [ranking.data]);

	return (
		<div className="flex h-full justify-center overflow-auto p-4 sm:p-6">
			<Card className="mx-auto my-auto h-fit w-full max-w-lg ring-marker-border/30 lg:max-w-3xl">
				<CardHeader className="text-center">
					<CardTitle>Ranking</CardTitle>
				</CardHeader>
				<CardContent>
					{ranking.isPending ? (
						<p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
							<Loader2Icon className="size-4 animate-spin" />
							Cargando ranking...
						</p>
					) : ranking.error?.message && rankingData.length === 0 ? (
						<div className="flex flex-col items-center gap-3">
							<p className="text-sm text-destructive">{ranking.error.message}</p>
							<Button type="button" variant="outline" onClick={() => void ranking.refetch()}>
								Reintentar
							</Button>
						</div>
					) : rankingData.length === 0 ? (
						<div className="flex flex-col items-center gap-3">
							<p className="text-sm text-muted-foreground">No hay estadísticas para mostrar. Crea nuevas potas e inténtalo de nuevo</p>
							<Button type="button" variant="outline" onClick={() => void ranking.refetch()}>
								Reintentar
							</Button>
						</div>
					) : (
						<div className="flex flex-col gap-6">
							<div className="flex items-end justify-center gap-3 px-2 pt-2">
								{rankingData.slice(0, 3).map((user, index) => {
									const rank = index + 1;
									const podium =
										rank === 1
											? { height: "h-28", label: "1°", tone: "bg-marker/40 text-marker-foreground ring-marker-border/60" }
											: rank === 2
												? { height: "h-20", label: "2°", tone: "bg-marker/20 ring-marker-border/40" }
												: { height: "h-16", label: "3°", tone: "bg-marker/10 ring-marker-border/20" };
									const isMe = user.id === me.data?.id;
									const delay = (3 - rank) * 120;

									return (
										<div
											key={user.id}
											className={cn(
												"flex w-1/3 max-w-[140px] flex-col items-center gap-2 animate-in fade-in slide-in-from-bottom-3 duration-500 fill-mode-both",
												rank === 1 && "order-2",
												rank === 2 && "order-1",
												rank === 3 && "order-3",
											)}
											style={{ animationDelay: `${delay}ms` }}
										>
											<UserAvatar
												displayName={user.displayName}
												src={userAvatarUrl(user.username, user.avatarKey)}
												className={cn("size-10 text-xs ring-2 ring-background", rank === 1 && "size-12")}
											/>
											<div className="min-w-0 text-center">
												<p className={cn("truncate text-sm font-medium", isMe && "text-primary")}>
													{user.displayName}
												</p>
												<p className="text-xs text-muted-foreground">{user.total} {user.total === 1 ? 'pota' : 'potas'}</p>
											</div>
											<div
												className={cn(
													"flex w-full items-end justify-center rounded-t-xl ring-1 animate-podium-rise",
													podium.height,
													podium.tone,
												)}
												style={{ animationDelay: `${delay + 150}ms` }}
											>
												<span className="pb-2 text-sm font-semibold tabular-nums">{podium.label}</span>
											</div>
										</div>
									);
								})}
							</div>

							<ul className="flex w-full flex-col gap-2">
								{rankingData.slice(3, 10).map((user, index) => {
									const rank = index + 4;
									const isMe = user.id === me.data?.id;

									return (
										<li
											key={user.id}
											className="animate-in fade-in slide-in-from-bottom-2 duration-400 fill-mode-both"
											style={{ animationDelay: `${240 + index * 60}ms` }}
										>
											<div
												className={cn(
													"flex items-center justify-between gap-3 rounded-xl border px-3 py-2",
													isMe ? "border-primary/30 bg-primary/5" : "border-border/60 bg-background/40",
												)}
											>
												<div className="flex min-w-0 items-center gap-3">
													<span className="w-8 shrink-0 text-sm font-semibold tabular-nums">
														#{rank}
													</span>
													<UserAvatar
														displayName={user.displayName}
														src={userAvatarUrl(user.username, user.avatarKey)}
														className="size-9"
													/>
													<div className="min-w-0">
														<p className={cn("truncate text-sm font-medium", isMe && "text-primary")}>
															{user.displayName}
														</p>
														<p className="truncate text-xs text-muted-foreground">@{user.username}</p>
													</div>
												</div>
												<div className="flex flex-row items-center gap-2 shrink-0 text-right">
													<p className="text-sm font-semibold tabular-nums">{user.total}</p>
													<p className="text-xs text-muted-foreground">{user.total === 1 ? 'pota' : 'potas'}</p>
												</div>
											</div>
										</li>
									);
								})}
							</ul>
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}