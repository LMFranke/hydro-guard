import i18n from '../../i18n';
import type {
    AlertData,
    AlertLifecycleStatus,
    BackendAlertDTO,
    CreateAlertInput,
} from '../../types';
import { formatAlertIssuedAt } from '../../utils';

function resolveLifecycleStatus(dto: BackendAlertDTO): AlertLifecycleStatus {
    if (dto.lifecycleStatus) {
        return dto.lifecycleStatus;
    }
    if (!dto.active || dto.closedAt) {
        return 'CLOSED';
    }
    if (dto.expiresAt && new Date(dto.expiresAt).getTime() < Date.now()) {
        return 'EXPIRED';
    }
    return 'ACTIVE';
}

export function mapBackendAlertToUi(dto: BackendAlertDTO): AlertData {
    const parsedInstructions = dto.safetyGuidelines
        ? dto.safetyGuidelines
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
        : [];

    const hasValidCoords =
        typeof dto.latitude === 'number' &&
        typeof dto.longitude === 'number' &&
        !Number.isNaN(dto.latitude) &&
        !Number.isNaN(dto.longitude);

    const updatedIso = dto.updatedAt ?? dto.createdAt;

    return {
        id: dto.id,
        title: dto.title,
        severity: dto.severity,
        region: dto.region,
        description: dto.description,
        instructions:
            parsedInstructions.length > 0
                ? parsedInstructions
                : [i18n.t('defaults.alertInstruction', { ns: 'common' })],
        source:
            dto.source?.trim() || i18n.t('defaults.civilDefense', { ns: 'common' }),
        issuedAt: formatAlertIssuedAt(dto.createdAt),
        updatedAt: formatAlertIssuedAt(updatedIso),
        expiresAt: dto.expiresAt ? formatAlertIssuedAt(dto.expiresAt) : null,
        closedAt: dto.closedAt ? formatAlertIssuedAt(dto.closedAt) : null,
        createdAtIso: dto.createdAt,
        updatedAtIso: updatedIso,
        expiresAtIso: dto.expiresAt ?? null,
        closedAtIso: dto.closedAt ?? null,
        lifecycleStatus: resolveLifecycleStatus(dto),
        coordinates: hasValidCoords ? [dto.latitude!, dto.longitude!] : null,
    };
}

export function mapCreateAlertInputToPayload(input: CreateAlertInput) {
    const cleanInstructions = input.instructions
        .map((line) => line.trim())
        .filter(Boolean);

    return {
        title: input.title.trim(),
        severity: input.severity,
        region: input.region.trim(),
        description: input.description.trim(),
        safetyGuidelines:
            cleanInstructions.length > 0
                ? cleanInstructions.join('\n')
                : i18n.t('defaults.alertInstruction', { ns: 'common' }),
        source: input.source?.trim() || undefined,
        validityHours: input.validityHours ?? 12,
        latitude: input.coordinates ? input.coordinates[0] : undefined,
        longitude: input.coordinates ? input.coordinates[1] : undefined,
    };
}