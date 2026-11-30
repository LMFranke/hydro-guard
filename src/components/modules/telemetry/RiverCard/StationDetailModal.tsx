import { useTranslation } from 'react-i18next';
import {
    AlertCircle,
    BarChart3,
    Clock,
    Database,
    MapPin,
    Minus,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { formatNumber } from '../../../../i18n';
import type { RiverData, RiverHistoryData } from '../../../../types';
import {
    formatShortDateTimeOrFallback,
    getRiverStatusLabel,
    RIVER_STATUS_BADGE_VARIANT,
} from '../../../../utils';
import { Badge, Button, Modal } from '../../../ui';

interface StationDetailModalProps {
    station: RiverData | null;
    history?: RiverHistoryData;
    onClose: () => void;
    onViewChart?: (riverId: string) => void;
}

export function StationDetailModal({
                                       station,
                                       history,
                                       onClose,
                                       onViewChart,
                                   }: StationDetailModalProps) {
    const { t } = useTranslation(['dashboard', 'common']);

    if (!station) {
        return <Modal isOpen={false} onClose={onClose} title="" children={null} />;
    }

    const badgeVariant = RIVER_STATUS_BADGE_VARIANT[station.status];
    const statusLabel = getRiverStatusLabel(station.status);
    const statusCssKey = station.status.toLowerCase();
    const formattedLastUpdate = station.lastMeasuredAtIso
        ? formatShortDateTimeOrFallback(station.lastMeasuredAtIso)
        : station.lastUpdate;

    const thresholds = history?.thresholds;
    const progressMax = thresholds ? Math.max(thresholds.emergency * 1.1, station.currentLevel) : 0;
    const levelPercent =
        progressMax > 0 ? Math.min(100, Math.max(4, (station.currentLevel / progressMax) * 100)) : 0;

    return (
        <Modal isOpen={true} onClose={onClose} title={station.name}>
            <div className="hg-station-modal">
                <div className="hg-station-modal-top">
                    <div className="hg-station-modal-location">
                        <MapPin size={15} />
                        <span>{station.location}</span>
                    </div>
                    <Badge variant={badgeVariant}>{statusLabel}</Badge>
                </div>

                {station.isStale && (
                    <div className="hg-station-modal-stale" role="status">
                        <AlertCircle size={16} />
                        <span>{t('dashboard:stationModal.staleWarning')}</span>
                    </div>
                )}

                <div className="hg-station-modal-metrics">
                    <div className="hg-station-modal-metric-card">
                        <span className="label">{t('dashboard:riverCard.currentLevel')}</span>
                        <strong className={`value text-${statusCssKey}`}>
                            {formatNumber(station.currentLevel, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                            <span className="unit-inline">m</span>
                        </strong>
                    </div>

                    <div className="hg-station-modal-metric-card">
                        <span className="label">{t('dashboard:riverCard.flowRate')}</span>
                        {station.flowRate !== null ? (
                            <strong className="value">
                                {formatNumber(station.flowRate, { maximumFractionDigits: 1 })}
                                <span className="unit-inline">m³/s</span>
                            </strong>
                        ) : (
                            <span className="hg-metric-unavailable">
                                {t('dashboard:riverCard.notMeasured')}
                            </span>
                        )}
                    </div>

                    <div className="hg-station-modal-metric-card">
                        <span className="label">{t('dashboard:riverCard.capacity')}</span>
                        <strong className="value">
                            {formatNumber(station.capacityPercent, { maximumFractionDigits: 1 })}
                            <span className="unit-inline">%</span>
                        </strong>
                    </div>
                </div>

                <div className={`hg-river-trend-row trend-${station.trend.toLowerCase()}`}>
                    <span className="hg-river-trend-label">
                        {station.trend === 'RISING' && <TrendingUp size={15} />}
                        {station.trend === 'FALLING' && <TrendingDown size={15} />}
                        {station.trend === 'STABLE' && <Minus size={15} />}
                        {station.trend === 'RISING'
                            ? t('dashboard:riverCard.trendRising')
                            : station.trend === 'FALLING'
                                ? t('dashboard:riverCard.trendFalling')
                                : t('dashboard:riverCard.trendStable')}
                    </span>
                    <strong>
                        {station.trend === 'STABLE'
                            ? t('dashboard:riverCard.trendNoSuddenChange')
                            : t('dashboard:riverCard.trendDelta', {
                                sign: station.trend === 'RISING' ? '+' : '-',
                                cm: Math.abs(station.trendDeltaCm),
                            })}
                    </strong>
                </div>

                {thresholds && (
                    <div className="hg-station-modal-quotas">
                        <span className="hg-station-modal-section-label">
                            {t('dashboard:stationModal.referenceQuotasTitle')}
                        </span>

                        <div className="hg-station-quota-track" aria-hidden="true">
                            <div
                                className={`hg-station-quota-fill fill-${statusCssKey}`}
                                style={{ width: `${levelPercent}%` }}
                            />
                        </div>

                        <div className="hg-station-quotas-grid">
                            <div className="hg-quota-chip is-attention">
                                <span>{t('dashboard:stationModal.quotaAttention')}</span>
                                <strong>{formatNumber(thresholds.attention)} m</strong>
                            </div>
                            <div className="hg-quota-chip is-warning">
                                <span>{t('dashboard:stationModal.quotaWarning')}</span>
                                <strong>{formatNumber(thresholds.warning)} m</strong>
                            </div>
                            <div className="hg-quota-chip is-emergency">
                                <span>{t('dashboard:stationModal.quotaEmergency')}</span>
                                <strong>{formatNumber(thresholds.emergency)} m</strong>
                            </div>
                        </div>
                    </div>
                )}

                <dl className="hg-station-modal-meta-list">
                    <div className="hg-station-modal-meta-row">
                        <dt>
                            <Clock size={13} /> {t('dashboard:stationModal.lastReadingLabel')}
                        </dt>
                        <dd>{formattedLastUpdate}</dd>
                    </div>
                    <div className="hg-station-modal-meta-row">
                        <dt>
                            <Database size={13} /> {t('dashboard:stationModal.stationCodeLabel')}
                        </dt>
                        <dd>ANA #{station.id}</dd>
                    </div>
                    <div className="hg-station-modal-meta-row">
                        <dt>{t('dashboard:stationModal.sourceLabel')}</dt>
                        <dd>{station.source}</dd>
                    </div>
                </dl>

                <div className="hg-station-modal-actions">
                    {history && onViewChart && (
                        <Button
                            variant="primary"
                            fullWidth
                            leftIcon={<BarChart3 size={16} />}
                            onClick={() => onViewChart(station.id)}
                        >
                            {t('dashboard:stationModal.viewChartButton')}
                        </Button>
                    )}
                    <Button variant="outline" fullWidth onClick={onClose}>
                        {t('dashboard:stationModal.closeButton')}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}