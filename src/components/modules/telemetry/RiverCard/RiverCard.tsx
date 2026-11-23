import { useTranslation } from 'react-i18next';
import {
    AlertCircle,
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
}

export function RiverCard({ data }: RiverCardProps) {
    const { t } = useTranslation(['dashboard', 'common']);
    const badgeVariant = RIVER_STATUS_BADGE_VARIANT[data.status];
    const statusLabel = getRiverStatusLabel(data.status);
    const statusCssKey = data.status.toLowerCase();
    const formattedLastUpdate = data.lastMeasuredAtIso
        ? formatShortDateTimeOrFallback(data.lastMeasuredAtIso)
        : data.lastUpdate;

    const renderTrend = () => {
        if (data.trend === 'RISING') {
            return (
                <div className="hg-river-trend-row trend-rising">
          <span className="hg-river-trend-label">
            <TrendingUp size={15} /> {t('dashboard:riverCard.trendRising')}
          </span>
                    <strong>
                        {t('dashboard:riverCard.trendDelta', {
                            sign: '+',
                            cm: Math.abs(data.trendDeltaCm),
                        })}
                    </strong>
                </div>
            );
        }
        if (data.trend === 'FALLING') {
            return (
                <div className="hg-river-trend-row trend-falling">
          <span className="hg-river-trend-label">
            <TrendingDown size={15} /> {t('dashboard:riverCard.trendFalling')}
          </span>
                    <strong>
                        {t('dashboard:riverCard.trendDelta', {
                            sign: '-',
                            cm: Math.abs(data.trendDeltaCm),
                        })}
                    </strong>
                </div>
            );
        }
        return (
            <div className="hg-river-trend-row trend-stable">
        <span className="hg-river-trend-label">
          <Minus size={15} /> {t('dashboard:riverCard.trendStable')}
        </span>
                <strong>{t('dashboard:riverCard.trendNoSuddenChange')}</strong>
            </div>
        );
    };

    return (
        <article className={`hg-river-card status-${statusCssKey}`}>
            <header className="hg-river-card-header">
                <div>
                    <h3 className="hg-river-name">{data.name}</h3>
                    <p className="hg-river-location">{data.location}</p>
                </div>

                <div className="hg-river-badges-col">
                    <Badge variant={badgeVariant}>{statusLabel}</Badge>
                    {data.isStale && (
                        <span
                            className="hg-stale-pill"
                            title={t('dashboard:riverCard.staleTitle')}
                        >
              <AlertCircle size={11} /> {t('dashboard:riverCard.stalePill')}
            </span>
                    )}
                </div>
            </header>

            <div className="hg-river-card-body">
                <div className="hg-river-measurement">
                    <span className="label">{t('dashboard:riverCard.currentLevel')}</span>
                    <strong className={`value text-${statusCssKey}`}>
                        {formatNumber(data.currentLevel, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                        <span className="unit-inline">m</span>
                    </strong>
                </div>

                <div className="hg-river-measurement">
                    <span className="label">{t('dashboard:riverCard.flowRate')}</span>
                    {data.flowRate !== null ? (
                        <strong className="value">
                            {formatNumber(data.flowRate)}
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
                </div>

                <div className="hg-river-measurement">
                    <span className="label">{t('dashboard:riverCard.capacity')}</span>
                    <strong className="value">
                        {formatNumber(data.capacityPercent)}
                        <span className="unit-inline">%</span>
                    </strong>
                </div>
            </div>

            {renderTrend()}

            <footer className="hg-river-card-footer">
                <div className="hg-river-footer-row">
          <span className="hg-footer-meta">
            <Clock size={12} /> {t('dashboard:riverCard.reading')}{' '}
              <strong>{formattedLastUpdate}</strong>
          </span>
                    <span className="hg-footer-source" title={data.source}>
            <Database size={11} /> ANA #{data.id}
          </span>
                </div>
            </footer>
        </article>
    );
}