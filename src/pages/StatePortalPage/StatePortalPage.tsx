import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    CircleMarker,
    GeoJSON,
    MapContainer,
    TileLayer,
    Tooltip as LeafletTooltip,
    useMap,
} from 'react-leaflet';
import type { LatLngBoundsExpression, Layer, PathOptions } from 'leaflet';
import {
    ArrowRight,
    Loader2,
    MapPin,
    Search,
    ShieldAlert,
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { LanguageSwitcher } from '../../components/ui';
import { ENV } from '../../config/env';
import {
    fetchAllCities,
    fetchSantaCatarinaMunicipalMesh,
    normalizeLocationName,
    peekCachedScMesh,
    type IbgeGeoJsonCollection,
    type IbgeGeoJsonFeature,
} from '../../services';
import type { CityTenant } from '../../types';
import { CACHE_TTL, readCache, writeCache } from '../../utils';
import './StatePortalPage.css';

const SC_CENTER: [number, number] = [-27.25, -50.35];
const SC_BOUNDS: LatLngBoundsExpression = [
    [-29.38, -53.85],
    [-25.95, -48.3],
];
const CITIES_CACHE_KEY = 'portal_cities_list';

function ScMapBoundsController() {
    const map = useMap();

    useEffect(() => {
        let timerId: number | null = null;

        const fitState = () => {
            map.invalidateSize();
            map.fitBounds(SC_BOUNDS, { padding: [16, 16] });
        };

        const handleResize = () => {
            if (timerId !== null) window.clearTimeout(timerId);
            timerId = window.setTimeout(fitState, 160);
        };

        fitState();
        window.addEventListener('resize', handleResize);

        return () => {
            if (timerId !== null) window.clearTimeout(timerId);
            window.removeEventListener('resize', handleResize);
        };
    }, [map]);

    return null;
}

export function StatePortalPage() {
    const { t, i18n } = useTranslation('portal');
    const navigate = useNavigate();

    const [cities, setCities] = useState<CityTenant[]>(
        () => readCache<CityTenant[]>(CITIES_CACHE_KEY)?.data ?? []
    );
    const [scMesh, setScMesh] = useState<IbgeGeoJsonCollection | null>(
        () => peekCachedScMesh()
    );
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState<boolean>(
        () => readCache<CityTenant[]>(CITIES_CACHE_KEY) === null
    );

    useEffect(() => {
        document.title = t('documentTitle');
    }, [t]);

    useEffect(() => {
        let isMounted = true;

        async function loadPortalData() {
            const cachedCities = readCache<CityTenant[]>(CITIES_CACHE_KEY);
            const shouldFetchCities = !cachedCities || cachedCities.isExpired;

            const citiesPromise = shouldFetchCities
                ? fetchAllCities()
                : Promise.resolve(cachedCities.data);

            const [citiesResult, meshResult] = await Promise.allSettled([
                citiesPromise,
                fetchSantaCatarinaMunicipalMesh(),
            ]);

            if (!isMounted) return;

            if (citiesResult.status === 'fulfilled') {
                setCities(citiesResult.value);
                if (shouldFetchCities) {
                    writeCache(
                        CITIES_CACHE_KEY,
                        citiesResult.value,
                        CACHE_TTL.CITIES_LIST_MS
                    );
                }
            }

            if (meshResult.status === 'fulfilled') {
                setScMesh(meshResult.value);
            }

            setIsLoading(false);
        }

        void loadPortalData();

        return () => {
            isMounted = false;
        };
    }, []);

    const activeCityByNormalizedName = useMemo(() => {
        const map = new Map<string, CityTenant>();
        for (const city of cities) {
            map.set(normalizeLocationName(city.name), city);
        }
        return map;
    }, [cities]);

    const filteredCities = useMemo(() => {
        const q = normalizeLocationName(searchQuery);
        if (!q) return cities;
        return cities.filter((city) =>
            normalizeLocationName(city.name).includes(q)
        );
    }, [cities, searchQuery]);

    const getFeatureStyle = (feature?: IbgeGeoJsonFeature): PathOptions => {
        const normName = feature?.properties?.normalizedName ?? '';
        const matchedCity = activeCityByNormalizedName.get(normName);

        if (matchedCity) {
            const color = matchedCity.themeColor || '#3b82f6';
            return {
                color: '#ffffff',
                weight: 2,
                fillColor: color,
                fillOpacity: 0.65,
            };
        }

        return {
            color: '#475569',
            weight: 0.8,
            fillColor: '#1e293b',
            fillOpacity: 0.35,
        };
    };

    const handleEachFeature = (feature: IbgeGeoJsonFeature, layer: Layer) => {
        const officialName =
            feature.properties.municipalityName ?? t('map.defaultMunicipality');
        const normName = feature.properties.normalizedName ?? '';
        const matchedCity = activeCityByNormalizedName.get(normName);

        if (matchedCity) {
            layer.bindTooltip(
                t('map.tooltipActive', {
                    name: matchedCity.name,
                    state: matchedCity.state,
                }),
                { sticky: true, className: 'hg-sc-tooltip' }
            );

            layer.on({
                mouseover: (e) => {
                    const target = e.target;
                    target.setStyle({
                        weight: 3,
                        fillOpacity: 0.85,
                    });
                },
                mouseout: (e) => {
                    const target = e.target;
                    target.setStyle(getFeatureStyle(feature));
                },
                click: () => {
                    navigate(`/${matchedCity.slug}`);
                },
            });
        } else {
            layer.bindTooltip(t('map.tooltipInactive', { name: officialName }), {
                sticky: true,
                className: 'hg-sc-tooltip',
            });

            layer.on({
                mouseover: (e) => {
                    const target = e.target;
                    target.setStyle({
                        fillColor: '#334155',
                        fillOpacity: 0.55,
                    });
                },
                mouseout: (e) => {
                    const target = e.target;
                    target.setStyle(getFeatureStyle(feature));
                },
            });
        }
    };

    return (
        <div className="hg-portal-page">
            <header className="hg-portal-header">
                <div className="hg-portal-brand">
                    <div className="hg-portal-brand-shield">
                        <ShieldAlert size={24} />
                    </div>
                    <div className="hg-portal-brand-text">
                        <h1>{t('header.title')}</h1>
                        <p>{t('header.subtitle')}</p>
                    </div>
                </div>

                <div className="hg-portal-stats">
                    <span className="hg-portal-stat-pill">
                        <span className="hg-portal-stat-dot" />
                        <span>{t('header.integratedCount', { count: cities.length })}</span>
                    </span>
                    <LanguageSwitcher />
                </div>
            </header>

            <main className="hg-portal-main">
                <section
                    className="hg-portal-map-card"
                    aria-label={t('map.ariaLabel')}
                >
                    <div className="hg-portal-map-overlay-info">
                        <h2>{t('map.title')}</h2>
                        <p>{t('map.subtitle')}</p>
                    </div>

                    <div className="hg-portal-map-viewport">
                        <MapContainer
                            center={SC_CENTER}
                            zoom={8}
                            zoomSnap={0.25}
                            scrollWheelZoom={true}
                            className="hg-portal-leaflet"
                        >
                            <ScMapBoundsController />

                            <TileLayer
                                attribution='&copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, FAO, NOAA, USGS'
                                url={ENV.ARCGIS_DARK_CANVAS_TILE_URL}
                            />

                            {scMesh && (
                                <GeoJSON
                                    key={`sc-mesh-${cities.length}-${i18n.language}`}
                                    data={scMesh as never}
                                    style={(feature) =>
                                        getFeatureStyle(feature as IbgeGeoJsonFeature | undefined)
                                    }
                                    onEachFeature={(feature, layer) =>
                                        handleEachFeature(feature as IbgeGeoJsonFeature, layer)
                                    }
                                />
                            )}

                            {cities.map((city) => (
                                <CircleMarker
                                    key={city.id}
                                    center={[city.mapLat, city.mapLng]}
                                    radius={7}
                                    pathOptions={{
                                        color: '#ffffff',
                                        weight: 2,
                                        fillColor: city.themeColor || '#3b82f6',
                                        fillOpacity: 1,
                                    }}
                                    eventHandlers={{
                                        click: () => navigate(`/${city.slug}`),
                                    }}
                                >
                                    <LeafletTooltip direction="top" className="hg-sc-tooltip">
                                        {t('map.markerTooltip', {
                                            name: city.name,
                                            state: city.state,
                                        })}
                                    </LeafletTooltip>
                                </CircleMarker>
                            ))}
                        </MapContainer>
                    </div>

                    <div className="hg-portal-map-legend">
                        <div className="hg-portal-legend-row">
                            <span className="hg-portal-swatch-active" />
                            <span>{t('map.legendActive')}</span>
                        </div>
                        <div className="hg-portal-legend-row">
                            <span className="hg-portal-swatch-inactive" />
                            <span>{t('map.legendInactive')}</span>
                        </div>
                    </div>
                </section>

                <aside className="hg-portal-sidebar">
                    <div className="hg-portal-sidebar-header">
                        <h2>{t('sidebar.title')}</h2>
                        <p>{t('sidebar.subtitle')}</p>
                    </div>

                    <div className="hg-portal-search-box">
                        <Search size={16} className="hg-portal-search-icon" />
                        <input
                            type="text"
                            className="hg-portal-search-input"
                            placeholder={t('sidebar.searchPlaceholder')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    {isLoading ? (
                        <div className="hg-portal-loading">
                            <Loader2 size={28} className="hg-spinner-icon" />
                            <p>{t('sidebar.loading')}</p>
                        </div>
                    ) : (
                        <div className="hg-portal-cities-list">
                            {filteredCities.map((city) => (
                                <button
                                    key={city.id}
                                    type="button"
                                    className="hg-portal-city-card"
                                    style={{
                                        borderLeftColor: city.themeColor || '#3b82f6',
                                    }}
                                    onClick={() => navigate(`/${city.slug}`)}
                                >
                                    <div className="hg-portal-city-info">
                                        <span className="hg-portal-city-name">
                                            {city.name} - {city.state}
                                        </span>
                                        <span className="hg-portal-city-meta">
                                            <MapPin size={13} />
                                            {t('sidebar.routeLabel', { slug: city.slug })}
                                        </span>
                                    </div>

                                    <span className="hg-portal-city-action">
                                        {t('sidebar.accessAction')} <ArrowRight size={15} />
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </aside>
            </main>
        </div>
    );
}