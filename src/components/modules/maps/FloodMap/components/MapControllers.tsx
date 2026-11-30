import { useEffect } from 'react';
import { useMap, useMapEvents } from 'react-leaflet';
import type { MapViewMode } from '../../../../../types';

export function MapViewportSync({
                                    center,
                                    isMaximized,
                                    activeMode,
                                }: {
    center: [number, number];
    isMaximized: boolean;
    activeMode: MapViewMode;
}) {
    const map = useMap();
    const [lat, lng] = center;

    useEffect(() => {
        map.setView([lat, lng], map.getZoom());
        const timer = window.setTimeout(() => {
            map.invalidateSize();
        }, 200);
        return () => window.clearTimeout(timer);
    }, [map, lat, lng]);

    useEffect(() => {
        map.invalidateSize();
        const timer = window.setTimeout(() => {
            map.invalidateSize();
        }, 180);
        return () => window.clearTimeout(timer);
    }, [map, isMaximized, activeMode]);

    useEffect(() => {
        const container = map.getContainer();
        if (typeof ResizeObserver === 'undefined') return;

        let timerId: number | null = null;
        const observer = new ResizeObserver(() => {
            if (timerId !== null) window.clearTimeout(timerId);
            timerId = window.setTimeout(() => {
                map.invalidateSize();
            }, 120);
        });

        observer.observe(container);
        return () => {
            if (timerId !== null) window.clearTimeout(timerId);
            observer.disconnect();
        };
    }, [map]);

    return null;
}

export function MapStreetFocusController({
                                             targetCoords,
                                         }: {
    targetCoords: [number, number] | null;
}) {
    const map = useMap();

    useEffect(() => {
        if (!targetCoords) return;
        map.flyTo(targetCoords, Math.max(map.getZoom(), 16), {
            duration: 0.75,
        });
    }, [map, targetCoords]);

    return null;
}

export function MapClickHandler({
                                    enabled,
                                    onMapClick,
                                }: {
    enabled: boolean;
    onMapClick: (lat: number, lng: number) => void;
}) {
    useMapEvents({
        click(e) {
            if (enabled) {
                onMapClick(e.latlng.lat, e.latlng.lng);
            }
        },
    });
    return null;
}