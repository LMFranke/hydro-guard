export interface CityTenant {
    id: string;
    slug: string;
    name: string;
    state: string;
    anaMunicipalityCode: string;
    address: string;
    phone: string;
    email: string;
    logoUrl: string | null;
    bannerUrl: string | null;
    mapLat: number;
    mapLng: number;
    themeColor: string | null;
}

export type ServiceOperationalStatus =
    | 'ONLINE'
    | 'INSTABLE'
    | 'OFFLINE'
    | 'CHECKING';

export interface SystemHealthDTO {
    backendStatus: 'ONLINE' | 'INSTABLE' | 'OFFLINE';
    anaApiStatus: 'ONLINE' | 'INSTABLE' | 'OFFLINE';
    anaLatencyMs: number | null;
    checkedAt: string;
    lastAnaSuccessAt: string | null;
    message: string;
    simulatedOutage?: boolean;
}

export type SystemHealthMessageKey =
    | 'health.messages.checking'
    | 'health.messages.backendOffline'
    | 'health.messages.anaNoRecentReadings'
    | 'health.messages.diagnosticUnavailable'
    | 'health.messages.backendUnreachable';

export interface SystemHealthState {
    backendStatus: ServiceOperationalStatus;
    anaApiStatus: ServiceOperationalStatus;
    anaLatencyMs: number | null;
    checkedAt: string | null;
    message: string;
    messageKey?: SystemHealthMessageKey;
    simulatedOutage?: boolean;
}