import { useTranslation } from 'react-i18next';
import {
    AlertCircle,
    ChevronRight,
    Clock,
    Database,
    Minus,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { formatNumber } from '../../../../i18n';
import type { RiverData } from '../../../../types';
import {
    formatShortDateTimeOrFallback,
    getRiverStatusLabel,
    RIVER_STATUS_BADGE_VARIANT,
} from '../../../../utils';
import { Badge } from '../../../ui';
import './RiverCard.css';

interface RiverCardProps {
    data: RiverData;
    isSelected?: boolean;
    onSelect?: (river: RiverData) => void;
}

export function RiverCard({ data, isSelected = false, onSelect }: RiverCardProps) {
    const { t } = useTranslation(['dashboard', 'common']);
    const badgeVariant = RIVER_STATUS_BADGE_VARIANT[data.status];
    const statusLabel = getRiverStatusLabel(data.status);
    const statusCssKey = data.status.toLowerCase();
    const trendCssKey = data.trend.toLowerCase();
    const formattedLastUpdate = data.lastMeasuredAtIso
        ? formatShortDateTimeOrFallback(data.lastMeasuredAtIso)
        : data.lastUpdate;

    const compactTrendText =
        data.trend === 'RISING'
            ? t('dashboard:riverCard.compactTrendRising', {
                cm: Math.abs(data.trendDeltaCm),
            })
            : data.trend === 'FALLING'
                ? t('dashboard:riverCard.compactTrendFalling', {
                    cm: Math.abs(data.trendDeltaCm),
                })
                : t('dashboard:riverCard.compactTrendStable');

    const fullTrendLabel =
        data.trend === 'RISING'
            ? t('dashboard:riverCard.trendRising')
            : data.trend === 'FALLING'
                ? t('dashboard:riverCard.trendFalling')
                : t('dashboard:riverCard.trendStable');

    const fullTrendValue =
        data.trend === 'STABLE'
            ? t('dashboard:riverCard.trendNoSuddenChange')
            : t('dashboard:riverCard.trendDelta', {
                sign: data.trend === 'RISING' ? '+' : '-',
                cm: Math.abs(data.trendDeltaCm),
            });

    const TrendIcon =
        data.trend === 'RISING'
            ? TrendingUp
            : data.trend === 'FALLING'
                ? TrendingDown
                : Minus;

    return (
        <button
            type="button"
            className={`hg-river-card status-${statusCssKey} ${
                isSelected ? 'is-selected' : ''
            }`}
            onClick={() => onSelect?.(data)}
            aria-label={t('dashboard:riverCard.openDetailsAria', {
                station: `${data.name} - ${data.location}`,
            })}
        >
            <span className="hg-river-card-header">
                <span className="hg-river-title-block">
                    <span className="hg-river-name">{data.name}</span>
                    <span className="hg-river-location">{data.location}</span>
                </span>

                <span className="hg-river-badges-col">
                    <Badge variant={badgeVariant} className="hg-river-status-badge">
                        {statusLabel}
                    </Badge>
                    {data.isStale && (
                        <span
                            className="hg-stale-pill"
                            title={t('dashboard:riverCard.staleTitle')}
                        >
                            <AlertCircle size={11} />
                            <span className="hg-stale-pill-text">
                                {t('dashboard:riverCard.stalePill')}
                            </span>
                        </span>
                    )}
                </span>
            </span>

            <span className="hg-river-card-body">
                <span className="hg-river-measurement hg-river-measurement-primary">
                    <span className="label">{t('dashboard:riverCard.currentLevel')}</span>
                    <strong className={`value text-${statusCssKey}`}>
                        {formatNumber(data.currentLevel, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                        <span className="unit-inline">m</span>
                    </strong>
                </span>

                <span className="hg-river-measurement hg-river-measurement-secondary">
                    <span className="label">{t('dashboard:riverCard.flowRate')}</span>
                    {data.flowRate !== null ? (
                        <strong className="value">
                            {formatNumber(data.flowRate, { maximumFractionDigits: 1 })}
                            <span className="unit-inline">m³/s</span>
                        </strong>
                    ) : (
                        <span
                            className="hg-metric-unavailable"
                            title={t('dashboard:riverCard.notMeasuredTitle')}
                        >
                            {t('dashboard:riverCard.notMeasured')}
                        </span>
                    )}
                </span>

                <span className="hg-river-measurement hg-river-measurement-secondary">
                    <span className="label">{t('dashboard:riverCard.capacity')}</span>
                    <strong className="value">
                        {formatNumber(data.capacityPercent, { maximumFractionDigits: 1 })}
                        <span className="unit-inline">%</span>
                    </strong>
                </span>
            </span>

            <span className={`hg-river-trend-row trend-${trendCssKey}`}>
                <span className="hg-river-trend-label">
                    <TrendIcon size={14} />
                    <span className="hg-trend-text-full">{fullTrendLabel}</span>
                    <span className="hg-trend-text-compact">{compactTrendText}</span>
                </span>
                <strong className="hg-trend-value-full">{fullTrendValue}</strong>
                <span className="hg-river-mobile-chevron" aria-hidden="true">
                    <ChevronRight size={14} />
                </span>
            </span>

            <span className="hg-river-card-footer">
                <span className="hg-river-footer-row">
                    <span className="hg-footer-meta">
                        <Clock size={12} /> {t('dashboard:riverCard.reading')}{' '}
                        <strong>{formattedLastUpdate}</strong>
                    </span>
                    <span className="hg-footer-source" title={data.source}>
                        <Database size={11} /> ANA #{data.id}
                    </span>
                </span>
            </span>
        </button>
    );
}