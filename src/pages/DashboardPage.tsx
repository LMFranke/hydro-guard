import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    AlertTriangle,
    ArrowRight,
    Clock,
    Database,
    Loader2,
    MapPin,
    RefreshCw,
    ShieldAlert,
    WifiOff,
} from 'lucide-react';
import {
    RainAccumulation,
    RiverCard,
    RiverChart,
    StationDetailModal,
} from '../components/modules';
import { Button } from '../components/ui';
import { useMonitoring, useTenant } from '../contexts';
import { getActiveLocale } from '../i18n';
import type { RiverData } from '../types';
import {
    formatAlertIssuedAt,
    getOfficialAlertSeverityLabel,
} from '../utils';
import './Pages.css';

export function DashboardPage() {
    const { t } = useTranslation(['dashboard', 'common']);
    const { citySlug, cityDisplayName } = useTenant();
    const {
        rivers,
        historyData,
        rainData,
        alerts,
        systemHealth,
        isLoadingTelemetry,
        lastUpdatedAt,
        checkSystemHealthNow,
    } = useMonitoring();

    const chartSectionRef = useRef<HTMLDivElement | null>(null);
    const [activeModalStation, setActiveModalStation] = useState<RiverData | null>(null);
    const [selectedChartRiverId, setSelectedChartRiverId] = useState<string>('');
    const [isRetrying, setIsRetrying] = useState(false);

    const handleRetrySync = async () => {
        setIsRetrying(true);
        try {
            await checkSystemHealthNow();
        } finally {
            setIsRetrying(false);
        }
    };

    const handleSelectStation = (station: RiverData) => {
        setActiveModalStation(station);
        if (historyData.some((item) => item.riverId === station.id)) {
            setSelectedChartRiverId(station.id);
        }
    };

    const handleJumpToChart = (riverId: string) => {
        setSelectedChartRiverId(riverId);
        setActiveModalStation(null);
        window.requestAnimationFrame(() => {
            chartSectionRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
        });
    };

    const activeStationHistory = activeModalStation
        ? historyData.find((item) => item.riverId === activeModalStation.id)
        : undefined;

    const primaryActiveAlert = alerts[0] ?? null;

    const healthReason = systemHealth.messageKey
        ? t(`common:${systemHealth.messageKey}`)
        : systemHealth.message;

    const syncedTimeLabel = lastUpdatedAt
        ? lastUpdatedAt.toLocaleTimeString(getActiveLocale(), {
            hour: '2-digit',
            minute: '2-digit',
        })
        : null;

    const primaryAlertExpiresLabel = primaryActiveAlert?.expiresAtIso
        ? formatAlertIssuedAt(primaryActiveAlert.expiresAtIso)
        : primaryActiveAlert?.expiresAt;

    if (isLoadingTelemetry && rivers.length === 0) {
        return (
            <div className="hg-page-status-box" role="status" aria-live="polite">
                <Loader2 size={32} className="hg-spinner-icon" />
                <h3>{t('dashboard:loading.title')}</h3>
                <p>{t('dashboard:loading.subtitle', { city: cityDisplayName })}</p>
            </div>
        );
    }

    return (
        <>
            {primaryActiveAlert && (
                <section
                    className={`hg-dashboard-alert-callout is-${primaryActiveAlert.severity.toLowerCase()}`}
                    role="alert"
                    aria-live="assertive"
                >
                    <div className="hg-callout-main">
                        <div className="hg-callout-icon" aria-hidden="true">
                            {primaryActiveAlert.severity === 'CRITICAL' ? (
                                <ShieldAlert size={24} />
                            ) : (
                                <AlertTriangle size={24} />
                            )}
                        </div>

                        <div className="hg-callout-content">
                            <div className="hg-callout-badges">
                                <span className="hg-callout-sev-pill">
                                    {t('dashboard:alertCallout.severityPrefix', {
                                        severity: getOfficialAlertSeverityLabel(
                                            primaryActiveAlert.severity
                                        ),
                                    })}
                                </span>
                                <span className="hg-callout-meta-pill">
                                    <MapPin size={13} />{' '}
                                    {t('dashboard:alertCallout.affectedArea', {
                                        region: primaryActiveAlert.region,
                                    })}
                                </span>
                                {primaryAlertExpiresLabel && (
                                    <span className="hg-callout-meta-pill">
                                        <Clock size={13} />{' '}
                                        {t('dashboard:alertCallout.validUntil', {
                                            date: primaryAlertExpiresLabel,
                                        })}
                                    </span>
                                )}
                            </div>

                            <h2 className="hg-callout-title">{primaryActiveAlert.title}</h2>
                            <p className="hg-callout-desc">
                                {primaryActiveAlert.description}
                            </p>
                        </div>
                    </div>

                    <div className="hg-callout-actions">
                        <Link to={`/${citySlug}/maps`} className="hg-callout-btn-secondary">
                            {t('dashboard:alertCallout.viewOnMap')}
                        </Link>
                        <Link to={`/${citySlug}/alerts`} className="hg-callout-btn-primary">
                            <span>
                                {t('dashboard:alertCallout.guidelines', {
                                    count: alerts.length,
                                })}
                            </span>
                            <ArrowRight size={15} />
                        </Link>
                    </div>
                </section>
            )}

            <section
                className="hg-rivers-section"
                aria-labelledby="rivers-section-title"
            >
                <div className="hg-rivers-section-header">
                    <div className="hg-rivers-title-wrap">
                        <h2 id="rivers-section-title" className="hg-section-title">
                            {t('dashboard:rivers.title')}
                        </h2>
                        <span className="hg-rivers-count-badge">
                            {rivers.length > 0
                                ? t('dashboard:rivers.activeStations', {
                                    count: rivers.length,
                                })
                                : t('dashboard:rivers.unavailableBadge')}
                        </span>
                    </div>

                    <div className="hg-data-provenance">
                        <p className="hg-data-provenance-source">
                            <Database size={13} aria-hidden="true" />
                            <span>
                                <strong>{t('dashboard:rivers.sourceLabel')}</strong>{' '}
                                {t('dashboard:rivers.sourceValue')}
                            </span>
                        </p>
                        {syncedTimeLabel && (
                            <span className="hg-data-provenance-sync">
                                <Clock size={12} aria-hidden="true" />
                                {t('dashboard:rivers.syncedAt', { time: syncedTimeLabel })}
                            </span>
                        )}
                    </div>
                </div>

                {rivers.length === 0 ? (
                    <div className="hg-telemetry-unavailable-box" role="alert">
                        <WifiOff size={36} className="hg-unavailable-icon" />
                        <div className="hg-unavailable-text">
                            <h3>{t('dashboard:rivers.unavailableTitle')}</h3>
                            <p>
                                {t('dashboard:rivers.unavailableBody', {
                                    city: cityDisplayName,
                                    reason: healthReason,
                                })}
                            </p>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<RefreshCw size={15} />}
                            onClick={handleRetrySync}
                            disabled={isRetrying}
                        >
                            {isRetrying
                                ? t('dashboard:rivers.checkingSource')
                                : t('dashboard:rivers.retry')}
                        </Button>
                    </div>
                ) : (
                    <div className="hg-rivers-grid">
                        {rivers.map((river) => (
                            <RiverCard
                                key={river.id}
                                data={river}
                                isSelected={
                                    activeModalStation?.id === river.id ||
                                    selectedChartRiverId === river.id
                                }
                                onSelect={handleSelectStation}
                            />
                        ))}
                    </div>
                )}
            </section>

            {historyData.length > 0 && (
                <div ref={chartSectionRef} className="hg-chart-anchor">
                    <RiverChart
                        data={historyData}
                        selectedRiverId={selectedChartRiverId || undefined}
                        onSelectRiver={setSelectedChartRiverId}
                    />
                </div>
            )}

            {rainData && <RainAccumulation data={rainData} />}

            <StationDetailModal
                station={activeModalStation}
                history={activeStationHistory}
                onClose={() => setActiveModalStation(null)}
                onViewChart={handleJumpToChart}
            />
        </>
    );
}