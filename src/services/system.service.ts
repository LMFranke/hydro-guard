import i18n from '../i18n';
import type { SystemHealthDTO, SystemHealthState } from '../types';
import { httpClient } from './httpClient';

export const INITIAL_HEALTH_STATE: SystemHealthState = {
    backendStatus: 'CHECKING',
    anaApiStatus: 'CHECKING',
    anaLatencyMs: null,
    checkedAt: null,
    message: i18n.t('health.messages.checking', { ns: 'common' }),
    messageKey: 'health.messages.checking',
    simulatedOutage: false,
};

export async function fetchSystemHealth(): Promise<SystemHealthDTO> {
    return httpClient.get<SystemHealthDTO>('/system/health');
}

export async function setSimulatedAnaOutage(
    token: string,
    active: boolean
): Promise<SystemHealthDTO> {
    return httpClient.post<SystemHealthDTO>(
        `/system/ana-outage?active=${active}`,
        undefined,
        { token, requiresAuth: true }
    );
}

export async function probeSystemHealthLive(): Promise<SystemHealthState> {
    try {
        const health = await fetchSystemHealth();
        return {
            backendStatus: health.backendStatus,
            anaApiStatus: health.anaApiStatus,
            anaLatencyMs: health.anaLatencyMs,
            checkedAt: health.checkedAt,
            message: health.message,
            simulatedOutage: Boolean(health.simulatedOutage),
        };
    } catch {
        return {
            backendStatus: 'OFFLINE',
            anaApiStatus: 'OFFLINE',
            anaLatencyMs: null,
            checkedAt: new Date().toISOString(),
            message: i18n.t('health.messages.backendOffline', { ns: 'common' }),
            messageKey: 'health.messages.backendOffline',
            simulatedOutage: false,
        };
    }
}

export function resolveSystemHealthState(
    healthResult: PromiseSettledResult<SystemHealthDTO>,
    anyBackendCallWorked: boolean,
    hasActiveRivers: boolean
): SystemHealthState {
    if (healthResult.status === 'fulfilled') {
        const h = healthResult.value;
        if (h.simulatedOutage) {
            return {
                backendStatus: h.backendStatus,
                anaApiStatus: 'OFFLINE',
                anaLatencyMs: null,
                checkedAt: h.checkedAt,
                message: h.message,
                simulatedOutage: true,
            };
        }

        const effectiveAnaStatus =
            h.anaApiStatus === 'ONLINE' && !hasActiveRivers
                ? 'INSTABLE'
                : h.anaApiStatus;

        const noRecentReadings =
            effectiveAnaStatus === 'INSTABLE' && !hasActiveRivers;

        return {
            backendStatus: h.backendStatus,
            anaApiStatus: effectiveAnaStatus,
            anaLatencyMs: h.anaLatencyMs,
            checkedAt: h.checkedAt,
            message: noRecentReadings
                ? i18n.t('health.messages.anaNoRecentReadings', { ns: 'common' })
                : h.message,
            messageKey: noRecentReadings
                ? 'health.messages.anaNoRecentReadings'
                : undefined,
            simulatedOutage: false,
        };
    }

    const fallbackKey = anyBackendCallWorked
        ? 'health.messages.diagnosticUnavailable'
        : 'health.messages.backendUnreachable';

    return {
        backendStatus: anyBackendCallWorked ? 'ONLINE' : 'OFFLINE',
        anaApiStatus: hasActiveRivers ? 'ONLINE' : 'OFFLINE',
        anaLatencyMs: null,
        checkedAt: new Date().toISOString(),
        message: i18n.t(fallbackKey, { ns: 'common' }),
        messageKey: fallbackKey,
        simulatedOutage: false,
    };
}