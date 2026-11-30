import 'i18next';
import type { DEFAULT_LANGUAGE, resources } from './index';

declare module 'i18next' {
    interface CustomTypeOptions {
        defaultNS: 'common';
        resources: (typeof resources)[typeof DEFAULT_LANGUAGE];
    }
}