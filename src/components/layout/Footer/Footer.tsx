import { useTranslation } from 'react-i18next';
import { useTenant } from '../../../contexts';
import './Footer.css';

export function Footer() {
    const { t } = useTranslation('common');
    const { tenant, cityDisplayName } = useTenant();
    const currentYear = new Date().getFullYear();

    return (
        <footer className="hg-footer">
            <div className="hg-footer-content">
                <div className="hg-footer-section">
                    <h4 className="hg-footer-title">{t('footer.civilDefenseTitle')}</h4>
                    <p>{t('footer.integratedSystem')}</p>
                    <p>{t('footer.citizenProtection', { city: cityDisplayName })}</p>
                    {tenant?.address && <p>{tenant.address}</p>}
                </div>

                <div className="hg-footer-section">
                    <h4 className="hg-footer-title">{t('footer.emergencyTitle')}</h4>
                    <ul className="hg-footer-links">
                        <li>
              <span className="hg-phone-number">
                {tenant?.phone ? `${tenant.phone} / 199` : '199'}
              </span>{' '}
                            - {t('footer.civilDefensePhone')}
                        </li>
                        <li>
                            <span className="hg-phone-number">193</span> -{' '}
                            {t('footer.firefighters')}
                        </li>
                        <li>
                            <span className="hg-phone-number">190</span> -{' '}
                            {t('footer.militaryPolice')}
                        </li>
                    </ul>
                </div>

                <div className="hg-footer-section">
                    <h4 className="hg-footer-title">{t('footer.contactTitle')}</h4>
                    <nav aria-label={t('footer.linksAria')}>
                        <ul className="hg-footer-links">
                            {tenant?.email && (
                                <li>
                                    <a href={`mailto:${tenant.email}`}>{tenant.email}</a>
                                </li>
                            )}
                            <li>
                                <a href="#portal-prefeitura">{t('footer.cityHallPortal')}</a>
                            </li>
                            <li>
                                <a href="#plano-contingencia">{t('footer.contingencyPlan')}</a>
                            </li>
                        </ul>
                    </nav>
                </div>
            </div>

            <div className="hg-footer-bottom">
                <p>
                    {t('footer.copyright', {
                        year: currentYear,
                        city: cityDisplayName,
                    })}
                </p>
            </div>
        </footer>
    );
}