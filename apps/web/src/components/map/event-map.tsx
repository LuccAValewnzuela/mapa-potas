import {
    DEFAULT_MAP_CENTER,
    DEFAULT_MAP_ZOOM,
    createPlaceMarkerIcon,
    DRAFT_MARKER_ICON,
    MAP_ATTRIBUTION,
    MAP_TILE_URL,
    setupLeafletIcons,
    SOLO_MARKER_ICON,
    type MapPoint,
} from "@/lib/map-config";
import { latLngBounds } from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import type { Event } from "@/lib/api";
import type { PlaceGroup } from "./group-events";
import { MapClickHandler } from "./map-click-handler";

type EventsMapProps = {
    groups: PlaceGroup[];
    orphans: Event[];
    draftPoint: MapPoint | null;
    onMapClick: (point: MapPoint) => void;
    onSelectPlace: (group: PlaceGroup) => void;
    onSelectEvent: (event: Event) => void;
};

setupLeafletIcons();

function FitToEvents({ groups, orphans }: { groups: PlaceGroup[]; orphans: Event[] }) {
    const map = useMap();
    useEffect(() => {
        const points: [number, number][] = [
            ...groups.map((group) => [group.place.latitude, group.place.longitude] as [number, number]),
            ...orphans.map((event) => [event.latitude, event.longitude] as [number, number]),
        ];

        if(points.length === 0) return;
        map.fitBounds(latLngBounds(points), { padding: [48, 48], maxZoom: 14 });
    }, [groups, orphans, map]);

    return null;
}

export function EventsMap({ groups, orphans, draftPoint, onMapClick, onSelectPlace, onSelectEvent }: EventsMapProps) {
    const placeIcons = useMemo(
        () => new Map(groups.map(group => [group.place.id, createPlaceMarkerIcon(group.events.length)])),
        [groups],
    );

    return (
        <MapContainer
            center={DEFAULT_MAP_CENTER}
            zoom={DEFAULT_MAP_ZOOM}
            scrollWheelZoom
            className="h-full w-full"
        >
            <TileLayer attribution={MAP_ATTRIBUTION} url={MAP_TILE_URL} crossOrigin minZoom={1} />
            <FitToEvents groups={groups} orphans={orphans} />
            <MapClickHandler onClick={onMapClick} />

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
                    icon={SOLO_MARKER_ICON}
                    eventHandlers={{ click: () => onSelectEvent(event)}} />
            ))}
            
        </MapContainer>
    );
}
