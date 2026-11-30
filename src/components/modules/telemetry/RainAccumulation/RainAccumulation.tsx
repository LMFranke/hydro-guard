import { useTranslation } from 'react-i18next';
import { CloudRain } from 'lucide-react';
import { formatNumber } from '../../../../i18n';
import type { RainGaugeData } from '../../../../types';
import { Badge } from '../../../ui';
import './RainAccumulation.css';

interface RainAccumulationProps {
    data: RainGaugeData;
}

export function RainAccumulation({ data }: RainAccumulationProps) {
    const { t } = useTranslation('dashboard');

    const stationCodeMatch = data.stationName.match(/#(\d+)/);
    const cleanSource =
        stationCodeMatch && data.source.includes(`#${stationCodeMatch[1]}`)
            ? data.source.replace(/\s*[•·-]\s*[^•·-]*#\d+\s*$/, '').trim()
            : data.source;

    return (
        <section className="hg-rain-section" aria-labelledby="rain-title">
            <header className="hg-rain-header">
                <div className="hg-rain-title-group">
                    <CloudRain size={22} className="hg-rain-icon" strokeWidth={2.5} />
                    <h2 id="rain-title" className="hg-section-title">
                        {t('rain.title')}
                    </h2>
                </div>

                <Badge variant={data.isRainingNow ? 'below' : 'neutral'}>
                    {data.isRainingNow ? t('rain.rainingNow') : t('rain.noRainNow')}
                </Badge>
            </header>

            <p className="hg-rain-station">
                {t('rain.stationMeta', {
                    station: data.stationName,
                    source: cleanSource,
                })}
            </p>

            <div className="hg-tubes-container">
                {data.measurements.map((measurement) => {
                    const fillPercentage = Math.min(
                        (measurement.value / data.maxScale) * 100,
                        100
                    );

                    return (
                        <div key={measurement.periodLabel} className="hg-tube-wrapper">
                            <div className="hg-tube">
                                <div className="hg-tick-mark" style={{ bottom: '25%' }} />
                                <div className="hg-tick-mark" style={{ bottom: '50%' }} />
                                <div className="hg-tick-mark" style={{ bottom: '75%' }} />

                                <div
                                    className="hg-tube-fill"
                                    style={{
                                        height: `${fillPercentage}%`,
                                        borderRadius:
                                            fillPercentage >= 98 ? '999px' : '0 0 999px 999px',
                                    }}
                                />
                            </div>

                            <div className="hg-tube-labels">
                                <span className="hg-tube-value">
                                    <span>
                                        {formatNumber(measurement.value, {
                                            minimumFractionDigits: 1,
                                            maximumFractionDigits: 1,
                                        })}
                                    </span>
                                    <span className="unit">mm</span>
                                </span>
                                <span className="hg-tube-period">
                                    {measurement.periodLabel}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>

            <footer className="hg-rain-footer">
                <p>
                    {t('rain.footer', {
                        maxScale: data.maxScale,
                        time: data.lastUpdated,
                    })}
                </p>
            </footer>
        </section>
    );
}