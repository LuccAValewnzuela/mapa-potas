import { MAPTILER_API_KEY } from "./map-config";

export const MIN_SEARCH_QUERY_LENGTH = 3;
export const isGeocodingAvailable = Boolean(MAPTILER_API_KEY);

export type GeocodeResult = {
    id: string;
    label: string;
    name: string;
    categories: string[];
    lat: number;
    lng: number;
};

export type PlaceSearchOptions = {
    proximity: { lat: number; lng: number };
    signal?: AbortSignal;
};

type CoordinatePair = [number, number];

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isCoordinatePair(value: unknown): value is CoordinatePair {
    return (
        Array.isArray(value) &&
        value.length === 2 &&
        value.every((coordinate) => typeof coordinate === "number" && Number.isFinite(coordinate))
    );
}

function toGeocodeResult(feature: unknown): GeocodeResult | null {
    if (!isRecord(feature)) return null;

    const geometry = isRecord(feature.geometry) ? feature.geometry.coordinates : undefined;
    const coordinates = isCoordinatePair(geometry)
        ? geometry
        : isCoordinatePair(feature.center)
          ? feature.center
          : null;
    if (!coordinates) return null;

    const label =
        typeof feature.place_name === "string"
            ? feature.place_name
            : typeof feature.text === "string"
              ? feature.text
              : null;
    if (!label) return null;

    const properties = isRecord(feature.properties) ? feature.properties : undefined;
    const categories = Array.isArray(properties?.categories)
        ? properties.categories.filter((category): category is string => typeof category === "string")
        : [];

    return {
        id: typeof feature.id === "string" ? feature.id : label,
        label,
        name: typeof feature.text === "string" ? feature.text : label,
        categories,
        lat: coordinates[1],
        lng: coordinates[0],
    };
}

export async function searchPlaces(
    query: string,
    { proximity, signal }: PlaceSearchOptions,
): Promise<GeocodeResult[]> {
    const trimmed = query.trim();
    if (!MAPTILER_API_KEY || trimmed.length < MIN_SEARCH_QUERY_LENGTH) return [];

    const url = new URL(`https://api.maptiler.com/geocoding/${encodeURIComponent(trimmed)}.json`);
    url.searchParams.set("key", MAPTILER_API_KEY);
    url.searchParams.set("limit", "5");
    url.searchParams.set("autocomplete", "true");
    url.searchParams.set("types", "poi");
    url.searchParams.set("proximity", `${proximity.lng},${proximity.lat}`);

    const response = await fetch(url, { signal });
    if (!response.ok) {
        throw new Error(`La búsqueda de lugares no está disponible (${response.status})`);
    }

    const payload: unknown = await response.json();
    if (!isRecord(payload) || !Array.isArray(payload.features)) return [];

    return payload.features
        .map(toGeocodeResult)
        .filter((result): result is GeocodeResult => result !== null);
}
