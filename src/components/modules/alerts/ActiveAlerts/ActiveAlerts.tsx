import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    AlertTriangle,
    Archive,
    Building2,
    CalendarClock,
    Check,
    CheckCircle,
    Clock,
    Copy,
    History,
    Info,
    Map as MapIcon,
    MapPin,
    Plus,
    Share2,
    ShieldAlert,
} from 'lucide-react';
import { useAuth, useMonitoring, useTenant } from '../../../../contexts';
import type { AlertData, OfficialAlertSeverity } from '../../../../types';
import {
    buildWhatsAppShareUrl,
    formatAlertBulletinText,
    formatAlertIssuedAt,
    getOfficialAlertSeverityLabel,
} from '../../../../utils';
import { Badge, Button, Modal, type BadgeVariant } from '../../../ui';
import './ActiveAlerts.css';

type AlertsTab = 'ACTIVE' | 'HISTORY';

function renderSeverityIcon(severity: OfficialAlertSeverity) {
    switch (severity) {
        case 'CRITICAL':
            return <ShieldAlert size={24} className="hg-sev-icon-critical" />;
        case 'WARNING':
            return <AlertTriangle size={24} className="hg-sev-icon-warning" />;
        case 'WATCH':
            return <Info size={24} className="hg-sev-icon-watch" />;
    }
}

export function ActiveAlerts() {
    const { t } = useTranslation(['alerts', 'common']);
    const { citySlug, cityDisplayName } = useTenant();
    const { isCoordinator } = useAuth();
    const { alerts, alertHistory, publishAlert, deactivateAlert } =
        useMonitoring();

    const [activeTab, setActiveTab] = useState<AlertsTab>('ACTIVE');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [copiedAlertId, setCopiedAlertId] = useState<string | null>(null);

    const [title, setTitle] = useState('');
    const [severity, setSeverity] = useState<OfficialAlertSeverity>('WARNING');
    const [region, setRegion] = useState('');
    const [source, setSource] = useState('');
    const [validityHours, setValidityHours] = useState<number>(12);
    const [description, setDescription] = useState('');
    const [instructionsText, setInstructionsText] = useState('');

    const handleCopyBulletin = async (alertItem: AlertData) => {
        try {
            const bulletinText = formatAlertBulletinText(alertItem, cityDisplayName);
            await navigator.clipboard.writeText(bulletinText);
            setCopiedAlertId(alertItem.id);
            window.setTimeout(() => {
                setCopiedAlertId((prev) => (prev === alertItem.id ? null : prev));
            }, 2500);
        } catch {
            return;
        }
    };

    const handleCreateAlert = async (e: FormEvent) => {
        e.preventDefault();
        if (!title || !region || !description) return;

        setFormError(null);
        setIsSubmitting(true);

        try {
            const instructions = instructionsText
                ? instructionsText
                    .split('\n')
                    .map((item) => item.trim())
                    .filter(Boolean)
                : [t('common:defaults.alertInstruction')];

            await publishAlert({
                title,
                severity,
                region,
                source:
                    source.trim() ||
                    t('alerts:modal.defaultSource', { city: cityDisplayName }),
                validityHours,
                description,
                instructions,
            });

            setTitle('');
            setRegion('');
            setSource('');
            setValidityHours(12);
            setDescription('');
            setInstructionsText('');
            setShowCreateModal(false);
            setActiveTab('ACTIVE');
        } catch {
            setFormError(t('alerts:modal.publishError'));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeactivate = async (alertId: string) => {
        try {
            await deactivateAlert(alertId);
        } catch {
            return;
        }
    };

    const displayedList = activeTab === 'ACTIVE' ? alerts : alertHistory;

    return (
        <section className="hg-surface-section" aria-labelledby="alerts-title">
            <header className="hg-section-header">
                <div>
                    <h2 id="alerts-title" className="hg-section-title">
                        {t('alerts:header.title')}
                    </h2>
                    <p className="hg-section-subtitle">
                        {t('alerts:header.subtitle', { city: cityDisplayName })}
                    </p>
                </div>

                <div className="hg-alerts-top-actions">
                    <div className="hg-alerts-tabs" role="tablist">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'ACTIVE'}
                            className={`hg-alerts-tab-btn ${
                                activeTab === 'ACTIVE' ? 'is-active' : ''
                            }`}
                            onClick={() => setActiveTab('ACTIVE')}
                        >
                            <ShieldAlert size={16} />
                            <span>
                {t('alerts:header.activeTab', { count: alerts.length })}
              </span>
                        </button>

                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'HISTORY'}
                            className={`hg-alerts-tab-btn ${
                                activeTab === 'HISTORY' ? 'is-active' : ''
                            }`}
                            onClick={() => setActiveTab('HISTORY')}
                        >
                            <History size={16} />
                            <span>
                {t('alerts:header.historyTab', { count: alertHistory.length })}
              </span>
                        </button>
                    </div>

                    {isCoordinator && (
                        <Button
                            variant="primary"
                            leftIcon={<Plus size={18} />}
                            onClick={() => {
                                setFormError(null);
                                setSource(
                                    t('alerts:modal.defaultSource', { city: cityDisplayName })
                                );
                                setShowCreateModal(true);
                            }}
                        >
                            {t('alerts:header.newAlertButton')}
                        </Button>
                    )}
                </div>
            </header>

            {displayedList.length === 0 ? (
                <div className="hg-no-alerts">
                    {activeTab === 'ACTIVE' ? (
                        <>
                            <ShieldAlert size={48} className="hg-sev-icon-safe" />
                            <h3>{t('alerts:empty.activeTitle')}</h3>
                            <p>
                                {t('alerts:empty.activeBodyPrefix', { city: cityDisplayName })}{' '}
                                <strong>
                                    {t('alerts:header.historyTab', {
                                        count: alertHistory.length,
                                    })}
                                </strong>
                                .
                            </p>
                        </>
                    ) : (
                        <>
                            <Archive size={48} className="hg-sev-icon-watch" />
                            <h3>{t('alerts:empty.historyTitle')}</h3>
                            <p>{t('alerts:empty.historyBody')}</p>
                        </>
                    )}
                </div>
            ) : (
                <div className="hg-alerts-list">
                    {displayedList.map((alertItem) => {
                        const severityKey =
                            alertItem.severity.toLowerCase() as BadgeVariant;
                        const isCopied = copiedAlertId === alertItem.id;
                        const isHistorical = alertItem.lifecycleStatus !== 'ACTIVE';
                        const whatsAppUrl = buildWhatsAppShareUrl(
                            alertItem,
                            cityDisplayName
                        );

                        const issuedAtLabel = alertItem.createdAtIso
                            ? formatAlertIssuedAt(alertItem.createdAtIso)
                            : alertItem.issuedAt;
                        const updatedAtLabel = alertItem.updatedAtIso
                            ? formatAlertIssuedAt(alertItem.updatedAtIso)
                            : alertItem.updatedAt;
                        const expiresAtLabel = alertItem.expiresAtIso
                            ? formatAlertIssuedAt(alertItem.expiresAtIso)
                            : alertItem.expiresAt;
                        const closedAtLabel = alertItem.closedAtIso
                            ? formatAlertIssuedAt(alertItem.closedAtIso)
                            : alertItem.closedAt;

                        return (
                            <article
                                key={alertItem.id}
                                className={`hg-alert-card severity-${severityKey} ${
                                    isHistorical ? 'is-historical-card' : ''
                                }`}
                            >
                                <header className="hg-alert-card-header">
                                    <div className="hg-alert-title-group">
                                        {renderSeverityIcon(alertItem.severity)}
                                        <div>
                                            <h3 className="hg-alert-title">{alertItem.title}</h3>
                                            <span className="hg-alert-source-line">
                        <Building2 size={13} />{' '}
                                                {t('alerts:card.source', { source: alertItem.source })}
                      </span>
                                        </div>
                                    </div>

                                    <div className="hg-alert-header-actions">
                                        {alertItem.lifecycleStatus === 'ACTIVE' && (
                                            <Badge variant="normal">
                                                {t('alerts:card.lifecycle.ACTIVE')}
                                            </Badge>
                                        )}
                                        {alertItem.lifecycleStatus === 'CLOSED' && (
                                            <Badge variant="neutral">
                                                {t('alerts:card.lifecycle.CLOSED')}
                                            </Badge>
                                        )}
                                        {alertItem.lifecycleStatus === 'EXPIRED' && (
                                            <Badge variant="watch">
                                                {t('alerts:card.lifecycle.EXPIRED')}
                                            </Badge>
                                        )}

                                        <Badge variant={severityKey}>
                                            {t('alerts:card.severity', {
                                                severity: getOfficialAlertSeverityLabel(
                                                    alertItem.severity
                                                ),
                                            })}
                                        </Badge>

                                        {isCoordinator && alertItem.lifecycleStatus === 'ACTIVE' && (
                                            <Button
                                                variant="danger-soft"
                                                size="sm"
                                                leftIcon={<CheckCircle size={14} />}
                                                onClick={() => handleDeactivate(alertItem.id)}
                                                title={t('alerts:card.closeTitle')}
                                            >
                                                {t('alerts:card.closeButton')}
                                            </Button>
                                        )}
                                    </div>
                                </header>

                                <div className="hg-alert-meta">
                  <span className="hg-meta-item hg-meta-region-highlight">
                    <MapPin size={15} />
                    <strong>{t('alerts:card.affectedArea')}</strong>{' '}
                      {alertItem.region}
                  </span>

                                    <span className="hg-meta-item">
                    <Clock size={15} />
                    <strong>{t('alerts:card.issuedAt')}</strong> {issuedAtLabel}
                  </span>

                                    <span className="hg-meta-item">
                    <Clock size={15} />
                    <strong>{t('alerts:card.updatedAt')}</strong>{' '}
                                        {updatedAtLabel}
                  </span>

                                    {expiresAtLabel && (
                                        <span className="hg-meta-item">
                      <CalendarClock size={15} />
                      <strong>{t('alerts:card.validUntil')}</strong>{' '}
                                            {expiresAtLabel}
                    </span>
                                    )}

                                    {closedAtLabel && (
                                        <span className="hg-meta-item">
                      <CheckCircle size={15} />
                      <strong>{t('alerts:card.closedAt')}</strong>{' '}
                                            {closedAtLabel}
                    </span>
                                    )}
                                </div>

                                <p className="hg-alert-description">{alertItem.description}</p>

                                <div className="hg-alert-instructions">
                                    <h4>{t('alerts:card.guidelinesTitle')}</h4>
                                    <ul>
                                        {alertItem.instructions.map((instruction, index) => (
                                            <li key={index}>{instruction}</li>
                                        ))}
                                    </ul>
                                </div>

                                <footer className="hg-alert-share-footer">
                                    <Link
                                        to={`/${citySlug}/maps`}
                                        className="hg-alert-map-link"
                                        title={t('alerts:card.viewOnMapTitle')}
                                    >
                                        <MapIcon size={14} />
                                        <span>{t('alerts:card.viewOnMap')}</span>
                                    </Link>

                                    <div className="hg-alert-share-btns">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={
                                                isCopied ? <Check size={14} /> : <Copy size={14} />
                                            }
                                            onClick={() => handleCopyBulletin(alertItem)}
                                            title={t('alerts:card.copyTitle')}
                                        >
                                            {isCopied
                                                ? t('alerts:card.copiedButton')
                                                : t('alerts:card.copyButton')}
                                        </Button>

                                        {alertItem.lifecycleStatus === 'ACTIVE' && (
                                            <a
                                                href={whatsAppUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="hg-whatsapp-link"
                                                title={t('alerts:card.shareWhatsAppTitle')}
                                            >
                                                <Share2 size={14} />
                                                <span>{t('alerts:card.shareWhatsApp')}</span>
                                            </a>
                                        )}
                                    </div>
                                </footer>
                            </article>
                        );
                    })}
                </div>
            )}

            <Modal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                title={t('alerts:modal.title')}
            >
                <form onSubmit={handleCreateAlert} className="hg-form">
                    {formError && <div className="hg-alert-banner error">{formError}</div>}

                    <div className="hg-form-group">
                        <label htmlFor="alert-title-input">
                            {t('alerts:modal.titleLabel')}
                        </label>
                        <input
                            id="alert-title-input"
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder={t('alerts:modal.titlePlaceholder')}
                            required
                        />
                    </div>

                    <div className="hg-form-row-2">
                        <div className="hg-form-group">
                            <label htmlFor="alert-severity-select">
                                {t('alerts:modal.severityLabel')}
                            </label>
                            <select
                                id="alert-severity-select"
                                value={severity}
                                onChange={(e) =>
                                    setSeverity(e.target.value as OfficialAlertSeverity)
                                }
                            >
                                <option value="WATCH">
                                    {t('alerts:modal.severityOptions.WATCH')}
                                </option>
                                <option value="WARNING">
                                    {t('alerts:modal.severityOptions.WARNING')}
                                </option>
                                <option value="CRITICAL">
                                    {t('alerts:modal.severityOptions.CRITICAL')}
                                </option>
                            </select>
                        </div>

                        <div className="hg-form-group">
                            <label htmlFor="alert-validity-select">
                                {t('alerts:modal.validityLabel')}
                            </label>
                            <select
                                id="alert-validity-select"
                                value={validityHours}
                                onChange={(e) => setValidityHours(Number(e.target.value))}
                            >
                                <option value={6}>{t('alerts:modal.validityOptions.6')}</option>
                                <option value={12}>
                                    {t('alerts:modal.validityOptions.12')}
                                </option>
                                <option value={24}>
                                    {t('alerts:modal.validityOptions.24')}
                                </option>
                                <option value={48}>
                                    {t('alerts:modal.validityOptions.48')}
                                </option>
                                <option value={72}>
                                    {t('alerts:modal.validityOptions.72')}
                                </option>
                            </select>
                        </div>
                    </div>

                    <div className="hg-form-row-2">
                        <div className="hg-form-group">
                            <label htmlFor="alert-region-input">
                                {t('alerts:modal.regionLabel')}
                            </label>
                            <input
                                id="alert-region-input"
                                type="text"
                                value={region}
                                onChange={(e) => setRegion(e.target.value)}
                                placeholder={t('alerts:modal.regionPlaceholder')}
                                required
                            />
                        </div>

                        <div className="hg-form-group">
                            <label htmlFor="alert-source-input">
                                {t('alerts:modal.sourceLabel')}
                            </label>
                            <input
                                id="alert-source-input"
                                type="text"
                                value={source}
                                onChange={(e) => setSource(e.target.value)}
                                placeholder={t('alerts:modal.sourcePlaceholder', {
                                    city: cityDisplayName,
                                })}
                                required
                            />
                        </div>
                    </div>

                    <div className="hg-form-group">
                        <label htmlFor="alert-desc-input">
                            {t('alerts:modal.descriptionLabel')}
                        </label>
                        <textarea
                            id="alert-desc-input"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={t('alerts:modal.descriptionPlaceholder')}
                            rows={3}
                            required
                        />
                    </div>

                    <div className="hg-form-group">
                        <label htmlFor="alert-instructions-input">
                            {t('alerts:modal.instructionsLabel')}
                        </label>
                        <textarea
                            id="alert-instructions-input"
                            value={instructionsText}
                            onChange={(e) => setInstructionsText(e.target.value)}
                            placeholder={t('alerts:modal.instructionsPlaceholder')}
                            rows={3}
                        />
                    </div>

                    <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        fullWidth
                        disabled={isSubmitting}
                    >
                        {isSubmitting
                            ? t('alerts:modal.publishing')
                            : t('alerts:modal.publishButton')}
                    </Button>
                </form>
            </Modal>
        </section>
    );
}