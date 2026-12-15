import { useEffect } from "react";
import { useMap } from "react-leaflet";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";

export function MapLibreLayer({ style, attribution }: { style: string; attribution?: string }) {
	const map = useMap();
	useEffect(() => {
		const gl = maplibreGL({
			style,
			...(attribution ? { attributionControl: { customAttribution: attribution } } : {}),
		} as Parameters<typeof maplibreGL>[0]).addTo(map);
		return () => {
			map.removeLayer(gl);
		};
	}, [map, style, attribution]);
	return null;
}