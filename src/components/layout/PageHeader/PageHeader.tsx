import { useTranslation } from 'react-i18next';
import { useMonitoring, useTenant } from '../../../contexts';
import { Badge, LanguageSwitcher, type BadgeVariant } from '../../ui';
import './PageHeader.css';

export function PageHeader() {
    const { cityDisplayName, bannerUrl } = useTenant();
    const { globalStatus } = useMonitoring();
    const { t } = useTranslation('common');

    const solidVariant: BadgeVariant = `solid-${globalStatus.badgeVariant}`;

    const headerStyle = bannerUrl
        ? {
            backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.25), rgba(15, 23, 42, 0.9)), url("${bannerUrl}")`,
        }
        : undefined;

    return (
        <header
            className={`hg-page-header ${!bannerUrl ? 'is-institutional-fallback' : ''}`}
            style={headerStyle}
        >
            <div className="hg-page-header-top-right">
                <LanguageSwitcher variant="dark" className="hg-page-header-lang" />
            </div>

            <div className="hg-header-titles">
                <h1>{t('header.title')}</h1>
                <p className="subtitle">{cityDisplayName}</p>
            </div>

            <div className="hg-global-status">
                <span>{t('header.cityStatus')}</span>
                <Badge variant={solidVariant}>{globalStatus.label}</Badge>
            </div>
        </header>
    );
}