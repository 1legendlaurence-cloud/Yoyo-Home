import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Plus, Store } from 'lucide-react';
import type { Lang } from '../../yoyo';
import { EATS_COPY, formatEatsCopy } from '../dictionary';
import { db } from '../firebase';
import { formatFcfa, normalizeCameroonPhone } from '../format';
import {
  deleteSampleRestaurant,
  SAMPLE_INDUSTRY_ID,
  SAMPLE_RESTAURANT_ID,
  seedSampleRestaurant,
} from '../seed';
import { BusinessApplicationsAdmin } from '../../components/BusinessApplicationsAdmin';
import type { RestaurantDoc } from '../types';
import { EatsButton, EatsCard, EatsChip, EatsSkeleton } from './BaseUi';

interface EatsAdminRestaurantsProps {
  lang: Lang;
  user: User;
  onOpenDashboard?: (restaurant: RestaurantDoc) => void;
  onNotify?: (msg: string) => void;
}

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function EatsAdminRestaurants({
  lang,
  user,
  onOpenDashboard,
  onNotify,
}: EatsAdminRestaurantsProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';

  const [restaurants, setRestaurants] = useState<RestaurantDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [mtnMomo, setMtnMomo] = useState('');
  const [orangeMoney, setOrangeMoney] = useState('');
  const [deliveryMinutes, setDeliveryMinutes] = useState('35');
  const [deliveryFee, setDeliveryFee] = useState('0');
  const [isOpen, setIsOpen] = useState(true);
  const [ownerPin, setOwnerPin] = useState('');

  const [saving, setSaving] = useState(false);
  const [samplePhone, setSamplePhone] = useState('690000000');
  const [samplePin, setSamplePin] = useState('1234');
  const [sampleBusy, setSampleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const copy = isFr
    ? {
        heading: 'Restaurants',
        addBtn: 'Ajouter un restaurant',
        cancel: 'Annuler',
        saveBtn: 'Enregistrer le restaurant',
        nameLabel: 'Nom du restaurant',
        whatsappLabel: 'WhatsApp (facultatif)',
        mtnLabel: 'MTN MoMo (facultatif)',
        orangeLabel: 'Orange Money (facultatif)',
        timeLabel: 'Temps de livraison (minutes)',
        feeLabel: 'Frais de livraison (FCFA)',
        pinLabel: 'Code PIN du propriétaire (4 chiffres, facultatif)',
        pinHint: 'Crée directement la connexion par code PIN pour ce numéro.',
        openNow: 'Ouvert maintenant',
        closedNow: 'Fermé maintenant',
        toggleOpen: 'Ouvrir',
        toggleClose: 'Fermer',
        empty: 'Aucun restaurant pour le moment. Ajoutez le premier ici.',
        savedOk: 'Restaurant ajouté.',
        savedWithPin: 'Restaurant ajouté et compte PIN propriétaire créé.',
        savedNoPinSecret:
          'Restaurant ajouté, mais PIN_SECRET n’est pas encore défini dans Secrets pour créer le code PIN.',
        ownerExists:
          'Restaurant ajouté, mais un compte existe déjà pour ce numéro.',
        badName: 'Entrez un nom d’au moins 2 caractères.',
        badPin: 'Le code PIN doit contenir exactement 4 chiffres.',
        alreadySlug: 'Un restaurant avec ce nom existe déjà.',
      }
    : {
        heading: 'Restaurants',
        addBtn: 'Add restaurant',
        cancel: 'Cancel',
        saveBtn: 'Save restaurant',
        nameLabel: 'Restaurant name',
        whatsappLabel: 'WhatsApp (optional)',
        mtnLabel: 'MTN MoMo (optional)',
        orangeLabel: 'Orange Money (optional)',
        timeLabel: 'Delivery time (minutes)',
        feeLabel: 'Delivery fee (FCFA)',
        pinLabel: 'Owner PIN (4 digits, optional)',
        pinHint: 'Creates PIN sign-in right away using the restaurant phone number.',
        openNow: 'Open now',
        closedNow: 'Closed now',
        toggleOpen: 'Open',
        toggleClose: 'Close',
        empty: 'No restaurants yet. Add your first one right here.',
        savedOk: 'Restaurant added.',
        savedWithPin: 'Restaurant added and owner PIN account created.',
        savedNoPinSecret:
          'Restaurant added, but PIN_SECRET is not set in Secrets yet so the PIN account was skipped.',
        ownerExists:
          'Restaurant added, and a PIN account already exists for that phone number.',
        badName: 'Enter a name with at least 2 characters.',
        badPin: 'Owner PIN must be exactly 4 digits.',
        alreadySlug: 'A restaurant with this name already exists.',
      };

  const loadRestaurants = async () => {
    try {
      const snap = await getDocs(query(collection(db, 'restaurants'), limit(50)));
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<RestaurantDoc, 'id'>),
      }));
      rows.sort((a, b) => a.name.localeCompare(b.name));
      setRestaurants(rows);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRestaurants();
  }, []);

  const handleToggleOpen = async (rest: RestaurantDoc) => {
    try {
      await updateDoc(doc(db, 'restaurants', rest.id), {
        isOpen: !rest.isOpen,
        updatedAt: serverTimestamp(),
      });
      setRestaurants((prev) =>
        prev.map((item) => (item.id === rest.id ? { ...item, isOpen: !item.isOpen } : item))
      );
    } catch {
      setErrorMsg(dict.error_generic);
    }
  };

  const hasSample = restaurants.some((r) => r.id === SAMPLE_RESTAURANT_ID);

  const handleSeedSample = async () => {
    if (sampleBusy) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const normalized = normalizeCameroonPhone(samplePhone);
    if (!normalized) {
      setErrorMsg(dict.checkout_phone_error);
      return;
    }
    if (!/^\d{4}$/.test(samplePin)) {
      setErrorMsg(copy.badPin);
      return;
    }

    setSampleBusy(true);
    try {
      await seedSampleRestaurant();
      await updateDoc(doc(db, 'restaurants', SAMPLE_RESTAURANT_ID), {
        phone: normalized,
        whatsapp: normalized,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'restaurants', SAMPLE_RESTAURANT_ID, 'members', user.uid), {
        userId: user.uid,
        restaurantId: SAMPLE_RESTAURANT_ID,
        role: 'owner',
        createdAt: serverTimestamp(),
      });

      const idToken = await user.getIdToken();
      const resp = await fetch('/api/owner-auth/admin-create-owner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ phone: normalized, pin: samplePin }),
      });

      const payload = (await resp.json().catch(() => ({}))) as {
        uid?: string;
        error?: string;
      };

      if (resp.ok && payload.uid) {
        await setDoc(doc(db, 'restaurants', SAMPLE_RESTAURANT_ID, 'members', payload.uid), {
          userId: payload.uid,
          restaurantId: SAMPLE_RESTAURANT_ID,
          role: 'owner',
          createdAt: serverTimestamp(),
        });
        setSuccessMsg(
          isFr
            ? `Restaurant test créé avec 6 plats. Connexion PIN : ${samplePhone} / ${samplePin}`
            : `Sample Restaurant created with 6 dishes. PIN sign-in: ${samplePhone} / ${samplePin}`
        );
      } else if (resp.status === 503 && payload.error === 'pin_secret_missing') {
        setSuccessMsg(copy.savedNoPinSecret);
      } else if (resp.status === 409 && payload.error === 'owner_exists') {
        setSuccessMsg(
          isFr
            ? `Restaurant test créé avec 6 plats (ce numéro a déjà un compte PIN).`
            : `Sample Restaurant created with 6 dishes (this phone already has a PIN account).`
        );
      } else {
        setSuccessMsg(
          isFr
            ? 'Restaurant test créé avec 6 plats.'
            : 'Sample Restaurant created with 6 dishes.'
        );
      }

      await loadRestaurants();
    } catch {
      setErrorMsg(dict.error_generic);
    } finally {
      setSampleBusy(false);
    }
  };

  const handleDeleteSample = async () => {
    if (sampleBusy) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSampleBusy(true);
    try {
      await deleteSampleRestaurant();
      setSuccessMsg(
        isFr ? 'Restaurant test supprimé.' : 'Sample Restaurant deleted.'
      );
      await loadRestaurants();
    } catch {
      setErrorMsg(dict.error_generic);
    } finally {
      setSampleBusy(false);
    }
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setWhatsapp('');
    setMtnMomo('');
    setOrangeMoney('');
    setDeliveryMinutes('35');
    setDeliveryFee('0');
    setIsOpen(true);
    setOwnerPin('');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setErrorMsg(copy.badName);
      return;
    }

    const normalizedPhone = normalizeCameroonPhone(phone);
    if (!normalizedPhone) {
      setErrorMsg(dict.checkout_phone_error);
      return;
    }

    const normalizedWhatsapp = whatsapp.trim()
      ? normalizeCameroonPhone(whatsapp)
      : normalizedPhone;
    if (!normalizedWhatsapp) {
      setErrorMsg(dict.checkout_phone_error);
      return;
    }

    const normalizedMtn = mtnMomo.trim() ? normalizeCameroonPhone(mtnMomo) : '';
    if (mtnMomo.trim() && !normalizedMtn) {
      setErrorMsg(dict.checkout_phone_error);
      return;
    }

    const normalizedOrange = orangeMoney.trim() ? normalizeCameroonPhone(orangeMoney) : '';
    if (orangeMoney.trim() && !normalizedOrange) {
      setErrorMsg(dict.checkout_phone_error);
      return;
    }

    const cleanPin = ownerPin.trim();
    if (cleanPin && !/^\d{4}$/.test(cleanPin)) {
      setErrorMsg(copy.badPin);
      return;
    }

    const slug = toSlug(cleanName);
    if (slug.length < 2) {
      setErrorMsg(copy.badName);
      return;
    }

    const minutesNum = Math.min(240, Math.max(5, Math.round(Number(deliveryMinutes) || 35)));
    const feeNum = Math.min(50000, Math.max(0, Math.round(Number(deliveryFee) || 0)));

    setSaving(true);
    try {
      // Ensure industry document exists before creating the first restaurant
      const industryRef = doc(db, 'industries', SAMPLE_INDUSTRY_ID);
      const industrySnap = await getDoc(industryRef);
      if (!industrySnap.exists()) {
        await setDoc(industryRef, {
          name: 'Food and Beverage',
          vendorLabel: 'Restaurant',
          productLabel: 'Dish',
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const restRef = doc(db, 'restaurants', slug);
      const existingSnap = await getDoc(restRef);
      if (existingSnap.exists()) {
        setErrorMsg(copy.alreadySlug);
        return;
      }

      await setDoc(restRef, {
        name: cleanName.slice(0, 100),
        slug,
        phone: normalizedPhone,
        whatsapp: normalizedWhatsapp,
        mtnMomoNumber: normalizedMtn || '',
        orangeMoneyNumber: normalizedOrange || '',
        logoUrl: '',
        coverPhotoUrl: '',
        estimatedDeliveryMinutes: minutesNum,
        deliveryFee: feeNum,
        isOpen,
        isActive: true,
        industryId: SAMPLE_INDUSTRY_ID,
        isSample: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      let notice = copy.savedOk;

      if (cleanPin) {
        const idToken = await user.getIdToken();
        const resp = await fetch('/api/owner-auth/admin-create-owner', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ phone: normalizedPhone, pin: cleanPin }),
        });

        const payload = (await resp.json().catch(() => ({}))) as {
          uid?: string;
          error?: string;
        };

        if (resp.ok && payload.uid) {
          await setDoc(doc(db, 'restaurants', slug, 'members', payload.uid), {
            userId: payload.uid,
            restaurantId: slug,
            role: 'owner',
            createdAt: serverTimestamp(),
          });
          notice = copy.savedWithPin;
        } else if (resp.status === 503 && payload.error === 'pin_secret_missing') {
          notice = copy.savedNoPinSecret;
        } else if (resp.status === 409 && payload.error === 'owner_exists') {
          notice = copy.ownerExists;
        }
      }

      resetForm();
      setShowForm(false);
      setSuccessMsg(notice);
      await loadRestaurants();
    } catch {
      setErrorMsg(dict.error_generic);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="eats-admin-section" aria-label={copy.heading}>
      <div className="eats-admin-header">
        <p className="eats-menu-category-title">{copy.heading}</p>
        <button
          type="button"
          className="eats-admin-toggle-btn"
          onClick={() => {
            setErrorMsg(null);
            setSuccessMsg(null);
            setShowForm((prev) => !prev);
          }}
        >
          <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
          <span>{showForm ? copy.cancel : copy.addBtn}</span>
        </button>
      </div>

      {successMsg && (
        <EatsCard variant="lime" className="eats-owner-notice">
          <p className="eats-menu-closed-text">{successMsg}</p>
        </EatsCard>
      )}

      {showForm && (
        <form className="eats-checkout-form" onSubmit={handleSubmit} noValidate>
          <EatsCard variant="sand" className="eats-checkout-card">
            <div className="eats-field">
              <label htmlFor="admin-rest-name" className="eats-field-label">
                {copy.nameLabel}
              </label>
              <input
                id="admin-rest-name"
                type="text"
                className="eats-input"
                value={name}
                disabled={saving}
                maxLength={100}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="eats-field">
              <label htmlFor="admin-rest-phone" className="eats-field-label">
                {dict.checkout_phone}
              </label>
              <input
                id="admin-rest-phone"
                type="tel"
                inputMode="tel"
                className="eats-input"
                placeholder="6XX XXX XXX"
                value={phone}
                disabled={saving}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="eats-field">
              <label htmlFor="admin-rest-wa" className="eats-field-label">
                {copy.whatsappLabel}
              </label>
              <input
                id="admin-rest-wa"
                type="tel"
                inputMode="tel"
                className="eats-input"
                placeholder="6XX XXX XXX"
                value={whatsapp}
                disabled={saving}
                onChange={(e) => setWhatsapp(e.target.value)}
              />
            </div>

            <div className="eats-field">
              <label htmlFor="admin-rest-mtn" className="eats-field-label">
                {copy.mtnLabel}
              </label>
              <input
                id="admin-rest-mtn"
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
              <label htmlFor="admin-rest-orange" className="eats-field-label">
                {copy.orangeLabel}
              </label>
              <input
                id="admin-rest-orange"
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
                <label htmlFor="admin-rest-time" className="eats-field-label">
                  {copy.timeLabel}
                </label>
                <input
                  id="admin-rest-time"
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
                <label htmlFor="admin-rest-fee" className="eats-field-label">
                  {copy.feeLabel}
                </label>
                <input
                  id="admin-rest-fee"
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

            <div className="eats-field">
              <label htmlFor="admin-rest-pin" className="eats-field-label">
                {copy.pinLabel}
              </label>
              <input
                id="admin-rest-pin"
                type="tel"
                inputMode="numeric"
                maxLength={4}
                className="eats-input"
                placeholder="1234"
                value={ownerPin}
                disabled={saving}
                onChange={(e) => setOwnerPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
              <p className="eats-owner-forgot">{copy.pinHint}</p>
            </div>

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

            {errorMsg && (
              <p className="eats-field-error" role="alert">
                {errorMsg}
              </p>
            )}

            {saving ? (
              <EatsSkeleton height="56px" width="100%" className="eats-checkout-btn-skeleton" />
            ) : (
              <EatsButton type="submit" variant="primary" fullWidth>
                {copy.saveBtn}
              </EatsButton>
            )}
          </EatsCard>
        </form>
      )}

      {loading && (
        <EatsCard variant="sand" className="eats-checkout-card" aria-busy="true">
          <EatsSkeleton height="24px" width="55%" />
          <EatsSkeleton height="18px" width="80%" />
        </EatsCard>
      )}

      {!loading && !hasSample && !showForm && (
        <EatsCard variant="lime" className="eats-checkout-card">
          <p className="eats-dish-name">
            {isFr ? 'Restaurant test (1 clic)' : 'Sample Restaurant (1 tap)'}
          </p>
          <p className="eats-menu-closed-text">
            {isFr
              ? 'Crée Sample Restaurant avec 2 catégories, 6 plats et un compte PIN lié à votre compte.'
              : 'Creates Sample Restaurant with 2 categories, 6 dishes, and a PIN sign-in linked to your account.'}
          </p>
          <div className="eats-admin-two-col">
            <div className="eats-field">
              <label htmlFor="sample-phone" className="eats-field-label">
                {dict.checkout_phone}
              </label>
              <input
                id="sample-phone"
                type="tel"
                inputMode="tel"
                className="eats-input"
                value={samplePhone}
                disabled={sampleBusy}
                onChange={(e) => setSamplePhone(e.target.value)}
              />
            </div>
            <div className="eats-field">
              <label htmlFor="sample-pin" className="eats-field-label">
                PIN
              </label>
              <input
                id="sample-pin"
                type="tel"
                inputMode="numeric"
                maxLength={4}
                className="eats-input"
                value={samplePin}
                disabled={sampleBusy}
                onChange={(e) => setSamplePin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
            </div>
          </div>
          <EatsButton
            variant="deep-green"
            fullWidth
            disabled={sampleBusy}
            onClick={() => void handleSeedSample()}
          >
            {isFr ? 'Créer Sample Restaurant + PIN' : 'Create Sample Restaurant + PIN'}
          </EatsButton>
        </EatsCard>
      )}

      {!loading && restaurants.length === 0 && !showForm && (
        <EatsCard variant="sand" className="eats-checkout-card">
          <p className="eats-home-empty-text">{copy.empty}</p>
        </EatsCard>
      )}

      {!loading && restaurants.length > 0 && (
        <div className="eats-admin-list">
          {restaurants.map((rest) => (
            <EatsCard key={rest.id} variant="sand" className="eats-admin-rest-card">
              <div className="eats-owner-rest-row">
                <span className="eats-owner-rest-icon" aria-hidden="true">
                  <Store size={20} strokeWidth={2.4} />
                </span>
                <div className="eats-admin-rest-info">
                  <span className="eats-dish-name">{rest.name}</span>
                  <span className="eats-home-card-time">
                    {formatEatsCopy('home_delivery_time', lang, {
                      minutes: rest.estimatedDeliveryMinutes,
                    })}{' '}
                    · {formatFcfa(rest.deliveryFee)}
                  </span>
                </div>
                <EatsChip variant={rest.isOpen ? 'lime' : 'muted'}>
                  {rest.isOpen ? dict.home_open : dict.home_closed}
                </EatsChip>
              </div>
              <div className="eats-admin-card-actions">
                {onOpenDashboard && (
                  <button
                    type="button"
                    className="eats-admin-open-btn"
                    onClick={() => onOpenDashboard(rest)}
                  >
                    {isFr ? 'Tableau de bord' : 'Open dashboard'}
                  </button>
                )}
                <button
                  type="button"
                  className="eats-copy-btn"
                  onClick={() => void handleToggleOpen(rest)}
                >
                  {rest.isOpen ? copy.toggleClose : copy.toggleOpen}
                </button>
                {rest.id === SAMPLE_RESTAURANT_ID && (
                  <button
                    type="button"
                    className="eats-copy-btn"
                    disabled={sampleBusy}
                    onClick={() => void handleDeleteSample()}
                  >
                    {isFr ? 'Supprimer test' : 'Delete sample'}
                  </button>
                )}
              </div>
            </EatsCard>
          ))}
        </div>
      )}

      <BusinessApplicationsAdmin lang={lang} onNotify={onNotify} />
    </section>
  );
}
