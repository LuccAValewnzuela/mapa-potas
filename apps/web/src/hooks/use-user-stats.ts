import { queryKeys, statsApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";

export function useUserStats(username: string | null) {
    return useQuery({
        queryKey: queryKeys.stats.user(username ?? ""),
        queryFn: () => statsApi.user(username ?? ""),
        enabled: Boolean(username),
    });
}
