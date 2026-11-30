import { useState, useEffect, useId } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { useMonitoring } from '../../../../contexts';
import { formatNumber } from '../../../../i18n';
import type { RiverHistoryData } from '../../../../types';
import { formatShortDateTimeOrFallback } from '../../../../utils';
import './RiverChart.css';

interface RiverChartProps {
    data?: RiverHistoryData[];
    selectedRiverId?: string;
    onSelectRiver?: (riverId: string) => void;
}

export function RiverChart({
                               data,
                               selectedRiverId: controlledRiverId,
                               onSelectRiver,
                           }: RiverChartProps) {
    const { t } = useTranslation('dashboard');
    const { historyData } = useMonitoring();
    const riversList = data ?? historyData;

    const [internalRiverId, setInternalRiverId] = useState<string>('');
    const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth <= 640 : false
    );
    const gradientId = useId();

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const mql = window.matchMedia('(max-width: 640px)');
        const onChange = (event: MediaQueryListEvent) => {
            setIsCompactViewport(event.matches);
        };
        setIsCompactViewport(mql.matches);
        mql.addEventListener('change', onChange);
        return () => mql.removeEventListener('change', onChange);
    }, []);

    const activeRiverId = controlledRiverId ?? internalRiverId;
    const handleRiverChange = (nextId: string) => {
        if (onSelectRiver) {
            onSelectRiver(nextId);
        } else {
            setInternalRiverId(nextId);
        }
    };

    if (!riversList || riversList.length === 0) {
        return (
            <section className="hg-chart-card">
                <div className="hg-chart-empty">{t('riverChart.empty')}</div>
            </section>
        );
    }

    const currentRiver =
        riversList.find((r) => r.riverId === activeRiverId) ?? riversList[0];

    const maxThreshold = Math.max(
        currentRiver.thresholds.emergency,
        ...currentRiver.history.map((d) => d.level)
    );
    const yAxisMax = Math.ceil(maxThreshold * 1.15);
    const formattedLastUpdate = currentRiver.lastMeasuredAtIso
        ? formatShortDateTimeOrFallback(currentRiver.lastMeasuredAtIso)
        : currentRiver.lastUpdate;

    return (
        <section className="hg-chart-card" aria-label={t('riverChart.title')}>
            <header className="hg-chart-header">
                <div className="hg-chart-header-copy">
                    <div className="hg-chart-title-group">
                        <span className="hg-chart-indicator" />
                        <h2 className="hg-chart-title">{t('riverChart.title')}</h2>
                    </div>
                    <p className="hg-chart-provenance">
                        {t('riverChart.provenance', { source: currentRiver.source })}{' '}
                        <strong>{formattedLastUpdate}</strong>
                    </p>
                </div>

                <div className="hg-chart-select-wrapper">
                    <div className="hg-chart-select-tooltip" role="tooltip">
                        {currentRiver.riverName}
                    </div>

                    <select
                        className="hg-chart-select"
                        value={currentRiver.riverId}
                        onChange={(e) => handleRiverChange(e.target.value)}
                        title={currentRiver.riverName}
                        aria-label={t('riverChart.selectAria')}
                    >
                        {riversList.map((river) => (
                            <option
                                key={river.riverId}
                                value={river.riverId}
                                title={river.riverName}
                            >
                                {river.riverName}
                            </option>
                        ))}
                    </select>
                </div>
            </header>

            {isCompactViewport && (
                <div className="hg-chart-threshold-legend">
                    <span className="hg-chart-threshold-pill is-attention">
                        {t('riverChart.refAttention', {
                            value: formatNumber(currentRiver.thresholds.attention),
                        })}
                    </span>
                    <span className="hg-chart-threshold-pill is-warning">
                        {t('riverChart.refWarning', {
                            value: formatNumber(currentRiver.thresholds.warning),
                        })}
                    </span>
                    <span className="hg-chart-threshold-pill is-emergency">
                        {t('riverChart.refEmergency', {
                            value: formatNumber(currentRiver.thresholds.emergency),
                        })}
                    </span>
                </div>
            )}

            <div className="hg-chart-body">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                        data={currentRiver.history}
                        margin={
                            isCompactViewport
                                ? { top: 10, right: 8, left: -12, bottom: 0 }
                                : { top: 15, right: 20, left: 0, bottom: 5 }
                        }
                    >
                        <defs>
                            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.08} />
                            </linearGradient>
                        </defs>

                        <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#e2e8f0"
                        />
                        <XAxis
                            dataKey="time"
                            tick={{ fill: '#64748b', fontSize: isCompactViewport ? 11 : 12 }}
                            tickLine={false}
                            minTickGap={isCompactViewport ? 28 : 16}
                        />
                        <YAxis
                            domain={[0, yAxisMax]}
                            unit="m"
                            width={isCompactViewport ? 44 : 52}
                            tick={{ fill: '#64748b', fontSize: isCompactViewport ? 11 : 12 }}
                            tickLine={false}
                        />

                        <Tooltip
                            formatter={(value) => [
                                `${formatNumber(Number(value ?? 0), {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}m`,
                                t('riverChart.tooltipLevel'),
                            ]}
                            labelFormatter={(label) =>
                                t('riverChart.tooltipTime', { time: String(label ?? '') })
                            }
                            contentStyle={{
                                borderRadius: '8px',
                                border: '1px solid #cbd5e1',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                                fontSize: '0.85rem',
                            }}
                        />

                        <ReferenceLine
                            y={currentRiver.thresholds.attention}
                            stroke="#f59e0b"
                            strokeDasharray="3 3"
                            label={
                                isCompactViewport
                                    ? undefined
                                    : {
                                        position: 'insideBottomLeft',
                                        value: t('riverChart.refAttention', {
                                            value: formatNumber(currentRiver.thresholds.attention),
                                        }),
                                        fill: '#d97706',
                                        fontSize: 11,
                                    }
                            }
                        />
                        <ReferenceLine
                            y={currentRiver.thresholds.warning}
                            stroke="#f97316"
                            strokeDasharray="3 3"
                            label={
                                isCompactViewport
                                    ? undefined
                                    : {
                                        position: 'insideBottomLeft',
                                        value: t('riverChart.refWarning', {
                                            value: formatNumber(currentRiver.thresholds.warning),
                                        }),
                                        fill: '#ea580c',
                                        fontSize: 11,
                                    }
                            }
                        />
                        <ReferenceLine
                            y={currentRiver.thresholds.emergency}
                            stroke="#ef4444"
                            strokeDasharray="3 3"
                            label={
                                isCompactViewport
                                    ? undefined
                                    : {
                                        position: 'insideBottomLeft',
                                        value: t('riverChart.refEmergency', {
                                            value: formatNumber(currentRiver.thresholds.emergency),
                                        }),
                                        fill: '#dc2626',
                                        fontSize: 11,
                                    }
                            }
                        />

                        <Area
                            type="monotone"
                            dataKey="level"
                            stroke="#2563eb"
                            strokeWidth={2.5}
                            fillOpacity={1}
                            fill={`url(#${gradientId})`}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </section>
    );
}