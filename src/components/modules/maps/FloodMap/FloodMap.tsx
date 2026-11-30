import { useState, useEffect, useMemo, useDeferredValue, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer } from 'react-leaflet';
import { MapPin, Maximize2, Minimize2, Plus } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { ENV } from '../../../../config/env';
import { useAuth, useMonitoring, useTenant } from '../../../../contexts';
import {
    evaluateImpactedStreets,
    fetchCitySimulationDataset,
    inspectStreetAtQuota,
    type CitySimulationDataset,
} from '../../../../services';
import type {
    MapLayer,
    MapViewMode,
    RiskZone,
    RiskZoneInput,
    SimulationStationProfile,
} from '../../../../types';
import {
    buildSimulationQuotaBrackets,
    buildSimulationStationProfiles,
    evaluateSimulationQuota,
} from '../../../../utils';
import { Button } from '../../../ui';
import { ImpactedStreetsPanel } from './components/ImpactedStreetsPanel';
import {
    MapClickHandler,
    MapStreetFocusController,
    MapViewportSync,
} from './components/MapControllers';
import { MapLayerControls } from './components/MapLayerControls';
import { MapLegend } from './components/MapLegend';
import { RiskZoneModal } from './components/RiskZoneModal';
import { SimulationControlBar } from './components/SimulationControlBar';
import { StreetQuotaSearch } from './components/StreetQuotaSearch';
import { ActiveAlertsMapLayer } from './layers/ActiveAlertsMapLayer';
import { FloodSimulationLayer } from './layers/FloodSimulationLayer';
import { FloodZonesLayer } from './layers/FloodZonesLayer';
import { LandslideZonesLayer } from './layers/LandslideZonesLayer';
import { TelemetryStationsLayer } from './layers/TelemetryStationsLayer';
import './FloodMap.css';

export function FloodMap() {
    const { t } = useTranslation(['maps', 'common']);
    const { tenant, citySlug, coordinates, cityDisplayName } = useTenant();
    const { isCoordinator } = useAuth();
    const {
        rivers,
        historyData,
        alerts,
        riskZones,
        stationMarkers,
        addRiskZone,
        editRiskZone,
        removeRiskZone,
    } = useMonitoring();

    const mapWrapperRef = useRef<HTMLDivElement | null>(null);
    const [cityLat, cityLng] = coordinates;

    const simulationStations = useMemo(() => {
        const profiles = buildSimulationStationProfiles(
            rivers,
            historyData,
            stationMarkers,
            coordinates,
            tenant?.name ?? cityDisplayName
        );
        return profiles.map((profile) => ({
            ...profile,
            brackets: profile.brackets.map((bracket) => ({
                ...bracket,
                label: t(`common:quota.${bracket.status}`),
            })),
        }));
    }, [
        rivers,
        historyData,
        stationMarkers,
        coordinates,
        tenant?.name,
        cityDisplayName,
        t,
    ]);

    const defaultSimulationStation = useMemo<SimulationStationProfile>(() => {
        const defaultThresholds = { attention: 4.0, warning: 6.0, emergency: 8.0 };
        const cityLabel = tenant?.name ?? cityDisplayName;

        return {
            stationId: `sim-fallback-${citySlug}`,
            riverName: t('maps:fallbackStation.riverName', { city: cityLabel }),
            stationName: t('maps:fallbackStation.stationName'),
            displayLabel: t('maps:fallbackStation.displayLabel', { city: cityLabel }),
            coordinates,
            currentLevel: 2.0,
            minScaleMeters: 0,
            maxScaleMeters: 12,
            thresholds: defaultThresholds,
            brackets: buildSimulationQuotaBrackets(defaultThresholds, 2.0, 0),
        };
    }, [citySlug, tenant?.name, cityDisplayName, coordinates, t]);

    const effectiveSimulationStations =
        simulationStations.length > 0
            ? simulationStations
            : [defaultSimulationStation];

    const [selectedStationId, setSelectedStationId] = useState<string>('');
    const [activeMode, setActiveMode] = useState<MapViewMode>('FLOOD');

    const selectedStation = useMemo(
        () =>
            effectiveSimulationStations.find(
                (s) => s.stationId === selectedStationId
            ) ?? effectiveSimulationStations[0],
        [effectiveSimulationStations, selectedStationId]
    );

    const [simulatedLevel, setSimulatedLevel] = useState<number>(
        () => selectedStation.currentLevel
    );
    const deferredSimulatedLevel = useDeferredValue(simulatedLevel);

    const [simulationDataset, setSimulationDataset] =
        useState<CitySimulationDataset | null>(null);
    const [selectedStreetId, setSelectedStreetId] = useState<string | null>(null);
    const [focusedStreetCoords, setFocusedStreetCoords] = useState<
        [number, number] | null
    >(null);

    const [showStations, setShowStations] = useState<boolean>(true);
    const [isMaximized, setIsMaximized] = useState<boolean>(false);
    const [isPickingLocation, setIsPickingLocation] = useState<boolean>(false);
    const [showModal, setShowModal] = useState<boolean>(false);
    const [editingZone, setEditingZone] = useState<RiskZone | null>(null);
    const [pickedCoords, setPickedCoords] = useState<[number, number] | null>(
        null
    );

    const activeQuotaBracket = useMemo(
        () => evaluateSimulationQuota(simulatedLevel, selectedStation.brackets),
        [simulatedLevel, selectedStation.brackets]
    );

    const activeMapCenter = useMemo<[number, number]>(() => {
        if (activeMode === 'SIMULATION') {
            return selectedStation.coordinates;
        }
        return coordinates;
    }, [activeMode, selectedStation.coordinates, coordinates]);

    useEffect(() => {
        if (simulationDataset?.citySlug === citySlug) return;

        let isMounted = true;
        let idleId: number | null = null;
        let timeoutId: number | null = null;

        const loadSimulationData = async () => {
            const dataset = await fetchCitySimulationDataset(citySlug, [
                cityLat,
                cityLng,
            ]);
            if (!isMounted) return;
            setSimulationDataset(dataset);
        };

        if (activeMode === 'SIMULATION') {
            void loadSimulationData();
        } else {
            const startPrefetch = () => {
                void loadSimulationData();
            };

            if (typeof window.requestIdleCallback === 'function') {
                idleId = window.requestIdleCallback(startPrefetch, { timeout: 2500 });
            } else {
                timeoutId = window.setTimeout(startPrefetch, 1200);
            }
        }

        return () => {
            isMounted = false;
            if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
                window.cancelIdleCallback(idleId);
            }
            if (timeoutId !== null) {
                window.clearTimeout(timeoutId);
            }
        };
    }, [activeMode, citySlug, cityLat, cityLng, simulationDataset?.citySlug]);

    const currentCityStreets = useMemo(
        () =>
            simulationDataset?.citySlug === citySlug ? simulationDataset.streets : [],
        [simulationDataset, citySlug]
    );

    const currentHydroMesh = useMemo(
        () =>
            simulationDataset?.citySlug === citySlug
                ? simulationDataset.hydroMesh
                : null,
        [simulationDataset, citySlug]
    );

    const isLoadingSimulationData =
        activeMode === 'SIMULATION' && simulationDataset?.citySlug !== citySlug;

    const impactedStreets = useMemo(
        () =>
            evaluateImpactedStreets(
                currentCityStreets,
                selectedStation,
                deferredSimulatedLevel
            ),
        [currentCityStreets, selectedStation, deferredSimulatedLevel]
    );

    const inspectedDiagnostic = useMemo(() => {
        if (!selectedStreetId) return null;
        const found = currentCityStreets.find((s) => s.id === selectedStreetId);
        if (!found) return null;
        return inspectStreetAtQuota(found, selectedStation, deferredSimulatedLevel);
    }, [
        selectedStreetId,
        currentCityStreets,
        selectedStation,
        deferredSimulatedLevel,
    ]);

    useEffect(() => {
        if (!isMaximized) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !showModal) {
                if (isPickingLocation) {
                    setIsPickingLocation(false);
                } else {
                    setIsMaximized(false);
                }
            }
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isMaximized, showModal, isPickingLocation]);

    const { floodCount, landslideCount } = useMemo(() => {
        let flood = 0;
        let landslide = 0;
        for (const zone of riskZones) {
            if (zone.zoneType === 'FLOOD') flood += 1;
            else if (zone.zoneType === 'LANDSLIDE') landslide += 1;
        }
        return { floodCount: flood, landslideCount: landslide };
    }, [riskZones]);

    const scrollMapIntoViewIfCompact = () => {
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            mapWrapperRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
            });
        }
    };

    const handleSelectMode = (mode: MapViewMode) => {
        if (mode === 'SIMULATION' && activeMode !== 'SIMULATION') {
            setSimulatedLevel(selectedStation.currentLevel);
            setSelectedStreetId(null);
            setFocusedStreetCoords(null);
            setIsPickingLocation(false);
        }
        setActiveMode(mode);
    };

    const handleSelectSimulationStation = (newStationId: string) => {
        setSelectedStationId(newStationId);
        setSelectedStreetId(null);
        setFocusedStreetCoords(null);
        const target = effectiveSimulationStations.find(
            (s) => s.stationId === newStationId
        );
        if (target) {
            setSimulatedLevel(target.currentLevel);
        }
    };

    const handleFocusStreet = (streetId: string, coords: [number, number]) => {
        setSelectedStreetId(streetId);
        setFocusedStreetCoords([coords[0], coords[1]]);
        scrollMapIntoViewIfCompact();
    };

    const handleJumpToStreetQuota = (quotaMeters: number) => {
        setSimulatedLevel(quotaMeters);
        scrollMapIntoViewIfCompact();
    };

    const handleClearStreetSelection = () => {
        setSelectedStreetId(null);
        setFocusedStreetCoords(null);
    };

    const openCreateModal = (coords?: [number, number]) => {
        setEditingZone(null);
        setPickedCoords(coords ?? null);
        setIsPickingLocation(false);
        setShowModal(true);
    };

    const openEditModal = (zone: RiskZone) => {
        setEditingZone(zone);
        setPickedCoords(null);
        setIsPickingLocation(false);
        setShowModal(true);
    };

    const handleMapClick = (lat: number, lng: number) => {
        openCreateModal([Number(lat.toFixed(6)), Number(lng.toFixed(6))]);
    };

    const handleSaveZone = async (
        payload: RiskZoneInput,
        editingId: string | null
    ) => {
        if (editingId) {
            const updated = await editRiskZone(editingId, payload);
            setActiveMode(updated.zoneType);
        } else {
            const created = await addRiskZone(payload);
            setActiveMode(created.zoneType);
        }
        setShowModal(false);
    };

    const handleDeleteZone = async (id: string) => {
        if (!window.confirm(t('maps:header.confirmDeleteZone'))) return;
        await removeRiskZone(id);
    };

    const defaultModalLayer: MapLayer =
        activeMode === 'LANDSLIDE' ? 'LANDSLIDE' : 'FLOOD';

    return (
        <section
            className={`hg-surface-section hg-map-section ${
                isMaximized ? 'is-maximized' : ''
            }`}
            aria-labelledby="map-title"
        >
            <header className="hg-section-header">
                <div>
                    <h2 id="map-title" className="hg-section-title">
                        {t('maps:header.title')}
                    </h2>
                    {!isMaximized && (
                        <p className="hg-section-subtitle">
                            {t('maps:header.subtitle', { city: cityDisplayName })}
                        </p>
                    )}
                </div>

                {isCoordinator && activeMode !== 'SIMULATION' && (
                    <div className="hg-map-actions">
                        <Button
                            variant={isPickingLocation ? 'success' : 'dark'}
                            leftIcon={<MapPin size={18} />}
                            onClick={() => setIsPickingLocation((prev) => !prev)}
                        >
                            {isPickingLocation
                                ? t('maps:header.pickLocationActive')
                                : t('maps:header.pickLocation')}
                        </Button>

                        <Button
                            variant="primary"
                            leftIcon={<Plus size={18} />}
                            onClick={() => openCreateModal()}
                        >
                            {t('maps:header.newRiskZone')}
                        </Button>
                    </div>
                )}
            </header>

            <div className="hg-map-container-query">
                <div
                    className={`hg-map-workspace ${
                        activeMode === 'SIMULATION' ? 'is-simulation' : ''
                    }`}
                >
                    <MapLayerControls
                        activeMode={activeMode}
                        onSelectMode={handleSelectMode}
                        showStations={showStations}
                        onToggleStations={() => setShowStations((prev) => !prev)}
                        floodCount={floodCount}
                        landslideCount={landslideCount}
                        stationsCount={stationMarkers.length}
                    />

                    <div
                        ref={mapWrapperRef}
                        className={`hg-map-wrapper ${
                            isPickingLocation ? 'picking-mode' : ''
                        }`}
                    >
                        <MapContainer
                            center={activeMapCenter}
                            zoom={14}
                            scrollWheelZoom={true}
                            preferCanvas={true}
                            className="hg-leaflet-container"
                        >
                            <MapViewportSync
                                center={activeMapCenter}
                                isMaximized={isMaximized}
                                activeMode={activeMode}
                            />
                            <MapStreetFocusController targetCoords={focusedStreetCoords} />
                            <MapClickHandler
                                enabled={
                                    isCoordinator &&
                                    isPickingLocation &&
                                    activeMode !== 'SIMULATION'
                                }
                                onMapClick={handleMapClick}
                            />

                            <TileLayer
                                attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
                                url={ENV.ARCGIS_TILE_URL}
                            />

                            {activeMode === 'FLOOD' && (
                                <FloodZonesLayer
                                    zones={riskZones}
                                    isCoordinator={isCoordinator}
                                    onEdit={openEditModal}
                                    onDelete={handleDeleteZone}
                                />
                            )}

                            {activeMode === 'LANDSLIDE' && (
                                <LandslideZonesLayer
                                    zones={riskZones}
                                    isCoordinator={isCoordinator}
                                    onEdit={openEditModal}
                                    onDelete={handleDeleteZone}
                                />
                            )}

                            {activeMode === 'SIMULATION' && (
                                <>
                                    <TileLayer
                                        url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
                                        opacity={0.75}
                                    />

                                    <FloodSimulationLayer
                                        hydroMesh={currentHydroMesh}
                                        isLoadingData={isLoadingSimulationData}
                                        selectedStation={selectedStation}
                                        stationCoordinates={activeMapCenter}
                                        simulatedLevel={simulatedLevel}
                                        impactedStreets={impactedStreets}
                                        inspectedDiagnostic={inspectedDiagnostic}
                                        onSelectStreet={handleFocusStreet}
                                    />
                                </>
                            )}

                            {showStations && (
                                <TelemetryStationsLayer stations={stationMarkers} />
                            )}

                            <ActiveAlertsMapLayer alerts={alerts} cityCenter={coordinates} />
                        </MapContainer>

                        <button
                            type="button"
                            className="hg-map-fullscreen-fab"
                            onClick={() => setIsMaximized((prev) => !prev)}
                            title={
                                isMaximized
                                    ? t('maps:header.minimizeMapTitle')
                                    : t('maps:header.maximizeMapTitle')
                            }
                            aria-label={
                                isMaximized
                                    ? t('maps:header.minimizeMapAria')
                                    : t('maps:header.maximizeMapAria')
                            }
                        >
                            {isMaximized ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                        </button>

                        <MapLegend
                            activeMode={activeMode}
                            showStations={showStations}
                            quotaBrackets={selectedStation.brackets}
                            activeQuotaStatus={activeQuotaBracket.status}
                        />
                    </div>

                    {activeMode === 'SIMULATION' && (
                        <>
                            <SimulationControlBar
                                stations={effectiveSimulationStations}
                                selectedStation={selectedStation}
                                simulatedLevel={simulatedLevel}
                                activeBracket={activeQuotaBracket}
                                onSelectStation={handleSelectSimulationStation}
                                onChangeLevel={setSimulatedLevel}
                                onResetToRealLevel={() =>
                                    setSimulatedLevel(selectedStation.currentLevel)
                                }
                            />

                            <div className="hg-sim-right-dock">
                                <StreetQuotaSearch
                                    cityName={tenant?.name ?? cityDisplayName}
                                    streets={currentCityStreets}
                                    selectedStation={selectedStation}
                                    simulatedLevel={deferredSimulatedLevel}
                                    inspectedDiagnostic={inspectedDiagnostic}
                                    onSelectStreet={handleFocusStreet}
                                    onClearSelection={handleClearStreetSelection}
                                    onJumpToQuota={handleJumpToStreetQuota}
                                />

                                <ImpactedStreetsPanel
                                    impactedStreets={impactedStreets}
                                    totalCatalogCount={currentCityStreets.length}
                                    simulatedLevel={deferredSimulatedLevel}
                                    selectedStreetId={selectedStreetId}
                                    isLoading={isLoadingSimulationData}
                                    onSelectStreet={handleFocusStreet}
                                />
                            </div>
                        </>
                    )}
                </div>
            </div>

            <RiskZoneModal
                isOpen={showModal}
                editingZone={editingZone}
                defaultCoordinates={pickedCoords ?? coordinates}
                defaultLayer={defaultModalLayer}
                onClose={() => setShowModal(false)}
                onSubmitZone={handleSaveZone}
            />
        </section>
    );
}