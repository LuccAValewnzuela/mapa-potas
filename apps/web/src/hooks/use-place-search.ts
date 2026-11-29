import { queryKeys } from "@/lib/api";
import {
    isGeocodingAvailable,
    MIN_SEARCH_QUERY_LENGTH,
    searchPlaces,
} from "@/lib/geocoding";
import type { MapPoint } from "@/lib/map-config";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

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
    const proximity = {
        lat: Number(center.lat.toFixed(2)),
        lng: Number(center.lng.toFixed(2)),
    };

    return useQuery({
        queryKey: queryKeys.places.search(trimmedQuery, proximity.lat, proximity.lng),
        queryFn: ({ signal }) => searchPlaces(trimmedQuery, { proximity, signal }),
        enabled: isGeocodingAvailable && trimmedQuery.length >= MIN_SEARCH_QUERY_LENGTH,
        staleTime: 60_000,
    });
}
