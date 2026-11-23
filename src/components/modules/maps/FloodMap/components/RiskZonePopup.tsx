import { useTranslation } from 'react-i18next';
import { Edit2, Trash2 } from 'lucide-react';
import type { RiskLevel, RiskZone } from '../../../../../types';
import { getRiskLevelLabel, getRiskZoneColor } from '../../../../../utils';
import { Badge, Button, type BadgeVariant } from '../../../../ui';

interface RiskZonePopupProps {
    zone: RiskZone;
    isCoordinator: boolean;
    onEdit: (zone: RiskZone) => void;
    onDelete: (id: string) => void;
}

const RISK_BADGE_VARIANT: Record<RiskLevel, BadgeVariant> = {
    HIGH: 'critical',
    MEDIUM: 'warning',
    LOW: 'watch',
};

export function RiskZonePopup({
                                  zone,
                                  isCoordinator,
                                  onEdit,
                                  onDelete,
                              }: RiskZonePopupProps) {
    const { t } = useTranslation(['maps', 'common']);
    const zoneColor = getRiskZoneColor(zone.level, zone.zoneType);

    return (
        <div className="hg-map-popup">
            <strong style={{ color: zoneColor }}>{zone.name}</strong>
            <div>
                <Badge variant={RISK_BADGE_VARIANT[zone.level]}>
                    {t('maps:riskZonePopup.riskBadge', {
                        level: getRiskLevelLabel(zone.level),
                    })}
                </Badge>
            </div>
            <p>{zone.description}</p>

            {isCoordinator && (
                <div className="hg-popup-actions">
                    <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Edit2 size={12} />}
                        onClick={() => onEdit(zone)}
                    >
                        {t('maps:riskZonePopup.edit')}
                    </Button>
                    <Button
                        variant="danger-soft"
                        size="sm"
                        leftIcon={<Trash2 size={12} />}
                        onClick={() => onDelete(zone.id)}
                    >
                        {t('maps:riskZonePopup.delete')}
                    </Button>
                </div>
            )}
        </div>
    );
}