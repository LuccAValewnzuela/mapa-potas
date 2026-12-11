import type { Place } from "@/lib/api";
import type { GeocodeResult } from "./geocoding";

export type PlaceSearchSource = "database" | "map";

export type PlaceSearchResult = GeocodeResult & {
  source: PlaceSearchSource;
  place?: Place;
};

type PlaceLike = {
  name: string;
  lat: number;
  lng: number;
};

const DUPLICATE_DISTANCE_METERS = 50;

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const earthRadiusMeters = 6_371_000;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusMeters * Math.asin(Math.sqrt(a));
}

function normalizeName(value: string) {
  return value.trim().toLocaleLowerCase();
}

export function toPlaceSearchResult(place: Place): PlaceSearchResult {
  return {
    id: `place-${place.id}`,
    label: place.name,
    name: place.name,
    categories: ["Lugar guardado"],
    lat: place.latitude,
    lng: place.longitude,
    source: "database",
    place,
  };
}

export function isDuplicatePlace(a: PlaceLike, b: PlaceLike) {
  if (normalizeName(a.name) !== normalizeName(b.name)) return false;
  return distanceMeters(a.lat, a.lng, b.lat, b.lng) <= DUPLICATE_DISTANCE_METERS;
}
