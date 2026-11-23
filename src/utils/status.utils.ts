import i18n, { formatNumber } from '../i18n';
import type {
    AlertData,
    CityOperationalStatus,
    CityStatusSummary,
    ForecastSeverity,
    MapLayer,
    OfficialAlertSeverity,
    RiskLevel,
    RiverData,
    RiverHistoryData,
    RiverStatus,
    RiverThresholds,
    SimulationQuotaBracket,
    SimulationStationProfile,
    TelemetryStationMarker,
    WeatherType,
} from '../types';
import { formatAlertIssuedAt } from './date.utils';

export const RIVER_STATUS_LABELS: Record<RiverStatus, string> = {
    CRITICAL: 'CRÍTICO',
    WARNING: 'ATENÇÃO',
    NORMAL: 'NORMAL',
    BELOW: 'ABAIXO',
};

export const RIVER_STATUS_BADGE_VARIANT: Record<
    RiverStatus,
    'critical' | 'warning' | 'normal' | 'below'
> = {
    CRITICAL: 'critical',
    WARNING: 'warning',
    NORMAL: 'normal',
    BELOW: 'below',
};

export const OFFICIAL_ALERT_SEVERITY_LABELS: Record<
    OfficialAlertSeverity,
    string
> = {
    CRITICAL: 'CRÍTICO',
    WARNING: 'ALERTA',
    WATCH: 'ATENÇÃO',
};

export const FORECAST_SEVERITY_LABELS: Record<ForecastSeverity, string> = {
    NORMAL: 'Sem Risco',
    WATCH: 'Atenção',
    WARNING: 'Alerta',
    DANGER: 'Emergência',
};

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
    HIGH: 'Alto',
    MEDIUM: 'Médio',
    LOW: 'Baixo',
};

const CITY_STATUS_KEYS = {
    NORMAL: 'status.city.NORMAL',
    WARNING: 'status.city.WARNING',
    ALERT: 'status.city.ALERT',
    CRITICAL: 'status.city.CRITICAL',
    UNAVAILABLE: 'status.city.UNAVAILABLE',
    STALE: 'status.city.STALE',
    BELOW: 'status.city.NORMAL',
} as const;

const RIVER_STATUS_KEYS = {
    CRITICAL: 'status.river.CRITICAL',
    WARNING: 'status.river.WARNING',
    NORMAL: 'status.river.NORMAL',
    BELOW: 'status.river.BELOW',
} as const;

const ALERT_SEVERITY_KEYS = {
    CRITICAL: 'status.alertSeverity.CRITICAL',
    WARNING: 'status.alertSeverity.WARNING',
    WATCH: 'status.alertSeverity.WATCH',
} as const;

const FORECAST_SEVERITY_KEYS = {
    NORMAL: 'status.forecastSeverity.NORMAL',
    WATCH: 'status.forecastSeverity.WATCH',
    WARNING: 'status.forecastSeverity.WARNING',
    DANGER: 'status.forecastSeverity.DANGER',
} as const;

const RISK_LEVEL_KEYS = {
    HIGH: 'status.riskLevel.HIGH',
    MEDIUM: 'status.riskLevel.MEDIUM',
    LOW: 'status.riskLevel.LOW',
} as const;

const BULLETIN_HEADER_KEYS = {
    CRITICAL: 'bulletin.header.CRITICAL',
    WARNING: 'bulletin.header.WARNING',
    WATCH: 'bulletin.header.WATCH',
} as const;

export function getCityStatusLabel(status: CityOperationalStatus): string {
    return i18n.t(CITY_STATUS_KEYS[status], { ns: 'common' });
}

export function getRiverStatusLabel(status: RiverStatus): string {
    return i18n.t(RIVER_STATUS_KEYS[status], { ns: 'common' });
}

export function getOfficialAlertSeverityLabel(
    severity: OfficialAlertSeverity
): string {
    return i18n.t(ALERT_SEVERITY_KEYS[severity], { ns: 'common' });
}

export function getForecastSeverityLabel(severity: ForecastSeverity): string {
    return i18n.t(FORECAST_SEVERITY_KEYS[severity], { ns: 'common' });
}

export function getRiskLevelLabel(level: RiskLevel): string {
    return i18n.t(RISK_LEVEL_KEYS[level], { ns: 'common' });
}

export function evaluateCityGlobalStatus(
    rivers: RiverData[],
    alerts: AlertData[]
): CityStatusSummary {
    if (alerts.some((a) => a.severity === 'CRITICAL')) {
        return {
            status: 'CRITICAL',
            label: getCityStatusLabel('CRITICAL'),
            badgeVariant: 'critical',
        };
    }
    if (alerts.some((a) => a.severity === 'WARNING')) {
        return {
            status: 'ALERT',
            label: getCityStatusLabel('ALERT'),
            badgeVariant: 'warning',
        };
    }
    if (alerts.some((a) => a.severity === 'WATCH')) {
        return {
            status: 'WARNING',
            label: getCityStatusLabel('WARNING'),
            badgeVariant: 'watch',
        };
    }

    if (rivers.length === 0) {
        return {
            status: 'UNAVAILABLE',
            label: getCityStatusLabel('UNAVAILABLE'),
            badgeVariant: 'neutral',
        };
    }

    if (rivers.some((r) => r.status === 'CRITICAL')) {
        return {
            status: 'CRITICAL',
            label: getCityStatusLabel('CRITICAL'),
            badgeVariant: 'critical',
        };
    }
    if (rivers.some((r) => r.status === 'WARNING')) {
        return {
            status: 'WARNING',
            label: getCityStatusLabel('WARNING'),
            badgeVariant: 'warning',
        };
    }

    if (rivers.every((r) => r.isStale)) {
        return {
            status: 'STALE',
            label: getCityStatusLabel('STALE'),
            badgeVariant: 'watch',
        };
    }

    return {
        status: 'NORMAL',
        label: getCityStatusLabel('NORMAL'),
        badgeVariant: 'normal',
    };
}

export function mapBackendStationStatus(rawStatus: string): RiverStatus {
    switch (rawStatus.toUpperCase()) {
        case 'CRITICAL':
            return 'CRITICAL';
        case 'ALERT':
        case 'WARNING':
            return 'WARNING';
        case 'BELOW':
            return 'BELOW';
        default:
            return 'NORMAL';
    }
}

export function mapWmoToWeatherType(wmoCode: number): WeatherType {
    if (wmoCode >= 95) return 'STORMY';
    if (wmoCode >= 51 && wmoCode <= 82) return 'RAINY';
    if (wmoCode >= 1 && wmoCode <= 48) return 'PARTLY_CLOUDY';
    return 'SUNNY';
}

export function evaluateForecastSeverity(rainMm: number): ForecastSeverity {
    if (rainMm >= 60) return 'DANGER';
    if (rainMm >= 35) return 'WARNING';
    if (rainMm >= 15) return 'WATCH';
    return 'NORMAL';
}

export function getRiskZoneColor(level: RiskLevel, layer: MapLayer): string {
    const palette: Record<MapLayer, Record<RiskLevel, string>> = {
        FLOOD: {
            HIGH: '#3b82f6',
            MEDIUM: '#60a5fa',
            LOW: '#93c5fd',
        },
        LANDSLIDE: {
            HIGH: '#ef4444',
            MEDIUM: '#f97316',
            LOW: '#fcd34d',
        },
    };
    return palette[layer][level];
}

export function getHighestAlertSeverity(
    alerts: AlertData[]
): OfficialAlertSeverity | null {
    if (alerts.length === 0) return null;
    if (alerts.some((a) => a.severity === 'CRITICAL')) return 'CRITICAL';
    if (alerts.some((a) => a.severity === 'WARNING')) return 'WARNING';
    return 'WATCH';
}

export function formatAlertBulletinText(
    alert: AlertData,
    cityDisplayName: string
): string {
    const header = i18n.t(BULLETIN_HEADER_KEYS[alert.severity], { ns: 'common' });
    const issuedAtDisplay = alert.createdAtIso
        ? formatAlertIssuedAt(alert.createdAtIso)
        : alert.issuedAt;
    const guidelinesList = alert.instructions
        .map((item) => `• ${item}`)
        .join('\n');

    return [
        `${header} (${cityDisplayName})`,
        '',
        `*${i18n.t('bulletin.occurrence', { ns: 'common' })}:* ${alert.title}`,
        `*${i18n.t('bulletin.affectedRegion', { ns: 'common' })}:* ${alert.region}`,
        `*${i18n.t('bulletin.issuedAt', { ns: 'common' })}:* ${issuedAtDisplay}`,
        '',
        `*${i18n.t('bulletin.description', { ns: 'common' })}:* ${alert.description}`,
        '',
        `*${i18n.t('bulletin.guidelines', { ns: 'common' })}:*`,
        guidelinesList,
        '',
        `_${i18n.t('bulletin.footer', { ns: 'common', city: cityDisplayName })}_`,
    ].join('\n');
}

export function buildWhatsAppShareUrl(
    alert: AlertData,
    cityDisplayName: string
): string {
    const text = formatAlertBulletinText(alert, cityDisplayName);
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
}

export function buildSimulationQuotaBrackets(
    thresholds: RiverThresholds,
    currentLevel: number,
    minScaleMeters = 0
): SimulationQuotaBracket[] {
    const attention = Number(thresholds.attention.toFixed(2));
    const warning = Number(thresholds.warning.toFixed(2));
    const emergency = Number(thresholds.emergency.toFixed(2));

    const defaultObservation = attention * 0.8;
    const observationRaw =
        currentLevel < attention && currentLevel >= defaultObservation
            ? currentLevel + (attention - currentLevel) * 0.45
            : Math.max(minScaleMeters + 0.5, defaultObservation);
    const observation = Number(observationRaw.toFixed(2));

    const fmt = (val: number) =>
        formatNumber(val, { maximumFractionDigits: 2 });

    return [
        {
            status: 'NORMAL',
            label: i18n.t('quota.NORMAL', { ns: 'common' }),
            rangeText: i18n.t('quota.rangeBetween', {
                ns: 'common',
                min: fmt(minScaleMeters),
                max: fmt(observation),
            }),
            minMeters: minScaleMeters,
            maxMeters: observation,
            color: '#10b981',
        },
        {
            status: 'OBSERVATION',
            label: i18n.t('quota.OBSERVATION', { ns: 'common' }),
            rangeText: i18n.t('quota.rangeBetween', {
                ns: 'common',
                min: fmt(observation),
                max: fmt(attention),
            }),
            minMeters: observation,
            maxMeters: attention,
            color: '#eab308',
        },
        {
            status: 'ATTENTION',
            label: i18n.t('quota.ATTENTION', { ns: 'common' }),
            rangeText: i18n.t('quota.rangeBetween', {
                ns: 'common',
                min: fmt(attention),
                max: fmt(warning),
            }),
            minMeters: attention,
            maxMeters: warning,
            color: '#f97316',
        },
        {
            status: 'ALERT',
            label: i18n.t('quota.ALERT', { ns: 'common' }),
            rangeText: i18n.t('quota.rangeBetween', {
                ns: 'common',
                min: fmt(warning),
                max: fmt(emergency),
            }),
            minMeters: warning,
            maxMeters: emergency,
            color: '#ef4444',
        },
        {
            status: 'MAX_ALERT',
            label: i18n.t('quota.MAX_ALERT', { ns: 'common' }),
            rangeText: i18n.t('quota.rangeAbove', {
                ns: 'common',
                min: fmt(emergency),
            }),
            minMeters: emergency,
            maxMeters: null,
            color: '#9333ea',
        },
    ];
}

function normalizeTextSimple(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toUpperCase();
}

function calculateDistanceKmBetween(
    coordA: [number, number],
    coordB: [number, number]
): number {
    const R = 6371.0;
    const dLat = ((coordB[0] - coordA[0]) * Math.PI) / 180;
    const dLon = ((coordB[1] - coordA[1]) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((coordA[0] * Math.PI) / 180) *
        Math.cos((coordB[0] * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function buildSimulationStationProfiles(
    rivers: RiverData[],
    historyData: RiverHistoryData[],
    stationMarkers: TelemetryStationMarker[],
    cityCenter: [number, number],
    cityName: string
): SimulationStationProfile[] {
    if (rivers.length === 0) {
        return [];
    }

    const normCity = normalizeTextSimple(cityName.split('-')[0] ?? cityName);
    const MAX_LOCAL_CITY_RADIUS_KM = 10.0;
    const markerMap = new Map<string, TelemetryStationMarker>();
    for (const m of stationMarkers) {
        markerMap.set(m.stationCode, m);
    }

    const localRivers = rivers.filter((river) => {
        const normLocation = normalizeTextSimple(river.location);
        if (normCity.length >= 3 && normLocation.includes(normCity)) {
            return true;
        }
        const parentheticalMatch = normLocation.match(/\(([^)]+)\)$/);
        if (parentheticalMatch && !parentheticalMatch[1].includes(normCity)) {
            return false;
        }
        const marker = markerMap.get(river.id);
        if (!marker) return false;
        return (
            calculateDistanceKmBetween(cityCenter, marker.coordinates) <=
            MAX_LOCAL_CITY_RADIUS_KM
        );
    });

    const targetRivers =
        localRivers.length > 0
            ? localRivers
            : [...rivers]
                .sort((a, b) => {
                    const coordsA = markerMap.get(a.id)?.coordinates ?? cityCenter;
                    const coordsB = markerMap.get(b.id)?.coordinates ?? cityCenter;
                    return (
                        calculateDistanceKmBetween(cityCenter, coordsA) -
                        calculateDistanceKmBetween(cityCenter, coordsB)
                    );
                })
                .slice(0, 2);

    const sortedRivers = [...targetRivers].sort((a, b) => {
        const aHasCityName = normalizeTextSimple(a.location).includes(normCity);
        const bHasCityName = normalizeTextSimple(b.location).includes(normCity);
        if (aHasCityName !== bHasCityName) return aHasCityName ? -1 : 1;
        const aIsBarramento =
            a.location.toUpperCase().includes('BARRAMENTO') || a.currentLevel > 15;
        const bIsBarramento =
            b.location.toUpperCase().includes('BARRAMENTO') || b.currentLevel > 15;
        if (aIsBarramento !== bIsBarramento) return aIsBarramento ? 1 : -1;
        return 0;
    });

    return sortedRivers.map((river) => {
        const matchedHistory = historyData.find((h) => h.riverId === river.id);
        const marker = markerMap.get(river.id);
        const currentLevel = Number(river.currentLevel.toFixed(2));

        let thresholds: RiverThresholds = matchedHistory?.thresholds ?? {
            attention: Number((currentLevel + 1.5).toFixed(2)),
            warning: Number((currentLevel + 2.5).toFixed(2)),
            emergency: Number((currentLevel + 3.5).toFixed(2)),
        };

        if (river.status === 'NORMAL' && currentLevel >= thresholds.attention) {
            thresholds = {
                attention: Number((currentLevel + 1.5).toFixed(2)),
                warning: Number((currentLevel + 2.5).toFixed(2)),
                emergency: Number((currentLevel + 3.5).toFixed(2)),
            };
        }

        const isHighElevationStation =
            currentLevel > 14 || thresholds.attention > 14;
        const minScaleMeters = isHighElevationStation
            ? Math.max(
                0,
                Math.floor(Math.min(currentLevel, thresholds.attention) - 4)
            )
            : 0;
        const highestReference = Math.max(thresholds.emergency, currentLevel);
        const maxScaleMeters = isHighElevationStation
            ? Math.ceil(highestReference + 4)
            : Math.max(8, Math.ceil(highestReference * 1.3));

        const brackets = buildSimulationQuotaBrackets(
            thresholds,
            currentLevel,
            minScaleMeters
        );

        const stationCoords = marker?.coordinates ?? cityCenter;
        const distFromCenter = calculateDistanceKmBetween(
            cityCenter,
            stationCoords
        );

        return {
            stationId: river.id,
            riverName: river.name,
            stationName: river.location,
            displayLabel: `${river.name} (${river.location})`,
            coordinates:
                distFromCenter <= MAX_LOCAL_CITY_RADIUS_KM ? stationCoords : cityCenter,
            currentLevel,
            minScaleMeters,
            maxScaleMeters,
            thresholds,
            brackets,
        };
    });
}

export function evaluateSimulationQuota(
    levelMeters: number,
    brackets: SimulationQuotaBracket[]
): SimulationQuotaBracket {
    for (let i = brackets.length - 1; i >= 0; i--) {
        if (levelMeters >= brackets[i].minMeters) {
            return brackets[i];
        }
    }
    return brackets[0];
}