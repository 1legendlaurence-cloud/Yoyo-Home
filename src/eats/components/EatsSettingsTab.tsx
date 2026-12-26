import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Upload, ArrowLeft } from 'lucide-react';
import type { Lang } from '../../yoyo';
import { EATS_COPY } from '../dictionary';
import { db } from '../firebase';
import { normalizeCameroonPhone } from '../format';
import { PhotoUploadError, uploadResizedWebpPhoto } from '../photoUpload';
import type { RestaurantDoc } from '../types';
import { EatsButton, EatsCard } from './BaseUi';

interface EatsSettingsTabProps {
  lang: Lang;
  restaurant: RestaurantDoc;
  onUpdated: (next: RestaurantDoc) => void;
  onNotify: (msg: string) => void;
  onBack?: () => void;
  onSaved?: () => void;
}

function toLocalDisplay(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  return clean.startsWith('237') ? clean.slice(3) : clean;
}

export function EatsSettingsTab({
  lang,
  restaurant,
  onUpdated,
  onNotify,
  onBack,
  onSaved,
}: EatsSettingsTabProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';

  const [name, setName] = useState(restaurant.name);
  const [coverPhotoUrl, setCoverPhotoUrl] = useState(restaurant.coverPhotoUrl || '');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [phone, setPhone] = useState(() => toLocalDisplay(restaurant.phone));
  const [whatsapp, setWhatsapp] = useState(() => toLocalDisplay(restaurant.whatsapp));
  const [mtnMomo, setMtnMomo] = useState(() => toLocalDisplay(restaurant.mtnMomoNumber));
  const [orangeMoney, setOrangeMoney] = useState(() =>
    toLocalDisplay(restaurant.orangeMoneyNumber)
  );
  const [deliveryMinutes, setDeliveryMinutes] = useState(
    String(restaurant.estimatedDeliveryMinutes)
  );
  const [deliveryFee, setDeliveryFee] = useState(String(restaurant.deliveryFee));
  const [isOpen, setIsOpen] = useState(restaurant.isOpen);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsOpen(restaurant.isOpen);
  }, [restaurant.isOpen]);

  useEffect(() => {
    setName(restaurant.name);
  }, [restaurant.name]);

  useEffect(() => {
    setCoverPhotoUrl(restaurant.coverPhotoUrl || '');
  }, [restaurant.coverPhotoUrl]);

  const copy = isFr
    ? {
        title: 'Paramètres',
        nameLabel: 'Nom du restaurant',
        badName: 'Entrez un nom d’au moins 2 caractères.',
        coverLabel: 'Image de couverture du restaurant',
        coverUpload: 'Choisir une image',
        coverUploading: 'Envoi…',
        coverHint: 'Max 5 Mo · affichée sur la page d’accueil',
        coverOr: 'ou',
        coverUrlLabel: 'Ou lien d’image (https://)',
        coverBadUrl: 'Le lien d’image doit commencer par https:// ou /.',
        coverFailed: 'Impossible d’envoyer l’image. Réessayez.',
        phoneLabel: 'Téléphone du restaurant',
        waLabel: 'Numéro WhatsApp',
        mtnLabel: 'MTN MoMo (facultatif)',
        orangeLabel: 'Orange Money (facultatif)',
        timeLabel: 'Temps de livraison (minutes)',
        feeLabel: 'Frais de livraison (FCFA)',
        openNow: 'Restaurant ouvert',
        closedNow: 'Restaurant fermé',
        save: 'Enregistrer',
        saving: 'Enregistrement…',
        backToOrders: 'Retour aux commandes',
        saved: 'Paramètres mis à jour.',
      }
    : {
        title: 'Settings',
        nameLabel: 'Restaurant name',
        badName: 'Enter a name with at least 2 characters.',
        coverLabel: 'Restaurant thumbnail',
        coverUpload: 'Choose photo',
        coverUploading: 'Uploading…',
        coverHint: 'Max 5 MB · shown on the Eats home screen',
        coverOr: 'or',
        coverUrlLabel: 'Or image link (https://)',
        coverBadUrl: 'Image link must start with https:// or /.',
        coverFailed: 'Could not upload photo. Please try again.',
        phoneLabel: 'Restaurant phone',
        waLabel: 'WhatsApp number',
        mtnLabel: 'MTN MoMo (optional)',
        orangeLabel: 'Orange Money (optional)',
        timeLabel: 'Delivery time (minutes)',
        feeLabel: 'Delivery fee (FCFA)',
        openNow: 'Restaurant open',
        closedNow: 'Restaurant closed',
        save: 'Save settings',
        saving: 'Saving…',
        backToOrders: 'Back to orders',
        saved: 'Settings saved.',
      };

  const handleCoverSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setCoverError(null);
    setUploadingCover(true);
    try {
      const url = await uploadResizedWebpPhoto(
        file,
        `restaurants/${restaurant.id}/cover-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`,
        lang
      );
      setCoverPhotoUrl(url);
    } catch (err) {
      setCoverError(
        err instanceof PhotoUploadError ? err.userMessage : copy.coverFailed
      );
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || uploadingCover) return;
    setErrorMsg(null);

    const cleanName = name.trim().slice(0, 100);
    if (cleanName.length < 2) {
      setErrorMsg(copy.badName);
      return;
    }

    const cleanCoverUrl = coverPhotoUrl.trim();
    if (
      cleanCoverUrl &&
      (cleanCoverUrl.length > 500 ||
        (!cleanCoverUrl.startsWith('https://') && !cleanCoverUrl.startsWith('/')))
    ) {
      setErrorMsg(copy.coverBadUrl);
      return;
    }

    const normalizedPhone = normalizeCameroonPhone(phone);
    const normalizedWa = normalizeCameroonPhone(whatsapp);
    const normalizedMtn = mtnMomo.trim() ? normalizeCameroonPhone(mtnMomo) : '';
    const normalizedOrange = orangeMoney.trim() ? normalizeCameroonPhone(orangeMoney) : '';

    if (
      !normalizedPhone ||
      !normalizedWa ||
      (mtnMomo.trim() && !normalizedMtn) ||
      (orangeMoney.trim() && !normalizedOrange)
    ) {
      setErrorMsg(dict.checkout_phone_error);
      return;
    }

    const safeMinutes = Math.min(240, Math.max(5, Math.round(Number(deliveryMinutes) || 35)));
    const safeFee = Math.min(50000, Math.max(0, Math.round(Number(deliveryFee) || 0)));

    setSaving(true);
    try {
      await updateDoc(doc(db, 'restaurants', restaurant.id), {
        name: cleanName,
        coverPhotoUrl: cleanCoverUrl,
        phone: normalizedPhone,
        whatsapp: normalizedWa,
        mtnMomoNumber: normalizedMtn || '',
        orangeMoneyNumber: normalizedOrange || '',
        estimatedDeliveryMinutes: safeMinutes,
        deliveryFee: safeFee,
        isOpen,
        updatedAt: serverTimestamp(),
      });

      onUpdated({
        ...restaurant,
        name: cleanName,
        coverPhotoUrl: cleanCoverUrl,
        phone: normalizedPhone,
        whatsapp: normalizedWa,
        mtnMomoNumber: normalizedMtn || '',
        orangeMoneyNumber: normalizedOrange || '',
        estimatedDeliveryMinutes: safeMinutes,
        deliveryFee: safeFee,
        isOpen,
      });
      onNotify(copy.saved);
      onSaved?.();
    } catch {
      setErrorMsg(dict.error_generic);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="eats-mtab">
      <div className="eats-admin-header">
        <p className="eats-menu-category-title">{copy.title}</p>
        {onBack && (
          <button
            type="button"
            className="eats-admin-toggle-btn"
            onClick={onBack}
          >
            <ArrowLeft size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>{copy.backToOrders}</span>
          </button>
        )}
      </div>

      <form className="eats-checkout-form" onSubmit={handleSave} noValidate>
        <EatsCard variant="sand" className="eats-checkout-card">
          <button
            type="button"
            className={`eats-payment-option ${isOpen ? 'is-selected' : ''}`}
            disabled={saving}
            onClick={() => setIsOpen((prev) => !prev)}
          >
            <span className="eats-payment-dot" aria-hidden="true" />
            <span className="eats-payment-label">
              {isOpen ? copy.openNow : copy.closedNow}
            </span>
          </button>

          <div className="eats-field">
            <label htmlFor="set-name" className="eats-field-label">
              {copy.nameLabel}
            </label>
            <input
              id="set-name"
              type="text"
              className="eats-input"
              maxLength={100}
              value={name}
              disabled={saving}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="eats-field">
            <span className="eats-field-label">{copy.coverLabel}</span>
            {coverPhotoUrl && (
              <img src={coverPhotoUrl} alt="" className="eats-mtab-preview-img" />
            )}
            <label className="dish-upload-box">
              <Upload size={18} strokeWidth={2} aria-hidden="true" />
              <span>{uploadingCover ? copy.coverUploading : copy.coverUpload}</span>
              <input
                type="file"
                accept="image/*"
                className="eats-sr-only-field"
                disabled={saving || uploadingCover}
                onChange={(e) => void handleCoverSelect(e)}
              />
            </label>
            <span className="dish-hint">{copy.coverHint}</span>
            {coverError && (
              <p className="dish-error" role="alert">
                {coverError}
              </p>
            )}
            <div className="dish-or-divider" aria-hidden="true">
              <span className="dish-or-text">{copy.coverOr}</span>
            </div>
            <label htmlFor="set-cover-url" className="eats-field-label">
              {copy.coverUrlLabel}
            </label>
            <input
              id="set-cover-url"
              type="url"
              className="eats-input"
              placeholder="https://"
              value={coverPhotoUrl}
              disabled={saving}
              onChange={(e) => setCoverPhotoUrl(e.target.value)}
            />
          </div>

          <div className="eats-field">
            <label htmlFor="set-phone" className="eats-field-label">
              {copy.phoneLabel}
            </label>
            <input
              id="set-phone"
              type="tel"
              inputMode="tel"
              className="eats-input"
              value={phone}
              disabled={saving}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="eats-field">
            <label htmlFor="set-wa" className="eats-field-label">
              {copy.waLabel}
            </label>
            <input
              id="set-wa"
              type="tel"
              inputMode="tel"
              className="eats-input"
              value={whatsapp}
              disabled={saving}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
          </div>

          <div className="eats-field">
            <label htmlFor="set-mtn" className="eats-field-label">
              {copy.mtnLabel}
            </label>
            <input
              id="set-mtn"
              type="tel"
              inputMode="tel"
              className="eats-input"
              placeholder="6XX XXX XXX"
              value={mtnMomo}
              disabled={saving}
              onChange={(e) => setMtnMomo(e.target.value)}
            />
          </div>

          <div className="eats-field">
            <label htmlFor="set-orange" className="eats-field-label">
              {copy.orangeLabel}
            </label>
            <input
              id="set-orange"
              type="tel"
              inputMode="tel"
              className="eats-input"
              placeholder="6XX XXX XXX"
              value={orangeMoney}
              disabled={saving}
              onChange={(e) => setOrangeMoney(e.target.value)}
            />
          </div>

          <div className="eats-admin-two-col">
            <div className="eats-field">
              <label htmlFor="set-time" className="eats-field-label">
                {copy.timeLabel}
              </label>
              <input
                id="set-time"
                type="number"
                min={5}
                max={240}
                className="eats-input"
                value={deliveryMinutes}
                disabled={saving}
                onChange={(e) => setDeliveryMinutes(e.target.value)}
              />
            </div>

            <div className="eats-field">
              <label htmlFor="set-fee" className="eats-field-label">
                {copy.feeLabel}
              </label>
              <input
                id="set-fee"
                type="number"
                min={0}
                max={50000}
                className="eats-input"
                value={deliveryFee}
                disabled={saving}
                onChange={(e) => setDeliveryFee(e.target.value)}
              />
            </div>
          </div>

          {errorMsg && (
            <p className="eats-field-error" role="alert">
              {errorMsg}
            </p>
          )}

          <EatsButton type="submit" variant="primary" fullWidth disabled={saving || uploadingCover}>
            {saving ? copy.saving : copy.save}
          </EatsButton>
        </EatsCard>
      </form>
    </div>
  );
}
