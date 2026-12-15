export const MIN_SEARCH_QUERY_LENGTH = 3;
export const isGeocodingAvailable = true;
const pointsTags = ["amenity", "shop", "tourism", "leisure"];

const R = 6371; //Earth radius to compute distances to sort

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

function toRad(deg: number): number {
    return (deg * Math.PI) / 180;
}

function computeDistance(a: CoordinatePair, b: CoordinatePair): number {
    const dLat = toRad(b[0] - a[0]);
    const dLon = toRad(b[1] - a[1]);

    const p = Math.sin(dLat/2)**2 * Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(p), Math.sqrt(p-1));
}

function sortSearchResults(proximity: { lat:number; lng: number }) {
    return (a: GeocodeResult, b: GeocodeResult) => {
        const distA = computeDistance([proximity.lat, proximity.lng], [a.lat, a.lng]);
        const distB = computeDistance([proximity.lat, proximity.lng], [b.lat, b.lng]);
        return distA > distB ? -1 : 1;
    }
}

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

    const geometry = isRecord(feature.geometry) ? feature.geometry : null;
    const coordinates = isCoordinatePair(geometry?.coordinates) ? geometry.coordinates : null;
    if (!coordinates) return null;

    const properties = isRecord(feature.properties) ? feature.properties : null;
    if (!properties) return null;

    const name = typeof properties.name === "string" ? properties.name : undefined;
    const street = typeof properties.street === "string" ? properties.street : undefined;
    const housenumber = typeof properties.housenumber === "string" ? properties.housenumber : undefined;
    const city =
        typeof properties.city === "string"
            ? properties.city
            : typeof properties.locality === "string"
              ? properties.locality
              : typeof properties.state === "string"
                ? properties.state
                : undefined;
    const osmValue = typeof properties.osm_value === "string" ? properties.osm_value : undefined;
    const osmKey = typeof properties.osm_key === "string" ? properties.osm_key : undefined;
    const osmType = typeof properties.osm_type === "string" ? properties.osm_type : undefined;
    const osmId =
        typeof properties.osm_id === "number" && Number.isFinite(properties.osm_id)
            ? properties.osm_id
            : undefined;

    const streetLine = [street, housenumber].filter(Boolean).join(" ") || undefined;
    const labelParts = [name, streetLine, city].filter(
        (part, index, arr): part is string =>
            typeof part === "string" && part.length > 0 && arr.indexOf(part) === index,
    );
    const label = labelParts.join(", ");
    if (!label) return null;

    const id = osmType && osmId != null ? `${osmType}:${osmId}` : label;

    return {
        id,
        label,
        name: name ?? streetLine ?? label,
        categories: [osmValue ?? osmKey].filter((c): c is string => typeof c === "string"),
        lat: coordinates[1],
        lng: coordinates[0],
    };
}

export async function searchPlaces(
    query: string,
    { proximity, signal }: PlaceSearchOptions,
): Promise<GeocodeResult[]> {
    const trimmed = query.trim();
    if (trimmed.length < MIN_SEARCH_QUERY_LENGTH) return [];

    const url = new URL("https://photon.komoot.io/api/");
    url.searchParams.set("q", trimmed);
    url.searchParams.set("lat", `${proximity.lat}`);
    url.searchParams.set("lon", `${proximity.lng}`);
    url.searchParams.set("limit", "5");
    url.searchParams.set("lang", "en");
    for (const tag of pointsTags) url.searchParams.append("osm_tag", tag);

    const response = await fetch(url, { signal });
    if (!response.ok) {
        throw new Error(`La búsqueda de lugares no está disponible (${response.status})`);
    }

    const payload: unknown = await response.json();
    if (!isRecord(payload) || !Array.isArray(payload.features)) return [];

    return payload.features
        .map(toGeocodeResult)
        .filter((result): result is GeocodeResult => result !== null)
        .sort(sortSearchResults(proximity));
}
