import { useTranslation } from 'react-i18next';
import { CircleMarker, Popup } from 'react-leaflet';
import { formatNumber } from '../../../../../i18n';
import type {
    RiverStatus,
    TelemetryStationMarker,
} from '../../../../../types';
import {
    formatShortDateTimeOrFallback,
    getRiverStatusLabel,
} from '../../../../../utils';
import { Badge, type BadgeVariant } from '../../../../ui';

interface TelemetryStationsLayerProps {
    stations: TelemetryStationMarker[];
}

const STATION_MARKER_COLOR: Record<RiverStatus, string> = {
    CRITICAL: '#ef4444',
    WARNING: '#f59e0b',
    NORMAL: '#10b981',
    BELOW: '#3b82f6',
};

export function TelemetryStationsLayer({
                                           stations,
                                       }: TelemetryStationsLayerProps) {
    const { t } = useTranslation(['maps', 'common']);

    return (
        <>
            {stations.map((station) => {
                const statusVariant = station.status.toLowerCase() as BadgeVariant;
                const isPluviometric =
                    station.stationType.toLowerCase() === 'pluviometrica';

                return (
                    <CircleMarker
                        key={station.stationCode}
                        center={station.coordinates}
                        radius={isPluviometric ? 7 : 9}
                        pathOptions={{
                            color: '#ffffff',
                            weight: 3,
                            fillColor: isPluviometric
                                ? '#0ea5e9'
                                : STATION_MARKER_COLOR[station.status],
                            fillOpacity: 1,
                        }}
                    >
                        <Popup>
                            <div className="hg-map-popup">
                                <strong>{station.stationName}</strong>
                                <span className="hg-station-popup-meta">
                  {isPluviometric
                      ? t('maps:stationsLayer.rainGauge')
                      : t('maps:stationsLayer.fluviometricStation')}{' '}
                                    #{station.stationCode} • {station.riverName}
                </span>
                                <div>
                                    <Badge variant={statusVariant}>
                                        {getRiverStatusLabel(station.status)}
                                    </Badge>
                                </div>

                                <div className="hg-station-metrics-grid">
                                    {station.currentLevelMeters !== null && (
                                        <div className="hg-station-metric-item">
                                            <span>{t('maps:stationsLayer.level')}</span>
                                            <strong>
                                                {formatNumber(station.currentLevelMeters, {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2,
                                                })}{' '}
                                                m
                                            </strong>
                                        </div>
                                    )}

                                    {station.currentFlowM3s !== null && (
                                        <div className="hg-station-metric-item">
                                            <span>{t('maps:stationsLayer.flowRate')}</span>
                                            <strong>
                                                {formatNumber(station.currentFlowM3s, {
                                                    maximumFractionDigits: 1,
                                                })}{' '}
                                                m³/s
                                            </strong>
                                        </div>
                                    )}

                                    <div className="hg-station-metric-item">
                                        <span>{t('maps:stationsLayer.rain24h')}</span>
                                        <strong>
                                            {formatNumber(station.accumulatedRain24hMm, {
                                                maximumFractionDigits: 1,
                                            })}{' '}
                                            mm
                                        </strong>
                                    </div>
                                </div>

                                <span className="hg-station-popup-meta">
                  {t('maps:stationsLayer.reading', {
                      date: formatShortDateTimeOrFallback(station.lastRead),
                  })}
                </span>
                            </div>
                        </Popup>
                    </CircleMarker>
                );
            })}
        </>
    );
}