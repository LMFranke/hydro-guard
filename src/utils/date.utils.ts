import { APP_CONFIG } from '../config/env';
import i18n, { getActiveLocale } from '../i18n';

const WEEKDAY_KEYS = [
    'dates.weekdays.0',
    'dates.weekdays.1',
    'dates.weekdays.2',
    'dates.weekdays.3',
    'dates.weekdays.4',
    'dates.weekdays.5',
    'dates.weekdays.6',
] as const;

export function getWeekdayLabel(dayIndex: number): string {
    const key = WEEKDAY_KEYS[dayIndex] ?? WEEKDAY_KEYS[0];
    return i18n.t(key, { ns: 'common' });
}

export function normalizeAnaTimestamp(raw: string | null): string {
    if (!raw) return new Date().toISOString();
    return raw.trim().replace(' ', 'T').replace(/\.0$/, '');
}

export function extractHourMinute(raw: string | null): string {
    if (!raw) return '--:--';
    const normalized = raw.trim();
    if (normalized.includes(' ')) {
        const timePart = normalized.split(' ')[1];
        return timePart ? timePart.slice(0, 5) : '--:--';
    }
    if (normalized.includes('T')) {
        const timePart = normalized.split('T')[1];
        return timePart ? timePart.slice(0, 5) : '--:--';
    }
    return normalized.slice(0, 5);
}

export function formatShortDateTime(isoString: string): string {
    const dateObj = new Date(isoString);
    if (Number.isNaN(dateObj.getTime())) return '--/-- --:--';
    return dateObj.toLocaleString(getActiveLocale(), {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function formatShortDateTimePtBr(isoString: string): string {
    return formatShortDateTime(isoString);
}

export function formatShortDateTimeOrFallback(
    isoString: string | null | undefined
): string {
    if (!isoString) {
        return i18n.t('dates.unavailable', { ns: 'common' });
    }
    const dateObj = new Date(isoString);
    if (Number.isNaN(dateObj.getTime())) {
        return i18n.t('dates.unavailable', { ns: 'common' });
    }
    return formatShortDateTime(isoString);
}

export function formatAlertIssuedAt(createdAt: string): string {
    const dateObj = new Date(createdAt);
    if (Number.isNaN(dateObj.getTime())) return createdAt;
    const locale = getActiveLocale();
    const datePart = dateObj.toLocaleDateString(locale);
    const timePart = dateObj.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
    });
    return `${datePart} ${i18n.t('dates.at', { ns: 'common' })} ${timePart}`;
}

export function getTodayIsoDate(
    timeZone = APP_CONFIG.DEFAULT_TIMEZONE
): string {
    return new Date().toLocaleDateString('sv-SE', { timeZone });
}

export function formatShortMonthDay(isoDate: string): string {
    const [year, month, day] = isoDate.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    if (Number.isNaN(dateObj.getTime())) return isoDate;
    return dateObj.toLocaleDateString(getActiveLocale(), {
        day: '2-digit',
        month: '2-digit',
    });
}

export function parseIsoDateToForecastMeta(isoDate: string): {
    formattedDate: string;
    dayOfWeek: string;
    dayOfWeekIndex: number;
} {
    const [year, month, day] = isoDate.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const dayOfWeekIndex = dateObj.getDay();
    return {
        formattedDate: formatShortMonthDay(isoDate),
        dayOfWeek: getWeekdayLabel(dayOfWeekIndex),
        dayOfWeekIndex,
    };
}