import { queryKeys, statsApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";

export function useStatsRanking(options: { enabled?: boolean } = {}) {
    return useQuery({
        queryKey: queryKeys.stats.ranking,
        queryFn: () => statsApi.ranking(),
        enabled: options.enabled,
    });
}
