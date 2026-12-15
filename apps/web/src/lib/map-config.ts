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

const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export const MAP_ATTRIBUTION = OSM_ATTRIBUTION;

export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

export const DRAFT_MARKER_ICON = new DivIcon({
    className: "app-marker-icon",
    html: '<span class="app-marker app-marker--draft">+</span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
});

export const EVENT_MARKER_ICON = new Icon({
    iconUrl: "/pota-marker.png",
    iconSize: [40, 40],
    iconAnchor: [20, 37],
});

export function createPlaceMarkerIcon(count: number) {
    return new DivIcon({
        className: "app-marker-icon",
        html: `<span class="app-marker app-marker--group">${count}</span>`,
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