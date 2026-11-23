import { useState, useMemo, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    AlertTriangle,
    CheckCircle2,
    Gauge,
    MapPin,
    Search,
    X,
} from 'lucide-react';
import { formatNumber } from '../../../../../i18n';
import { searchCityStreetsCatalog } from '../../../../../services';
import type {
    SimulatedStreetSegment,
    SimulationStationProfile,
    StreetQuotaDiagnostic,
} from '../../../../../types';

interface StreetQuotaSearchProps {
    cityName: string;
    streets: SimulatedStreetSegment[];
    selectedStation: SimulationStationProfile;
    simulatedLevel: number;
    inspectedDiagnostic: StreetQuotaDiagnostic | null;
    onSelectStreet: (streetId: string, coords: [number, number]) => void;
    onClearSelection: () => void;
    onJumpToQuota: (quotaMeters: number) => void;
}

export function StreetQuotaSearch({
                                      cityName,
                                      streets,
                                      selectedStation,
                                      simulatedLevel,
                                      inspectedDiagnostic,
                                      onSelectStreet,
                                      onClearSelection,
                                      onJumpToQuota,
                                  }: StreetQuotaSearchProps) {
    const { t } = useTranslation('maps');
    const [query, setQuery] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement | null>(null);

    const searchResults = useMemo(
        () =>
            searchCityStreetsCatalog(
                streets,
                query,
                selectedStation,
                simulatedLevel,
                8
            ),
        [streets, query, selectedStation, simulatedLevel]
    );

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handlePickResult = (diag: StreetQuotaDiagnostic) => {
        setQuery(diag.street.name);
        setIsDropdownOpen(false);
        onSelectStreet(diag.street.id, diag.street.focusPoint);
    };

    const handleClearInput = () => {
        setQuery('');
        setIsDropdownOpen(false);
        onClearSelection();
    };

    return (
        <div ref={containerRef} className="hg-sim-search-container">
            <div className="hg-sim-search-input-box">
                <Search size={15} className="hg-sim-search-icon" />
                <input
                    type="text"
                    className="hg-sim-search-input"
                    placeholder={t('streetSearch.placeholder', { city: cityName })}
                    value={query}
                    onFocus={() => setIsDropdownOpen(true)}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setIsDropdownOpen(true);
                    }}
                    aria-label={t('streetSearch.inputAria', { city: cityName })}
                />
                {(query || inspectedDiagnostic) && (
                    <button
                        type="button"
                        className="hg-sim-search-clear-btn"
                        onClick={handleClearInput}
                        title={t('streetSearch.clearTitle')}
                        aria-label={t('streetSearch.clearAria')}
                    >
                        <X size={14} />
                    </button>
                )}
            </div>

            {isDropdownOpen && query.trim().length > 0 && (
                <div className="hg-sim-search-dropdown" role="listbox">
                    {searchResults.length === 0 ? (
                        <div className="hg-sim-search-no-results">
                            {t('streetSearch.noResults', { query })}
                        </div>
                    ) : (
                        searchResults.map((diag) => (
                            <button
                                key={diag.street.id}
                                type="button"
                                className="hg-sim-search-option"
                                onClick={() => handlePickResult(diag)}
                            >
                                <div className="hg-sim-search-option-main">
                                    <strong>{diag.street.name}</strong>
                                    <span>
                    {diag.street.neighborhood
                        ? `${diag.street.neighborhood} • `
                        : ''}
                                        {t('streetSearch.criticalQuota', {
                                            value: formatNumber(diag.triggerQuotaMeters, {
                                                minimumFractionDigits: 1,
                                                maximumFractionDigits: 1,
                                            }),
                                        })}
                  </span>
                                </div>

                                <span
                                    className={`hg-sim-search-status-tag ${diag.severity.toLowerCase()}`}
                                >
                  {diag.isFlooded
                      ? `+${formatNumber(diag.waterDepthMeters, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                      })}m`
                      : t('streetSearch.safeTag')}
                </span>
                            </button>
                        ))
                    )}
                </div>
            )}

            {inspectedDiagnostic && (
                <div
                    className={`hg-sim-street-diagnostic-card is-${inspectedDiagnostic.severity.toLowerCase()}`}
                >
                    <div className="hg-sim-diag-header">
                        <div className="hg-sim-diag-title-wrap">
                            {inspectedDiagnostic.isFlooded ? (
                                <AlertTriangle size={16} className="diag-icon-flooded" />
                            ) : (
                                <CheckCircle2 size={16} className="diag-icon-safe" />
                            )}
                            <div>
                                <h4>{inspectedDiagnostic.street.name}</h4>
                                <span>
                  <MapPin size={11} />
                                    {inspectedDiagnostic.street.neighborhood ??
                                        t('streetSearch.urbanZone')}{' '}
                                    •{' '}
                                    {t('streetSearch.distanceToRiver', {
                                        meters: inspectedDiagnostic.street.distanceToRiverMeters,
                                    })}
                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            className="hg-sim-diag-close"
                            onClick={onClearSelection}
                            title={t('streetSearch.closeDiagTitle')}
                            aria-label={t('streetSearch.closeDiagTitle')}
                        >
                            <X size={14} />
                        </button>
                    </div>

                    <div className="hg-sim-diag-metrics">
                        <div className="hg-sim-diag-metric-box">
                            <span>{t('streetSearch.floodQuotaLabel')}</span>
                            <strong>
                                {formatNumber(inspectedDiagnostic.triggerQuotaMeters, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
                                m
                            </strong>
                        </div>

                        <div className="hg-sim-diag-metric-box">
              <span>
                {inspectedDiagnostic.isFlooded
                    ? t('streetSearch.waterDepthLabel')
                    : t('streetSearch.safetyMarginLabel')}
              </span>
                            <strong
                                className={
                                    inspectedDiagnostic.isFlooded ? 'text-danger' : 'text-safe'
                                }
                            >
                                {inspectedDiagnostic.isFlooded
                                    ? t('streetSearch.floodedValue', {
                                        depth: formatNumber(inspectedDiagnostic.waterDepthMeters, {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                        }),
                                    })
                                    : t('streetSearch.safeMarginValue', {
                                        margin: formatNumber(
                                            inspectedDiagnostic.safetyMarginMeters,
                                            {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            }
                                        ),
                                    })}
                            </strong>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="hg-sim-diag-jump-btn"
                        onClick={() =>
                            onJumpToQuota(inspectedDiagnostic.triggerQuotaMeters)
                        }
                    >
                        <Gauge size={13} />
                        <span>
              {t('streetSearch.jumpToQuota', {
                  value: formatNumber(inspectedDiagnostic.triggerQuotaMeters, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                  }),
              })}
            </span>
                    </button>
                </div>
            )}
        </div>
    );
}