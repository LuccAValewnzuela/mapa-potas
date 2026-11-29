import { DivIcon, Icon, Marker, type LatLngExpression } from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png?url";
import markerIcon from "leaflet/dist/images/marker-icon.png?url";
import markerShadow from "leaflet/dist/images/marker-shadow.png?url";

export type MapPoint = {
    lat: number;
    lng: number;
};

export type MapFocusRequest = {
    point: MapPoint;
    nonce: number;
};

export const DEFAULT_MAP_CENTER: LatLngExpression = [49.194944, 16.607556];
export const DEFAULT_MAP_ZOOM = 12;

const OSM_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export const MAPTILER_API_KEY = import.meta.env.MAPTILER_API_KEY as string | undefined;
const MAPTILER_TILE_URL = `https://api.maptiler.com/maps/streets-v4/{z}/{x}/{y}.png?key=${MAPTILER_API_KEY}`;
const MAPTILER_ATTRIBUTION =
  '<a href="https://www.maptiler.com/" target="_blank" rel="noreferrer"><img src="https://api.maptiler.com/resources/logo.svg" alt="MapTiler logo" style="height:12px;vertical-align:middle" /></a>';

export const MAP_TILE_URL = MAPTILER_API_KEY ? MAPTILER_TILE_URL : OSM_TILE_URL;
export const MAP_ATTRIBUTION = MAPTILER_API_KEY ? MAPTILER_ATTRIBUTION : OSM_ATTRIBUTION;

export const DRAFT_MARKER_ICON = new DivIcon({
    className: "app-marker-icon",
    html: '<span class="app-marker app-marker--draft">+</span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
});

export const SOLO_MARKER_ICON = new DivIcon({
    className: "app-marker-icon",
    html: '<span class="app-marker app-marker--solo">1</span>',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
});

export function createPlaceMarkerIcon(count: number) {
    return new DivIcon({
        className: "app-marker-icon",
        html: `<span class="app-marker">${count}</span>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
    });
}

export const SEARCH_RESULT_MARKER_ICON = new DivIcon({
    className: "app-marker-icon",
    html: '<span class="app-marker app-marker--search"></span>',
    iconSize: [26, 26],
    iconAnchor: [13, 13],
});

export function setupLeafletIcons() {
    const defaultIcon = new Icon({
        iconRetinaUrl: markerIcon2x,
        iconUrl: markerIcon,
        shadowUrl: markerShadow,
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        tooltipAnchor: [16, -28],
        shadowSize: [41, 41]
    });
    Marker.prototype.options.icon = defaultIcon;
}