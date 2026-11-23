import { useState, useEffect, type FormEvent } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Activity,
    CloudRain,
    Compass,
    KeyRound,
    LayoutDashboard,
    Lock,
    LogOut,
    Map,
    Menu,
    Radio,
    RefreshCw,
    RotateCcw,
    Server,
    ShieldAlert,
    UserCheck,
    WifiOff,
    X,
} from 'lucide-react';
import defaultLogoFallback from '../../../assets/favicon.svg';
import { useAuth, useMonitoring, useTenant } from '../../../contexts';
import { WrongCityAccountError } from '../../../contexts/AuthContext';
import type { ServiceOperationalStatus } from '../../../types';
import { getHighestAlertSeverity } from '../../../utils';
import { Button, Modal } from '../../ui';
import './Sidebar.css';

const STATUS_CSS_MAP: Record<ServiceOperationalStatus, string> = {
    ONLINE: 'online',
    INSTABLE: 'instable',
    OFFLINE: 'offline',
    CHECKING: 'checking',
};

export function Sidebar() {
    const { t } = useTranslation('common');
    const { citySlug, cityDisplayName, logoUrl } = useTenant();
    const { session, isCoordinator, login, logout, updatePassword } = useAuth();
    const {
        alerts,
        systemHealth,
        checkSystemHealthNow,
        toggleAnaOutageSimulation,
    } = useMonitoring();

    const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
    const [isCheckingHealth, setIsCheckingHealth] = useState(false);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [passwordFeedback, setPasswordFeedback] = useState<{
        type: 'error' | 'success';
        message: string;
    } | null>(null);

    const highestAlertSeverity = getHighestAlertSeverity(alerts);

    const navItems = [
        {
            path: `/${citySlug}`,
            label: t('nav.dashboard'),
            icon: LayoutDashboard,
            end: true,
        },
        {
            path: `/${citySlug}/weather`,
            label: t('nav.weather'),
            icon: CloudRain,
            end: false,
        },
        {
            path: `/${citySlug}/maps`,
            label: t('nav.maps'),
            icon: Map,
            end: false,
        },
        {
            path: `/${citySlug}/alerts`,
            label: t('nav.alerts'),
            icon: ShieldAlert,
            end: false,
        },
    ];

    useEffect(() => {
        if (!isMobileDrawerOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsMobileDrawerOpen(false);
            }
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isMobileDrawerOpen]);

    const closeMobileDrawer = () => {
        setIsMobileDrawerOpen(false);
    };

    const handleManualHealthCheck = async () => {
        setIsCheckingHealth(true);
        try {
            await checkSystemHealthNow();
        } finally {
            setIsCheckingHealth(false);
        }
    };

    const handleToggleOutageSimulation = async () => {
        setIsCheckingHealth(true);
        try {
            await toggleAnaOutageSimulation(!systemHealth.simulatedOutage);
        } finally {
            setIsCheckingHealth(false);
        }
    };

    const handleLogin = async (e: FormEvent) => {
        e.preventDefault();
        setLoginError('');
        setIsSubmitting(true);

        try {
            await login(email, password);
            setShowLoginModal(false);
            setEmail('');
            setPassword('');
        } catch (error) {
            if (error instanceof WrongCityAccountError) {
                setLoginError(
                    t('auth.wrongCityError', {
                        accountCity: error.accountCity,
                        currentCity: error.currentCity,
                    })
                );
            } else {
                setLoginError(t('auth.invalidCredentials'));
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleChangePassword = async (e: FormEvent) => {
        e.preventDefault();
        setPasswordFeedback(null);
        setIsSubmitting(true);

        try {
            await updatePassword(currentPassword, newPassword);
            setCurrentPassword('');
            setNewPassword('');
            setPasswordFeedback({
                type: 'success',
                message: t('auth.passwordUpdated'),
            });
        } catch {
            setPasswordFeedback({
                type: 'error',
                message: t('auth.passwordUpdateError'),
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const closePasswordModal = () => {
        setShowPasswordModal(false);
        setCurrentPassword('');
        setNewPassword('');
        setPasswordFeedback(null);
    };

    const backendCssClass = STATUS_CSS_MAP[systemHealth.backendStatus];
    const backendLabel = t(`health.statuses.${systemHealth.backendStatus}`);
    const anaCssClass = STATUS_CSS_MAP[systemHealth.anaApiStatus];
    const anaLabel = t(`health.statuses.${systemHealth.anaApiStatus}`);
    const healthTooltip = systemHealth.messageKey
        ? t(systemHealth.messageKey)
        : systemHealth.message;
    const activeAlertsTitle = t('nav.activeAlerts', { count: alerts.length });

    return (
        <>
            <div className="hg-mobile-topbar">
                <div className="hg-mobile-brand">
                    <div className="hg-mobile-logo-box">
                        <img
                            src={logoUrl}
                            alt={cityDisplayName}
                            className="hg-mobile-logo-img"
                            onError={(e) => {
                                if (e.currentTarget.src !== defaultLogoFallback) {
                                    e.currentTarget.src = defaultLogoFallback;
                                }
                            }}
                        />
                    </div>
                    <div className="hg-mobile-titles">
                        <span className="hg-mobile-app-name">HYDROGUARD</span>
                        <span className="hg-mobile-city-name">{cityDisplayName}</span>
                    </div>
                </div>

                <div className="hg-mobile-actions">
                    {alerts.length > 0 && highestAlertSeverity && (
                        <Link
                            to={`/${citySlug}/alerts`}
                            className={`hg-nav-alert-chip ${highestAlertSeverity.toLowerCase()}`}
                            title={activeAlertsTitle}
                        >
                            <span className="hg-nav-alert-dot" />
                            <span className="hg-nav-alert-count">{alerts.length}</span>
                        </Link>
                    )}

                    <button
                        type="button"
                        className="hg-mobile-menu-btn"
                        onClick={() => setIsMobileDrawerOpen(true)}
                        aria-expanded={isMobileDrawerOpen}
                        aria-controls="hg-main-sidebar"
                        aria-label={t('nav.openMenu')}
                    >
                        <Menu size={22} />
                    </button>
                </div>
            </div>

            {isMobileDrawerOpen && (
                <div
                    className="hg-sidebar-backdrop"
                    onClick={closeMobileDrawer}
                    aria-hidden="true"
                />
            )}

            <aside
                id="hg-main-sidebar"
                className={`hg-sidebar ${isMobileDrawerOpen ? 'is-drawer-open' : ''}`}
            >
                <div className="hg-sidebar-header">
                    <div className="hg-sidebar-mobile-close-row">
                        <span className="hg-nav-group-label" style={{ marginBottom: 0 }}>
                            {t('nav.institutionalNav')}
                        </span>
                        <button
                            type="button"
                            className="hg-drawer-close-btn"
                            onClick={closeMobileDrawer}
                            aria-label={t('nav.closeMenu')}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="hg-brand-container">
                        <img
                            src={logoUrl}
                            alt={cityDisplayName}
                            className="hg-city-logo"
                            onError={(e) => {
                                if (e.currentTarget.src !== defaultLogoFallback) {
                                    e.currentTarget.src = defaultLogoFallback;
                                }
                            }}
                        />
                    </div>
                    <h2 className="hg-sidebar-brand-title">HYDROGUARD</h2>

                    <Link
                        to="/"
                        className="hg-state-portal-link"
                        onClick={closeMobileDrawer}
                        title={t('nav.statePortalTitle')}
                    >
                        <Compass size={14} />
                        <span>{t('nav.statePortal')}</span>
                    </Link>
                </div>

                <nav className="hg-sidebar-nav" aria-label={t('nav.mainMenu')}>
                    <span className="hg-nav-group-label">{t('nav.mainMenu')}</span>
                    <ul className="hg-nav-list">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isAlertsRoute = item.path.endsWith('/alerts');
                            const showAlertBadge =
                                isAlertsRoute && alerts.length > 0 && highestAlertSeverity;

                            return (
                                <li key={item.path}>
                                    <NavLink
                                        to={item.path}
                                        end={item.end}
                                        onClick={closeMobileDrawer}
                                        className={({ isActive }) =>
                                            `hg-nav-link ${isActive ? 'active' : ''}`
                                        }
                                    >
                                        <Icon size={20} className="hg-nav-icon" />
                                        <span className="hg-nav-link-label">{item.label}</span>

                                        {showAlertBadge && (
                                            <span
                                                className={`hg-nav-alert-chip ${highestAlertSeverity.toLowerCase()}`}
                                                title={activeAlertsTitle}
                                            >
                                                <span className="hg-nav-alert-dot" />
                                                <span className="hg-nav-alert-count">
                                                    {alerts.length}
                                                </span>
                                            </span>
                                        )}
                                    </NavLink>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className="hg-sidebar-footer">
                    <span className="hg-nav-group-label" style={{ marginBottom: 0 }}>
                        {t('auth.administration')}
                    </span>

                    {!isCoordinator ? (
                        <button
                            type="button"
                            className="hg-sidebar-login-btn"
                            onClick={() => {
                                setLoginError('');
                                closeMobileDrawer();
                                setShowLoginModal(true);
                            }}
                        >
                            <Lock size={16} />
                            <span>{t('auth.coordinatorArea')}</span>
                        </button>
                    ) : (
                        <div className="hg-coordinator-box">
                            <div className="hg-coordinator-info">
                                <div className="hg-coordinator-avatar">
                                    <UserCheck size={18} />
                                </div>
                                <div className="hg-coordinator-details">
                                    <span className="hg-coordinator-name" title={session?.name}>
                                        {session?.name}
                                    </span>
                                    <span className="hg-coordinator-role">
                                        {t('auth.coordinatorRole', { city: cityDisplayName })}
                                    </span>
                                </div>
                            </div>

                            <div className="hg-coordinator-actions">
                                <button
                                    type="button"
                                    className="hg-sidebar-action-btn"
                                    onClick={() => {
                                        setPasswordFeedback(null);
                                        closeMobileDrawer();
                                        setShowPasswordModal(true);
                                    }}
                                    title={t('auth.changePasswordTitle')}
                                >
                                    <KeyRound size={14} /> {t('auth.passwordButton')}
                                </button>
                                <button
                                    type="button"
                                    className="hg-sidebar-action-btn danger"
                                    onClick={logout}
                                    title={t('auth.logoutTitle')}
                                >
                                    <LogOut size={14} /> {t('auth.logoutButton')}
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="hg-system-status-card" title={healthTooltip}>
                        <div className="hg-status-card-header">
                            <span className="hg-status-card-title">
                                <Activity size={13} />
                                {t('health.title')}
                            </span>

                            <button
                                type="button"
                                className={`hg-status-refresh-btn ${
                                    isCheckingHealth ? 'spinning' : ''
                                }`}
                                onClick={handleManualHealthCheck}
                                disabled={isCheckingHealth}
                                title={t('health.refreshTitle')}
                                aria-label={t('health.refreshTitle')}
                            >
                                <RefreshCw size={13} />
                            </button>
                        </div>

                        <div className="hg-status-rows">
                            <div className="hg-status-row">
                                <span className="hg-status-service-name">
                                    <Server size={14} />
                                    {t('health.system')}
                                </span>
                                <span className={`hg-status-pill ${backendCssClass}`}>
                                    <span>{backendLabel}</span>
                                    <span className={`hg-status-dot ${backendCssClass}`} />
                                </span>
                            </div>

                            <div className="hg-status-row">
                                <span className="hg-status-service-name">
                                    <Radio size={14} />
                                    {t('health.anaApi')}
                                </span>
                                <span className={`hg-status-pill ${anaCssClass}`}>
                                    {systemHealth.anaLatencyMs !== null &&
                                        systemHealth.anaApiStatus !== 'OFFLINE' && (
                                            <span className="hg-status-latency">
                                                ({systemHealth.anaLatencyMs}ms)
                                            </span>
                                        )}
                                    <span>{anaLabel}</span>
                                    <span className={`hg-status-dot ${anaCssClass}`} />
                                </span>
                            </div>
                        </div>

                        {(isCoordinator || systemHealth.simulatedOutage) && (
                            <button
                                type="button"
                                className={`hg-fault-sim-btn ${
                                    systemHealth.simulatedOutage ? 'is-outage-active' : ''
                                }`}
                                onClick={handleToggleOutageSimulation}
                                disabled={isCheckingHealth || !isCoordinator}
                                title={
                                    systemHealth.simulatedOutage
                                        ? t('health.restoreOutageTitle')
                                        : t('health.simulateOutageTitle')
                                }
                            >
                                {systemHealth.simulatedOutage ? (
                                    <>
                                        <RotateCcw size={13} />
                                        <span>{t('health.restoreOutage')}</span>
                                    </>
                                ) : (
                                    <>
                                        <WifiOff size={13} />
                                        <span>{t('health.simulateOutage')}</span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </aside>

            <Modal
                isOpen={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                title={t('auth.loginModalTitle', { city: cityDisplayName })}
            >
                <form onSubmit={handleLogin} className="hg-form">
                    {loginError && (
                        <div className="hg-alert-banner error">{loginError}</div>
                    )}

                    <div className="hg-form-group">
                        <label htmlFor="coord-email">{t('auth.emailLabel')}</label>
                        <input
                            id="coord-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder={t('auth.emailPlaceholder')}
                            required
                        />
                    </div>

                    <div className="hg-form-group">
                        <label htmlFor="coord-password">{t('auth.passwordLabel')}</label>
                        <input
                            id="coord-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="******"
                            required
                        />
                    </div>

                    <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        fullWidth
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? t('auth.authenticating') : t('auth.signIn')}
                    </Button>
                </form>
            </Modal>

            <Modal
                isOpen={showPasswordModal}
                onClose={closePasswordModal}
                title={t('auth.changePasswordModalTitle')}
            >
                <form onSubmit={handleChangePassword} className="hg-form">
                    {passwordFeedback && (
                        <div className={`hg-alert-banner ${passwordFeedback.type}`}>
                            {passwordFeedback.message}
                        </div>
                    )}

                    <div className="hg-form-group">
                        <label htmlFor="current-password">
                            {t('auth.currentPasswordLabel')}
                        </label>
                        <input
                            id="current-password"
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            required
                        />
                    </div>

                    <div className="hg-form-group">
                        <label htmlFor="new-password">{t('auth.newPasswordLabel')}</label>
                        <input
                            id="new-password"
                            type="password"
                            minLength={6}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                        />
                    </div>

                    <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        fullWidth
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? t('auth.encrypting') : t('auth.updatePassword')}
                    </Button>
                </form>
            </Modal>
        </>
    );
}