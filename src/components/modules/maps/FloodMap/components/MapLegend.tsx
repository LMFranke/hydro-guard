import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ChevronDown, ChevronUp, Waves } from 'lucide-react';
import type {
    MapViewMode,
    SimulationQuotaBracket,
    SimulationQuotaStatus,
} from '../../../../../types';
import { getRiskLevelLabel, getRiskZoneColor } from '../../../../../utils';

interface MapLegendProps {
    activeMode: MapViewMode;
    showStations: boolean;
    quotaBrackets?: SimulationQuotaBracket[];
    activeQuotaStatus?: SimulationQuotaStatus;
}

export function MapLegend({
                              activeMode,
                              showStations,
                              quotaBrackets = [],
                              activeQuotaStatus,
                          }: MapLegendProps) {
    const { t } = useTranslation('maps');
    const isSimulation = activeMode === 'SIMULATION';

    const [isExpanded, setIsExpanded] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
    );

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const mql = window.matchMedia('(min-width: 1024px)');
        const handleChange = (event: MediaQueryListEvent) => {
            setIsExpanded(event.matches);
        };
        mql.addEventListener('change', handleChange);
        return () => mql.removeEventListener('change', handleChange);
    }, []);

    return (
        <div
            className={`hg-map-overlay-legend ${
                isSimulation ? 'is-simulation-legend' : ''
            } ${isExpanded ? 'is-expanded' : 'is-collapsed'}`}
        >
            <button
                type="button"
                className="hg-legend-header hg-legend-toggle"
                onClick={() => setIsExpanded((prev) => !prev)}
                aria-expanded={isExpanded}
            >
                <span className="hg-legend-title">
                    {isSimulation ? <Waves size={15} /> : <AlertTriangle size={15} />}
                    <span>
                        {isSimulation
                            ? t('legend.simulationTitle')
                            : t('legend.defaultTitle')}
                    </span>
                </span>
                <span className="hg-legend-chevron" aria-hidden="true">
                    {isExpanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
                </span>
            </button>

            {isExpanded && (
                <div className="hg-legend-body">
                    {isSimulation
                        ? quotaBrackets.map((bracket) => {
                            const isCurrent = bracket.status === activeQuotaStatus;
                            return (
                                <div
                                    key={bracket.status}
                                    className={`hg-legend-item ${
                                        isCurrent ? 'is-active-bracket' : ''
                                    }`}
                                >
                                    <span
                                        className="hg-legend-color hg-legend-dot-round"
                                        style={{ backgroundColor: bracket.color }}
                                    />
                                    <div className="hg-legend-quota-text">
                                        <strong>{bracket.label}</strong>
                                        <span>({bracket.rangeText})</span>
                                    </div>
                                </div>
                            );
                        })
                        : (['HIGH', 'MEDIUM', 'LOW'] as const).map((lvl) => (
                            <div key={lvl} className="hg-legend-item">
                                <span
                                    className="hg-legend-color"
                                    style={{
                                        backgroundColor: getRiskZoneColor(lvl, activeMode),
                                    }}
                                />
                                <span>
                                    {t('legend.riskLevel', { level: getRiskLevelLabel(lvl) })}
                                </span>
                            </div>
                        ))}

                    {showStations && (
                        <div className="hg-legend-item">
                            <span className="hg-legend-station-dot" />
                            <span>{t('legend.anaStation')}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}