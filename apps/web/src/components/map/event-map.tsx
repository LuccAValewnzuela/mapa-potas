import type { Event } from "@/lib/api";
import type { GeocodeResult } from "@/lib/geocoding";
import {
    DEFAULT_MAP_CENTER,
    DEFAULT_MAP_ZOOM,
    createPlaceMarkerIcon,
    DRAFT_MARKER_ICON,
    EVENT_MARKER_ICON,
    MAP_ATTRIBUTION,
    MAP_TILE_URL,
    SEARCH_RESULT_MARKER_ICON,
    setupLeafletIcons,
    type MapFocusRequest,
    type MapPoint,
} from "@/lib/map-config";
import { latLngBounds } from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import type { PlaceGroup } from "./group-events";
import { MapClickHandler } from "./map-click-handler";

type EventsMapProps = {
    groups: PlaceGroup[];
    orphans: Event[];
    draftPoint: MapPoint | null;
    searchResult: GeocodeResult | null;
    focusRequest: MapFocusRequest | null;
    onMapClick: (point: MapPoint) => void;
    onCenterChange: (point: MapPoint) => void;
    onSelectPlace: (group: PlaceGroup) => void;
    onSelectEvent: (event: Event) => void;
};

setupLeafletIcons();

function FitToEvents({
    groups,
    orphans,
    skip,
}: {
    groups: PlaceGroup[];
    orphans: Event[];
    skip: boolean;
}) {
    const map = useMap();
    const hasFocused = useRef(false);
    useEffect(() => {
        if (skip) {
            hasFocused.current = true;
            return;
        }
        if (hasFocused.current) return;

        const points: [number, number][] = [
            ...groups.map((group) => [group.place.latitude, group.place.longitude] as [number, number]),
            ...orphans.map((event) => [event.latitude, event.longitude] as [number, number]),
        ];

        if(points.length === 0) return;
        map.fitBounds(latLngBounds(points), { padding: [48, 48], maxZoom: 14 });
    }, [groups, orphans, map, skip]);

    return null;
}

function MapCenterReporter({ onChange }: { onChange: (point: MapPoint) => void }) {
    const map = useMap();

    useEffect(() => {
        const center = map.getCenter();
        onChange({ lat: center.lat, lng: center.lng });
    }, [map, onChange]);

    useMapEvents({
        moveend() {
            const center = map.getCenter();
            onChange({ lat: center.lat, lng: center.lng });
        },
    });

    return null;
}

function FlyToFocus({ request }: { request: MapFocusRequest | null }) {
    const map = useMap();

    useEffect(() => {
        if (!request) return;
        map.flyTo([request.point.lat, request.point.lng], Math.max(map.getZoom(), 15), {
            duration: 1,
        });
    }, [map, request]);

    return null;
}

export function EventsMap({
    groups,
    orphans,
    draftPoint,
    searchResult,
    focusRequest,
    onMapClick,
    onCenterChange,
    onSelectPlace,
    onSelectEvent,
}: EventsMapProps) {
    const placeIcons = useMemo(
        () =>
            new Map(
                groups.map(group => [
                    group.place.id,
                    group.events.length > 1 ? createPlaceMarkerIcon(group.events.length) : EVENT_MARKER_ICON,
                ]),
            ),
        [groups],
    );

    return (
        <MapContainer
            center={DEFAULT_MAP_CENTER}
            zoom={DEFAULT_MAP_ZOOM}
            zoomControl={false}
            scrollWheelZoom
            className="h-full w-full"
        >
            <TileLayer attribution={MAP_ATTRIBUTION} url={MAP_TILE_URL} crossOrigin minZoom={1} />
            <MapCenterReporter onChange={onCenterChange} />
            <FitToEvents groups={groups} orphans={orphans} skip={focusRequest !== null} />
            <FlyToFocus request={focusRequest} />
            <MapClickHandler onClick={onMapClick} />

            {searchResult ? (
                <Marker
                    position={[searchResult.lat, searchResult.lng]}
                    icon={SEARCH_RESULT_MARKER_ICON}
                >
                    <Tooltip>{searchResult.label}</Tooltip>
                </Marker>
            ) : null}

            {draftPoint ? (
                <Marker
                    position={[draftPoint.lat, draftPoint.lng]}
                    icon={DRAFT_MARKER_ICON}
                    interactive={false}
                />
            ) : null}

            {groups.map(group => (
                <Marker
                    key={group.place.id}
                    position={[group.place.latitude, group.place.longitude]}
                    icon={placeIcons.get(group.place.id)}
                    eventHandlers={{ click: () => onSelectPlace(group)}} />
            ))}
            {orphans.map(event => (
                <Marker
                    key={event.id}
                    position={[event.latitude, event.longitude]}
                    icon={EVENT_MARKER_ICON}
                    eventHandlers={{ click: () => onSelectEvent(event)}} />
            ))}
            
        </MapContainer>
    );
}
