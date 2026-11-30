import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    MapPin,
    Navigation,
} from 'lucide-react';
import { formatNumber } from '../../../../../i18n';
import type {
    ImpactedStreetEvaluation,
    StreetFloodSeverity,
} from '../../../../../types';

interface ImpactedStreetsPanelProps {
    impactedStreets: ImpactedStreetEvaluation[];
    totalCatalogCount: number;
    simulatedLevel: number;
    selectedStreetId: string | null;
    isLoading: boolean;
    onSelectStreet: (streetId: string, coords: [number, number]) => void;
}

const SEVERITY_CSS: Record<StreetFloodSeverity, string> = {
    CRITICAL: 'critical',
    WARNING: 'warning',
    WATCH: 'watch',
};

export const ImpactedStreetsPanel = memo(function ImpactedStreetsPanel({
                                                                           impactedStreets,
                                                                           totalCatalogCount,
                                                                           simulatedLevel,
                                                                           selectedStreetId,
                                                                           isLoading,
                                                                           onSelectStreet,
                                                                       }: ImpactedStreetsPanelProps) {
    const { t } = useTranslation('maps');
    const [isCollapsed, setIsCollapsed] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth < 1024 : false
    );

    const criticalCount = impactedStreets.filter(
        (s) => s.severity === 'CRITICAL'
    ).length;
    const warningCount = impactedStreets.filter(
        (s) => s.severity === 'WARNING'
    ).length;

    return (
        <aside
            className={`hg-sim-streets-panel ${isCollapsed ? 'is-collapsed' : ''}`}
            aria-label={t('impactedStreets.panelAria')}
        >
            <header className="hg-sim-streets-header">
                <div className="hg-sim-streets-title-group">
                    <AlertTriangle
                        size={16}
                        className={
                            impactedStreets.length > 0 ? 'icon-alert' : 'icon-safe'
                        }
                    />
                    <div>
                        <h3>{t('impactedStreets.title')}</h3>
                        <span>
              {t('impactedStreets.simulatedQuota')}{' '}
                            <strong>
                {formatNumber(simulatedLevel, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                })}
                                m
              </strong>
            </span>
                    </div>
                </div>

                <div className="hg-sim-streets-header-right">
          <span
              className={`hg-sim-streets-count-pill ${
                  impactedStreets.length > 0 ? 'has-impact' : ''
              }`}
          >
            {impactedStreets.length} / {totalCatalogCount || '...'}
          </span>
                    <button
                        type="button"
                        className="hg-sim-collapse-btn"
                        onClick={() => setIsCollapsed((prev) => !prev)}
                        title={
                            isCollapsed
                                ? t('impactedStreets.expandTitle')
                                : t('impactedStreets.collapseTitle')
                        }
                        aria-label={
                            isCollapsed
                                ? t('impactedStreets.expandTitle')
                                : t('impactedStreets.collapseTitle')
                        }
                    >
                        {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                    </button>
                </div>
            </header>

            {!isCollapsed && (
                <div className="hg-sim-streets-body">
                    {impactedStreets.length > 0 && (
                        <div className="hg-sim-streets-summary">
              <span className="hg-sim-summary-chip critical">
                {t('impactedStreets.criticalCount', { count: criticalCount })}
              </span>
                            <span className="hg-sim-summary-chip warning">
                {t('impactedStreets.warningCount', { count: warningCount })}
              </span>
                        </div>
                    )}

                    {isLoading ? (
                        <div className="hg-sim-streets-empty">
                            <p>{t('impactedStreets.loading')}</p>
                        </div>
                    ) : impactedStreets.length === 0 ? (
                        <div className="hg-sim-streets-empty">
                            <CheckCircle2 size={28} className="hg-sim-safe-icon" />
                            <strong>{t('impactedStreets.emptyTitle')}</strong>
                            <p>{t('impactedStreets.emptyBody')}</p>
                        </div>
                    ) : (
                        <ul className="hg-sim-streets-list">
                            {impactedStreets.map((item) => {
                                const { street, triggerQuotaMeters, waterDepthMeters, severity } =
                                    item;
                                const cssClass = SEVERITY_CSS[severity];
                                const isSelected = street.id === selectedStreetId;

                                return (
                                    <li key={street.id}>
                                        <button
                                            type="button"
                                            className={`hg-sim-street-item ${
                                                isSelected ? 'is-selected' : ''
                                            } border-${cssClass}`}
                                            onClick={() =>
                                                onSelectStreet(street.id, street.focusPoint)
                                            }
                                        >
                                            <div className="hg-sim-street-main">
                                                <strong className="hg-sim-street-name">
                                                    {street.name}
                                                </strong>
                                                <span className="hg-sim-street-meta">
                          <MapPin size={11} />
                                                    {street.neighborhood
                                                        ? `${street.neighborhood} • `
                                                        : ''}
                                                    {t('impactedStreets.floodsAt', {
                                                        value: formatNumber(triggerQuotaMeters, {
                                                            minimumFractionDigits: 1,
                                                            maximumFractionDigits: 1,
                                                        }),
                                                    })}
                        </span>
                                            </div>

                                            <div className="hg-sim-street-metrics">
                        <span
                            className={`hg-sim-depth-badge ${cssClass}`}
                        >
                          +
                            {formatNumber(waterDepthMeters, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                            m
                        </span>
                                                <span className="hg-sim-focus-hint">
                          <Navigation size={10} /> {t('impactedStreets.focus')}
                        </span>
                                            </div>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            )}
        </aside>
    );
});