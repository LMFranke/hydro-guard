import type { ChangeEvent } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
    changeAppLanguage,
    normalizeLanguage,
    type SupportedLanguage,
} from '../../../i18n';
import './LanguageSwitcher.css';

export interface LanguageSwitcherProps {
    variant?: 'dark' | 'light';
    compact?: boolean;
    fullWidth?: boolean;
    className?: string;
}

interface LanguageOption {
    code: SupportedLanguage;
    label: string;
    shortLabel: string;
}

const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
    { code: 'pt-BR', label: 'Português', shortLabel: 'PT' },
    { code: 'en-US', label: 'English', shortLabel: 'EN' },
    { code: 'es-ES', label: 'Español', shortLabel: 'ES' },
];

export function LanguageSwitcher({
                                     variant = 'dark',
                                     compact = false,
                                     fullWidth = false,
                                     className = '',
                                 }: LanguageSwitcherProps) {
    const { t, i18n } = useTranslation('common');
    const activeLanguage = normalizeLanguage(
        i18n.resolvedLanguage ?? i18n.language
    );

    const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
        const nextLanguage = normalizeLanguage(event.target.value);
        if (nextLanguage === activeLanguage) return;
        void changeAppLanguage(nextLanguage);
    };

    const wrapperClasses = [
        'hg-lang-select-wrap',
        variant === 'light' ? 'is-light' : '',
        compact ? 'is-compact' : '',
        fullWidth ? 'is-full-width' : '',
        className,
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div className={wrapperClasses}>
      <span className="hg-lang-select-icon" aria-hidden="true">
        <Globe size={14} />
      </span>

            <select
                className="hg-lang-select"
                value={activeLanguage}
                onChange={handleChange}
                aria-label={t('language.selectAria')}
                title={t('language.label')}
            >
                {LANGUAGE_OPTIONS.map((option) => (
                    <option key={option.code} value={option.code}>
                        {compact ? option.shortLabel : option.label}
                    </option>
                ))}
            </select>

            <span className="hg-lang-select-chevron" aria-hidden="true">
        <ChevronDown size={14} />
      </span>
        </div>
    );
}