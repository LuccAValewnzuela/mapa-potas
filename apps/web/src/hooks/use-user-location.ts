import type { MapPoint } from "@/lib/map-config";
import { useEffect, useState } from "react";

const GEOLOCATION_OPTIONS: PositionOptions = {
    enableHighAccuracy: false,
    timeout: 10_000,
    maximumAge: 60_000,
};

let locationRequest: Promise<MapPoint | null> | null = null;

function requestUserLocation(): Promise<MapPoint | null> {
    if (locationRequest) return locationRequest;

    locationRequest = new Promise((resolve) => {
        if (typeof navigator === "undefined" || !navigator.geolocation) {
            resolve(null);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                const { latitude, longitude } = coords;
                resolve(
                    Number.isFinite(latitude) && Number.isFinite(longitude)
                        ? { lat: latitude, lng: longitude }
                        : null,
                );
            },
            () => resolve(null),
            GEOLOCATION_OPTIONS,
        );
    });

    return locationRequest;
}

export function useUserLocation(): MapPoint | null {
    const [userLocation, setUserLocation] = useState<MapPoint | null>(null);

    useEffect(() => {
        let active = true;

        void requestUserLocation().then((point) => {
            if (active) setUserLocation(point);
        });

        return () => {
            active = false;
        };
    }, []);

    return userLocation;
}
