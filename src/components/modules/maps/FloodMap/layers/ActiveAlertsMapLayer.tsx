import { useTranslation } from 'react-i18next';
import { Circle, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import type { AlertData, OfficialAlertSeverity } from '../../../../../types';
import {
    formatAlertIssuedAt,
    getOfficialAlertSeverityLabel,
} from '../../../../../utils';
import { Badge, type BadgeVariant } from '../../../../ui';

interface ActiveAlertsMapLayerProps {
    alerts: AlertData[];
    cityCenter: [number, number];
}

const ALERT_MARKER_COLOR: Record<OfficialAlertSeverity, string> = {
    CRITICAL: '#dc2626',
    WARNING: '#ea580c',
    WATCH: '#ca8a04',
};

export function ActiveAlertsMapLayer({
                                         alerts,
                                         cityCenter,
                                     }: ActiveAlertsMapLayerProps) {
    const { t } = useTranslation(['maps', 'common']);

    if (alerts.length === 0) return null;

    return (
        <>
            {alerts.map((alertItem, idx) => {
                const baseCoords = alertItem.coordinates ?? [
                    cityCenter[0] + idx * 0.0025,
                    cityCenter[1] - idx * 0.0025,
                ];
                const color = ALERT_MARKER_COLOR[alertItem.severity];
                const badgeVariant =
                    alertItem.severity.toLowerCase() as BadgeVariant;
                const expiresAtLabel = alertItem.expiresAtIso
                    ? formatAlertIssuedAt(alertItem.expiresAtIso)
                    : alertItem.expiresAt;

                return (
                    <div key={alertItem.id}>
                        <Circle
                            center={baseCoords}
                            radius={320}
                            pathOptions={{
                                color,
                                fillColor: color,
                                fillOpacity: 0.22,
                                weight: 2,
                                dashArray: '6 4',
                            }}
                        />

                        <CircleMarker
                            center={baseCoords}
                            radius={10}
                            pathOptions={{
                                color: '#ffffff',
                                weight: 3,
                                fillColor: color,
                                fillOpacity: 1,
                            }}
                        >
                            <Tooltip direction="top" offset={[0, -8]}>
                                <strong>
                                    {t('maps:alertsLayer.tooltipPrefix', {
                                        title: alertItem.title,
                                    })}
                                </strong>{' '}
                                ({alertItem.region})
                            </Tooltip>

                            <Popup>
                                <div className="hg-map-popup">
                                    <strong>{alertItem.title}</strong>
                                    <div>
                                        <Badge variant={badgeVariant}>
                                            {t('maps:alertsLayer.badgePrefix', {
                                                severity: getOfficialAlertSeverityLabel(
                                                    alertItem.severity
                                                ),
                                            })}
                                        </Badge>
                                    </div>
                                    <p>
                                        <strong>{t('maps:alertsLayer.affectedArea')}</strong>{' '}
                                        {alertItem.region}
                                    </p>
                                    <p>{alertItem.description}</p>
                                    <span className="hg-station-popup-meta">
                    {t('maps:alertsLayer.source', {
                        source: alertItem.source,
                    })}
                  </span>
                                    {expiresAtLabel && (
                                        <span className="hg-station-popup-meta">
                      {t('maps:alertsLayer.validUntil', {
                          date: expiresAtLabel,
                      })}
                    </span>
                                    )}
                                </div>
                            </Popup>
                        </CircleMarker>
                    </div>
                );
            })}
        </>
    );
}