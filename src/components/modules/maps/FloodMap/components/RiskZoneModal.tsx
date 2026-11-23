import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type {
    MapLayer,
    RiskLevel,
    RiskZone,
    RiskZoneInput,
} from '../../../../../types';
import { Button, Modal } from '../../../../ui';

interface RiskZoneModalProps {
    isOpen: boolean;
    editingZone: RiskZone | null;
    defaultCoordinates: [number, number];
    defaultLayer: MapLayer;
    onClose: () => void;
    onSubmitZone: (payload: RiskZoneInput, editingId: string | null) => Promise<void>;
}

interface RiskZoneFormProps {
    editingZone: RiskZone | null;
    defaultCoordinates: [number, number];
    defaultLayer: MapLayer;
    onSubmitZone: (payload: RiskZoneInput, editingId: string | null) => Promise<void>;
}

function RiskZoneForm({
                          editingZone,
                          defaultCoordinates,
                          defaultLayer,
                          onSubmitZone,
                      }: RiskZoneFormProps) {
    const { t } = useTranslation('maps');
    const [name, setName] = useState(editingZone?.name ?? '');
    const [zoneType, setZoneType] = useState<MapLayer>(
        editingZone?.zoneType ?? defaultLayer
    );
    const [level, setLevel] = useState<RiskLevel>(editingZone?.level ?? 'MEDIUM');
    const [latitude, setLatitude] = useState<string>(
        String(editingZone?.coordinates[0] ?? defaultCoordinates[0])
    );
    const [longitude, setLongitude] = useState<string>(
        String(editingZone?.coordinates[1] ?? defaultCoordinates[1])
    );
    const [radius, setRadius] = useState<string>(
        String(editingZone?.radius ?? 100)
    );
    const [description, setDescription] = useState(
        editingZone?.description ?? ''
    );
    const [isSaving, setIsSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setFormError(null);
        setIsSaving(true);

        try {
            await onSubmitZone(
                {
                    name,
                    zoneType,
                    level,
                    coordinates: [parseFloat(latitude), parseFloat(longitude)],
                    radius: parseInt(radius, 10),
                    description,
                },
                editingZone?.id ?? null
            );
        } catch {
            setFormError(t('riskZoneModal.saveError'));
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="hg-form">
            {formError && <div className="hg-alert-banner error">{formError}</div>}

            <div className="hg-form-group">
                <label htmlFor="zone-name">{t('riskZoneModal.nameLabel')}</label>
                <input
                    id="zone-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('riskZoneModal.namePlaceholder')}
                    required
                />
            </div>

            <div className="hg-form-row-2">
                <div className="hg-form-group">
                    <label htmlFor="zone-type">{t('riskZoneModal.typeLabel')}</label>
                    <select
                        id="zone-type"
                        value={zoneType}
                        onChange={(e) => setZoneType(e.target.value as MapLayer)}
                    >
                        <option value="FLOOD">{t('riskZoneModal.typeFlood')}</option>
                        <option value="LANDSLIDE">
                            {t('riskZoneModal.typeLandslide')}
                        </option>
                    </select>
                </div>

                <div className="hg-form-group">
                    <label htmlFor="zone-level">{t('riskZoneModal.levelLabel')}</label>
                    <select
                        id="zone-level"
                        value={level}
                        onChange={(e) => setLevel(e.target.value as RiskLevel)}
                    >
                        <option value="LOW">{t('riskZoneModal.levelLow')}</option>
                        <option value="MEDIUM">{t('riskZoneModal.levelMedium')}</option>
                        <option value="HIGH">{t('riskZoneModal.levelHigh')}</option>
                    </select>
                </div>
            </div>

            <div className="hg-form-row-coords">
                <div className="hg-form-group">
                    <label htmlFor="zone-lat">{t('riskZoneModal.latLabel')}</label>
                    <input
                        id="zone-lat"
                        type="number"
                        step="any"
                        value={latitude}
                        onChange={(e) => setLatitude(e.target.value)}
                        required
                    />
                </div>

                <div className="hg-form-group">
                    <label htmlFor="zone-lng">{t('riskZoneModal.lngLabel')}</label>
                    <input
                        id="zone-lng"
                        type="number"
                        step="any"
                        value={longitude}
                        onChange={(e) => setLongitude(e.target.value)}
                        required
                    />
                </div>

                <div className="hg-form-group">
                    <label htmlFor="zone-radius">{t('riskZoneModal.radiusLabel')}</label>
                    <input
                        id="zone-radius"
                        type="number"
                        min="10"
                        max="5000"
                        value={radius}
                        onChange={(e) => setRadius(e.target.value)}
                        required
                    />
                </div>
            </div>

            <div className="hg-form-group">
                <label htmlFor="zone-desc">
                    {t('riskZoneModal.descriptionLabel')}
                </label>
                <textarea
                    id="zone-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder={t('riskZoneModal.descriptionPlaceholder')}
                    required
                />
            </div>

            <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={isSaving}
            >
                {isSaving
                    ? t('riskZoneModal.saving')
                    : editingZone
                        ? t('riskZoneModal.saveChanges')
                        : t('riskZoneModal.createZone')}
            </Button>
        </form>
    );
}

export function RiskZoneModal({
                                  isOpen,
                                  editingZone,
                                  defaultCoordinates,
                                  defaultLayer,
                                  onClose,
                                  onSubmitZone,
                              }: RiskZoneModalProps) {
    const { t } = useTranslation('maps');
    const formResetKey = `${editingZone?.id ?? 'new'}-${defaultCoordinates[0]}-${defaultCoordinates[1]}-${defaultLayer}`;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                editingZone
                    ? t('riskZoneModal.editTitle')
                    : t('riskZoneModal.addTitle')
            }
        >
            <RiskZoneForm
                key={formResetKey}
                editingZone={editingZone}
                defaultCoordinates={defaultCoordinates}
                defaultLayer={defaultLayer}
                onSubmitZone={onSubmitZone}
            />
        </Modal>
    );
}