import { placesApi, queryKeys } from "@/lib/api";
import {
    isGeocodingAvailable,
    MIN_SEARCH_QUERY_LENGTH,
    searchPlaces,
} from "@/lib/geocoding";
import type { MapPoint } from "@/lib/map-config";
import {
    isDuplicatePlace,
    toPlaceSearchResult,
    type PlaceSearchResult,
} from "@/lib/place-search";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

const SEARCH_DEBOUNCE_MS = 300;

function useDebouncedValue<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        const timeout = setTimeout(() => setDebouncedValue(value), delay);
        return () => clearTimeout(timeout);
    }, [value, delay]);

    return debouncedValue;
}

export function usePlaceSearch(query: string, center: MapPoint) {
    const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
    const trimmedQuery = debouncedQuery.trim();
    const isSearchable = trimmedQuery.length >= MIN_SEARCH_QUERY_LENGTH;
    const proximity = {
        lat: Number(center.lat.toFixed(2)),
        lng: Number(center.lng.toFixed(2)),
    };

    const localQuery = useQuery({
        queryKey: queryKeys.places.localSearch(trimmedQuery, proximity.lat, proximity.lng),
        queryFn: ({ signal }) =>
            placesApi.search(
                {
                    q: trimmedQuery,
                    lat: proximity.lat,
                    lng: proximity.lng,
                    limit: 8,
                },
                { signal },
            ),
        enabled: isSearchable,
        staleTime: 30_000,
    });

    const mapQuery = useQuery({
        queryKey: queryKeys.places.search(trimmedQuery, proximity.lat, proximity.lng),
        queryFn: ({ signal }) => searchPlaces(trimmedQuery, { proximity, signal }),
        enabled: isGeocodingAvailable && isSearchable,
        staleTime: 60_000,
    });

    const data = useMemo<PlaceSearchResult[]>(() => {
        const databaseResults = (localQuery.data ?? []).map(toPlaceSearchResult);
        const mapResults = (mapQuery.data ?? [])
            .filter((result) => !databaseResults.some((db) => isDuplicatePlace(db, result)))
            .map((result) => ({ ...result, source: "map" as const }));

        return [...databaseResults, ...mapResults];
    }, [localQuery.data, mapQuery.data]);

    const mapEnabled = isGeocodingAvailable && isSearchable;
    const error =
        localQuery.error && (!mapEnabled || mapQuery.error) ? localQuery.error : null;

    async function refetch() {
        await Promise.all([localQuery.refetch(), mapQuery.refetch()]);
    }

    return {
        data,
        error,
        isFetching: localQuery.isFetching || mapQuery.isFetching,
        refetch,
    };
}
