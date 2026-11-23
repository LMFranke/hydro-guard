import { useTranslation } from 'react-i18next';
import { Droplets, Info, RotateCcw } from 'lucide-react';
import { formatNumber } from '../../../../../i18n';
import type {
    SimulationQuotaBracket,
    SimulationStationProfile,
} from '../../../../../types';

interface SimulationControlBarProps {
    stations: SimulationStationProfile[];
    selectedStation: SimulationStationProfile;
    simulatedLevel: number;
    activeBracket: SimulationQuotaBracket;
    onSelectStation: (stationId: string) => void;
    onChangeLevel: (level: number) => void;
    onResetToRealLevel: () => void;
}

export function SimulationControlBar({
                                         stations,
                                         selectedStation,
                                         simulatedLevel,
                                         activeBracket,
                                         onSelectStation,
                                         onChangeLevel,
                                         onResetToRealLevel,
                                     }: SimulationControlBarProps) {
    const { t } = useTranslation('maps');
    const { minScaleMeters, maxScaleMeters, currentLevel } = selectedStation;
    const isAtRealLevel = Math.abs(simulatedLevel - currentLevel) < 0.05;
    const deltaMeters = simulatedLevel - currentLevel;

    const quarterMarks = [0, 0.25, 0.5, 0.75, 1].map((pct) =>
        Number((minScaleMeters + (maxScaleMeters - minScaleMeters) * pct).toFixed(1))
    );

    const sliderProgressPct = Math.min(
        100,
        Math.max(
            0,
            ((simulatedLevel - minScaleMeters) /
                Math.max(1, maxScaleMeters - minScaleMeters)) *
            100
        )
    );

    return (
        <div
            className="hg-sim-control-bar"
            role="region"
            aria-label={t('simulationBar.regionAria')}
        >
            <div className="hg-sim-disclaimer-banner">
                <Info size={14} />
                <span>
          <strong>{t('simulationBar.disclaimerPrefix')}</strong>{' '}
                    {t('simulationBar.disclaimerBody')}
        </span>
            </div>

            <div className="hg-sim-bar-top">
                <div className="hg-sim-station-selector-group">
                    <div className="hg-sim-station-icon">
                        <Droplets size={16} />
                    </div>

                    <div className="hg-sim-station-select-wrap">
                        <div className="hg-sim-station-tooltip">
                            {selectedStation.displayLabel}
                        </div>

                        <select
                            className="hg-sim-station-select"
                            value={selectedStation.stationId}
                            onChange={(e) => onSelectStation(e.target.value)}
                            aria-label={t('simulationBar.selectStationAria')}
                        >
                            {stations.map((st) => (
                                <option key={st.stationId} value={st.stationId}>
                                    {st.displayLabel.toUpperCase()}
                                </option>
                            ))}
                        </select>

                        <span className="hg-sim-station-sub">
              {t('simulationBar.realLevelNow')}{' '}
                            <strong>
                {formatNumber(currentLevel, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                })}
                                m
              </strong>{' '}
                            -{' '}
                            {t('simulationBar.maxAlert', {
                                value: formatNumber(selectedStation.thresholds.emergency),
                            })}
            </span>
                    </div>
                </div>

                <div className="hg-sim-status-group">
          <span className="hg-sim-delta-tag">
            {isAtRealLevel
                ? t('simulationBar.syncedWithCurrent')
                : t('simulationBar.deltaVsCurrent', {
                    sign: deltaMeters > 0 ? '+' : '',
                    delta: formatNumber(deltaMeters, {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 1,
                    }),
                })}
          </span>

                    <span
                        className="hg-sim-quota-badge"
                        style={{ backgroundColor: activeBracket.color }}
                    >
            {activeBracket.label}
          </span>
                </div>
            </div>

            <div className="hg-sim-controls-row">
                <label htmlFor="hg-quota-slider" className="hg-sim-level-label">
                    {t('simulationBar.levelLabel')}
                </label>

                <div className="hg-sim-slider-container">
                    <input
                        id="hg-quota-slider"
                        type="range"
                        min={minScaleMeters}
                        max={maxScaleMeters}
                        step={0.1}
                        value={simulatedLevel}
                        onChange={(e) => onChangeLevel(Number(e.target.value))}
                        className="hg-sim-range-slider"
                        style={{
                            background: `linear-gradient(to right, ${activeBracket.color} ${sliderProgressPct}%, #334155 ${sliderProgressPct}%)`,
                        }}
                    />

                    <div className="hg-sim-slider-ticks">
                        {quarterMarks.map((mark) => (
                            <span key={mark}>
                {formatNumber(mark, { maximumFractionDigits: 1 })}m
              </span>
                        ))}
                    </div>
                </div>

                <div className="hg-sim-number-field">
                    <input
                        type="number"
                        min={minScaleMeters}
                        max={maxScaleMeters}
                        step={0.1}
                        value={simulatedLevel}
                        onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!Number.isNaN(val)) {
                                onChangeLevel(
                                    Math.min(maxScaleMeters, Math.max(minScaleMeters, val))
                                );
                            }
                        }}
                        aria-label={t('simulationBar.simulatedLevelAria')}
                    />
                    <span className="hg-sim-unit">m</span>
                </div>

                <button
                    type="button"
                    className={`hg-sim-current-btn ${isAtRealLevel ? 'is-synced' : ''}`}
                    onClick={onResetToRealLevel}
                    disabled={isAtRealLevel}
                    title={t('simulationBar.resetTitle')}
                >
                    <RotateCcw size={13} />
                    <span>{t('simulationBar.currentLevelButton')}</span>
                </button>
            </div>
        </div>
    );
}