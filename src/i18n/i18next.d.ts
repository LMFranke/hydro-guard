import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import enAlerts from './locales/en-US/alerts.json';
import enCommon from './locales/en-US/common.json';
import enDashboard from './locales/en-US/dashboard.json';
import enMaps from './locales/en-US/maps.json';
import enPortal from './locales/en-US/portal.json';
import enWeather from './locales/en-US/weather.json';
import esAlerts from './locales/es-ES/alerts.json';
import esCommon from './locales/es-ES/common.json';
import esDashboard from './locales/es-ES/dashboard.json';
import esMaps from './locales/es-ES/maps.json';
import esPortal from './locales/es-ES/portal.json';
import esWeather from './locales/es-ES/weather.json';
import ptAlerts from './locales/pt-BR/alerts.json';
import ptCommon from './locales/pt-BR/common.json';
import ptDashboard from './locales/pt-BR/dashboard.json';
import ptMaps from './locales/pt-BR/maps.json';
import ptPortal from './locales/pt-BR/portal.json';
import ptWeather from './locales/pt-BR/weather.json';

export type SupportedLanguage = 'pt-BR' | 'en-US' | 'es-ES';

export const DEFAULT_LANGUAGE: SupportedLanguage = 'pt-BR';
export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
    'pt-BR',
    'en-US',
    'es-ES',
];
export const LANGUAGE_STORAGE_KEY = 'hydroguard_language';

type StrictTranslationTree<Base, Target> = {
    readonly [K in keyof Base]: K extends keyof Target
        ? Base[K] extends Record<string, unknown>
            ? Target[K] extends Record<string, unknown>
                ? StrictTranslationTree<Base[K], Target[K]>
                : never
            : string
        : never;
} & {
    readonly [K in Exclude<keyof Target, keyof Base>]: never;
};

const ptResources = {
    common: ptCommon,
    portal: ptPortal,
    dashboard: ptDashboard,
    weather: ptWeather,
    maps: ptMaps,
    alerts: ptAlerts,
};

const enResources = {
    common: enCommon,
    portal: enPortal,
    dashboard: enDashboard,
    weather: enWeather,
    maps: enMaps,
    alerts: enAlerts,
};

const esResources = {
    common: esCommon,
    portal: esPortal,
    dashboard: esDashboard,
    weather: esWeather,
    maps: esMaps,
    alerts: esAlerts,
};

export const resources = {
    'pt-BR': ptResources,
    'en-US': enResources satisfies StrictTranslationTree<
        typeof ptResources,
        typeof enResources
    >,
    'es-ES': esResources satisfies StrictTranslationTree<
        typeof ptResources,
        typeof esResources
    >,
} as const;

export function normalizeLanguage(lng?: string | null): SupportedLanguage {
    if (!lng) return DEFAULT_LANGUAGE;
    const normalized = lng.toLowerCase();
    if (normalized.startsWith('en')) return 'en-US';
    if (normalized.startsWith('es')) return 'es-ES';
    return 'pt-BR';
}

export function getActiveLocale(): SupportedLanguage {
    return normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);
}

export function changeAppLanguage(lng: SupportedLanguage): Promise<unknown> {
    return i18n.changeLanguage(lng);
}

export function formatNumber(
    value: number,
    options?: Intl.NumberFormatOptions
): string {
    return value.toLocaleString(getActiveLocale(), options);
}

function syncDocumentLanguage(lng?: string | null): void {
    if (typeof document !== 'undefined') {
        document.documentElement.lang = normalizeLanguage(lng);
    }
}

void i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
        fallbackLng: DEFAULT_LANGUAGE,
        supportedLngs: [...SUPPORTED_LANGUAGES],
        defaultNS: 'common',
        ns: ['common', 'portal', 'dashboard', 'weather', 'maps', 'alerts'],
        interpolation: {
            escapeValue: false,
        },
        detection: {
            order: ['localStorage', 'navigator'],
            lookupLocalStorage: LANGUAGE_STORAGE_KEY,
            caches: ['localStorage'],
            convertDetectedLanguage: (lng) => normalizeLanguage(lng),
        },
    });

syncDocumentLanguage(i18n.resolvedLanguage ?? i18n.language);
i18n.on('languageChanged', syncDocumentLanguage);

export default i18n;