import { APP_CONFIG } from '../config/env';
import i18n from '../i18n';
import type { CityTenant } from '../types';

const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export function isValidHexColor(
    color: string | null | undefined
): color is string {
    if (!color) return false;
    return HEX_COLOR_REGEX.test(color.trim());
}

export function applyTenantBranding(tenant: CityTenant | null): void {
    const root = document.documentElement;
    const primaryColor = isValidHexColor(tenant?.themeColor)
        ? tenant.themeColor.trim()
        : APP_CONFIG.FALLBACK_TENANT.THEME_COLOR;

    root.style.setProperty('--brand-primary', primaryColor);

    if (tenant) {
        document.title = i18n.t('tenant.documentTitle', {
            ns: 'common',
            name: tenant.name,
            state: tenant.state,
        });
    } else {
        document.title = i18n.t('tenant.defaultDocumentTitle', { ns: 'common' });
    }
}

export function formatCityDisplayName(
    tenant: CityTenant | null | undefined
): string {
    if (!tenant) {
        return `${APP_CONFIG.FALLBACK_TENANT.NAME} - ${APP_CONFIG.FALLBACK_TENANT.STATE}`;
    }
    return `${tenant.name} - ${tenant.state}`;
}