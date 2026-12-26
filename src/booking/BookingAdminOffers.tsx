import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  EatsBottomPanel,
  EatsButton,
  EatsCard,
  EatsChip,
  EatsImagePlaceholder,
  EatsSkeleton,
} from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db, handleFirestoreError, OperationType } from '../eats/firebase';
import { formatFcfa } from '../eats/format';
import { PhotoUploadError, uploadResizedWebpPhoto } from '../eats/photoUpload';
import type { Lang } from '../yoyo';
import {
  BOOKING_LIMITS,
  type ActiveBookingServiceType,
  type BookingBusinessDoc,
  type BookingOfferDoc,
  type BookingOfferStatus,
} from './types';

interface BookingAdminOffersProps {
  lang: Lang;
  adminUid: string;
  onNotify: (msg: string) => void;
  allowedTypes?: ReadonlyArray<ActiveBookingServiceType>;
  hideHeader?: boolean;
}

interface OfferFormState {
  id: string | null;
  businessId: string;
  bookingType: ActiveBookingServiceType;
  status: BookingOfferStatus;
  title: string;
  description: string;
  includedText: string;
  priceFcfa: string;
  experienceYears: string;
  hoursPerDay: string;
  extraHourPriceFcfa: string;
  seats: string;
  depositFcfa: string;
  conditionsText: string;
  withDriver: boolean;
  photos: string[];
  photoUrlDraft: string;
}

const EMPTY_FORM: OfferFormState = {
  id: null,
  businessId: '',
  bookingType: 'birthday',
  status: 'approved',
  title: '',
  description: '',
  includedText: '',
  priceFcfa: '',
  experienceYears: '1',
  hoursPerDay: '10',
  extraHourPriceFcfa: '2000',
  seats: '5',
  depositFcfa: '0',
  conditionsText: '',
  withDriver: false,
  photos: [],
  photoUrlDraft: '',
};

export function BookingAdminOffers({
  lang,
  adminUid,
  onNotify,
  allowedTypes,
  hideHeader = false,
}: BookingAdminOffersProps) {
  const isFr = lang === 'fr';
  const commonDict = EATS_COPY[lang];

  const [loading, setLoading] = useState(true);
  const [offers, setOffers] = useState<BookingOfferDoc[]>([]);
  const [businesses, setBusinesses] = useState<BookingBusinessDoc[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState<OfferFormState>(EMPTY_FORM);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOffer, setConfirmDeleteOffer] = useState<BookingOfferDoc | null>(null);

  const labels = isFr
    ? {
        title: 'Offres',
        subtitle: 'Créez et gérez vos packs anniversaire, chauffeurs et voitures.',
        add: 'Nouvelle offre',
        edit: 'Modifier l’offre',
        empty: 'Aucune offre pour le moment.',
        noBiz: 'Ajoutez d’abord une entreprise dans l’onglet Paramètres.',
        business: 'Entreprise',
        serviceType: 'Type de service',
        typeBirthday: 'Spécial anniversaire',
        typeChauffeur: 'Chauffeur',
        typeCar: 'Location de voiture',
        name: 'Titre / Nom',
        modelName: 'Modèle / Nom',
        desc: 'Description',
        included: 'Ce qui est inclus',
        price: 'Prix (FCFA)',
        pricePerDay: 'Prix par jour (FCFA)',
        expYears: 'Années d’expérience',
        hoursDay: 'Heures par jour',
        extraHour: 'Prix heure supplémentaire (FCFA)',
        seats: 'Places',
        deposit: 'Caution (FCFA)',
        conditions: 'Conditions de location',
        withDriver: 'Avec chauffeur',
        photos: 'Photos (max 4)',
        uploadBtn: 'Ajouter une photo',
        uploading: 'Envoi…',
        addUrl: 'Ajouter un lien https://',
        addUrlBtn: 'Ajouter',
        removePhoto: 'Retirer',
        save: 'Enregistrer',
        saving: 'Enregistrement…',
        cancel: 'Annuler',
        hide: 'Masquer',
        show: 'Afficher',
        delete: 'Supprimer',
        confirmDelete: 'Supprimer cette offre ?',
        saved: 'Offre enregistrée.',
        deleted: 'Offre supprimée.',
        hidden: 'Offre masquée.',
        shown: 'Offre visible.',
        statusApproved: 'Visible',
        statusHidden: 'Masquée',
        statusDraft: 'Brouillon',
        badPrice: 'Entrez un prix entier valide.',
        badSeats: 'Entrez un nombre de places valide (1–60).',
        badDeposit: 'Entrez une caution entière valide.',
        badTitle: 'Entrez un titre d’au moins 2 caractères.',
        badUrl: 'Le lien doit commencer par https:// ou /.',
      }
    : {
        title: 'Offers',
        subtitle: 'Create and manage birthday packages, drivers, and cars.',
        add: 'Add offer',
        edit: 'Edit offer',
        empty: 'No offers yet.',
        noBiz: 'Add a business in the Settings tab first.',
        business: 'Business',
        serviceType: 'Service type',
        typeBirthday: 'Birthday special',
        typeChauffeur: 'Chauffeur',
        typeCar: 'Car rental',
        name: 'Title / Name',
        modelName: 'Model / Name',
        desc: 'Description',
        included: 'What is included',
        price: 'Price (FCFA)',
        pricePerDay: 'Price per day (FCFA)',
        expYears: 'Years of experience',
        hoursDay: 'Hours per day',
        extraHour: 'Extra hour price (FCFA)',
        seats: 'Seats',
        deposit: 'Deposit (FCFA)',
        conditions: 'Rental conditions',
        withDriver: 'Comes with driver',
        photos: 'Photos (max 4)',
        uploadBtn: 'Add photo',
        uploading: 'Uploading…',
        addUrl: 'Or paste an https:// link',
        addUrlBtn: 'Add',
        removePhoto: 'Remove',
        save: 'Save offer',
        saving: 'Saving…',
        cancel: 'Cancel',
        hide: 'Hide',
        show: 'Show',
        delete: 'Delete',
        confirmDelete: 'Delete this offer?',
        saved: 'Offer saved.',
        deleted: 'Offer deleted.',
        hidden: 'Offer hidden.',
        shown: 'Offer shown.',
        statusApproved: 'Visible',
        statusHidden: 'Hidden',
        statusDraft: 'Draft',
        badPrice: 'Enter a valid whole-number price.',
        badSeats: 'Enter a valid number of seats (1–60).',
        badDeposit: 'Enter a valid whole-number deposit.',
        badTitle: 'Enter a title with at least 2 characters.',
        badUrl: 'Link must start with https:// or /.',
      };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [offersSnap, bizSnap] = await Promise.all([
        getDocs(query(collection(db, 'bookingOffers'), limit(100))),
        getDocs(query(collection(db, 'bookingBusinesses'), limit(100))),
      ]);
      setOffers(
        offersSnap.docs
          .map((snap) => ({
            id: snap.id,
            ...(snap.data() as Omit<BookingOfferDoc, 'id'>),
          }))
          .sort((a, b) => a.title.localeCompare(b.title))
      );
      setBusinesses(
        bizSnap.docs
          .map((snap) => ({
            id: snap.id,
            ...(snap.data() as Omit<BookingBusinessDoc, 'id'>),
          }))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'bookingOffers');
      } catch {
        // Logged
      }
      onNotify(commonDict.error_generic);
    } finally {
      setLoading(false);
    }
  }, [commonDict.error_generic, onNotify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const allowedKey = allowedTypes ? allowedTypes.join(',') : 'all';
  const visibleOffers = allowedTypes
    ? offers.filter((o) => allowedTypes.includes(o.bookingType))
    : offers;
  const selectableTypes: ReadonlyArray<ActiveBookingServiceType> =
    allowedTypes && allowedTypes.length > 0
      ? allowedTypes
      : ['birthday', 'chauffeur', 'car'];

  const openAdd = () => {
    setFormError(null);
    setPhotoError(null);
    setForm({
      ...EMPTY_FORM,
      bookingType: selectableTypes[0],
      businessId: businesses[0]?.id || '',
    });
    setSheetOpen(true);
  };

  const openEdit = (offer: BookingOfferDoc) => {
    setFormError(null);
    setPhotoError(null);
    setForm({
      id: offer.id,
      businessId: offer.businessId,
      bookingType: offer.bookingType,
      status: offer.status,
      title: offer.title,
      description: offer.description,
      includedText: offer.includedText,
      priceFcfa: String(offer.priceFcfa),
      experienceYears: String(offer.experienceYears || 0),
      hoursPerDay: String(offer.hoursPerDay || 10),
      extraHourPriceFcfa: String(offer.extraHourPriceFcfa || 0),
      seats: String(offer.seats || 5),
      depositFcfa: String(offer.depositFcfa || 0),
      conditionsText: offer.conditionsText || '',
      withDriver: offer.withDriver === true,
      photos: offer.photos || [],
      photoUrlDraft: '',
    });
    setSheetOpen(true);
  };

  const handleUploadPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || form.photos.length >= BOOKING_LIMITS.maxPhotos) return;

    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const url = await uploadResizedWebpPhoto(
        file,
        `booking/${form.businessId || 'general'}/${Date.now()}.webp`,
        lang
      );
      setForm((prev) => ({
        ...prev,
        photos: [...prev.photos, url].slice(0, BOOKING_LIMITS.maxPhotos),
      }));
    } catch (err) {
      if (err instanceof PhotoUploadError) {
        setPhotoError(err.userMessage);
      } else {
        setPhotoError(commonDict.error_generic);
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAddPhotoUrl = () => {
    const trimmed = form.photoUrlDraft.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
      setPhotoError(labels.badUrl);
      return;
    }
    setPhotoError(null);
    setForm((prev) => ({
      ...prev,
      photos: [...prev.photos, trimmed].slice(0, BOOKING_LIMITS.maxPhotos),
      photoUrlDraft: '',
    }));
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const biz = businesses.find((item) => item.id === form.businessId);
    if (!biz) {
      setFormError(labels.noBiz);
      return;
    }

    const cleanTitle = form.title.trim().slice(0, BOOKING_LIMITS.titleMax);
    if (cleanTitle.length < BOOKING_LIMITS.titleMin) {
      setFormError(labels.badTitle);
      return;
    }

    const priceNum = Number(form.priceFcfa.trim());
    if (!Number.isInteger(priceNum) || priceNum < 0 || priceNum > BOOKING_LIMITS.maxFcfa) {
      setFormError(labels.badPrice);
      return;
    }

    setSaving(true);
    try {
      const existingOffer = form.id ? offers.find((item) => item.id === form.id) : null;
      const isDriver = form.bookingType === 'chauffeur';
      const isCar = form.bookingType === 'car';
      const expYearsNum = Math.min(80, Math.max(0, Math.round(Number(form.experienceYears) || 0)));
      const hoursDayNum = Math.min(24, Math.max(0, Math.round(Number(form.hoursPerDay) || 10)));
      const extraHourNum = Math.min(
        1000000,
        Math.max(0, Math.round(Number(form.extraHourPriceFcfa) || 0))
      );

      let seatsNum = existingOffer?.seats || 0;
      let depositNum = existingOffer?.depositFcfa || 0;
      if (isCar) {
        const parsedSeats = Number(form.seats.trim());
        if (!Number.isInteger(parsedSeats) || parsedSeats < 1 || parsedSeats > 60) {
          setFormError(labels.badSeats);
          setSaving(false);
          return;
        }
        const parsedDeposit = Number(form.depositFcfa.trim() || '0');
        if (
          !Number.isInteger(parsedDeposit) ||
          parsedDeposit < 0 ||
          parsedDeposit > BOOKING_LIMITS.maxFcfa
        ) {
          setFormError(labels.badDeposit);
          setSaving(false);
          return;
        }
        seatsNum = parsedSeats;
        depositNum = parsedDeposit;
      }

      const payload = {
        businessId: biz.id,
        businessName: biz.name,
        businessApproved: biz.status === 'approved',
        bookingType: form.bookingType,
        status: form.status,
        title: cleanTitle,
        description: form.description.trim().slice(0, BOOKING_LIMITS.descMax),
        photos: form.photos.slice(0, BOOKING_LIMITS.maxPhotos),
        priceFcfa: priceNum,
        includedText:
          form.bookingType === 'birthday'
            ? form.includedText.trim().slice(0, BOOKING_LIMITS.descMax)
            : '',
        experienceYears: isDriver ? expYearsNum : existingOffer?.experienceYears || 0,
        hoursPerDay: isDriver ? hoursDayNum : existingOffer?.hoursPerDay || 0,
        extraHourPriceFcfa: isDriver ? extraHourNum : existingOffer?.extraHourPriceFcfa || 0,
        seats: isCar ? seatsNum : existingOffer?.seats || 0,
        depositFcfa: isCar ? depositNum : existingOffer?.depositFcfa || 0,
        conditionsText: isCar
          ? form.conditionsText.trim().slice(0, BOOKING_LIMITS.descMax)
          : existingOffer?.conditionsText || '',
        withDriver: isCar ? form.withDriver : existingOffer?.withDriver || false,
        isDemo: existingOffer ? existingOffer.isDemo === true : false,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      };

      if (form.id) {
        await updateDoc(doc(db, 'bookingOffers', form.id), payload);
      } else {
        const ref = doc(collection(db, 'bookingOffers'));
        await setDoc(ref, {
          ...payload,
          createdByUid: adminUid,
          createdAt: serverTimestamp(),
        });
      }

      setSheetOpen(false);
      await loadData();
      onNotify(labels.saved);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'bookingOffers');
      } catch {
        // Logged
      }
      setFormError(commonDict.error_generic);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (offer: BookingOfferDoc) => {
    const nextStatus: BookingOfferStatus =
      offer.status === 'approved' ? 'hidden' : 'approved';
    try {
      await updateDoc(doc(db, 'bookingOffers', offer.id), {
        status: nextStatus,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      });
      setOffers((prev) =>
        prev.map((item) => (item.id === offer.id ? { ...item, status: nextStatus } : item))
      );
      onNotify(nextStatus === 'approved' ? labels.shown : labels.hidden);
    } catch {
      onNotify(commonDict.error_generic);
    }
  };

  const handleDelete = async () => {
    if (!confirmDeleteOffer) return;
    try {
      await deleteDoc(doc(db, 'bookingOffers', confirmDeleteOffer.id));
      setOffers((prev) => prev.filter((item) => item.id !== confirmDeleteOffer.id));
      setConfirmDeleteOffer(null);
      onNotify(labels.deleted);
    } catch {
      onNotify(commonDict.error_generic);
    }
  };

  if (loading) {
    return (
      <div className="bk-admin-stack">
        <EatsSkeleton height="40px" width="40%" />
        <EatsSkeleton height="160px" />
      </div>
    );
  }

  return (
    <div className="bk-admin-stack" data-allowed={allowedKey}>
      <div className="bk-admin-section-row">
        {!hideHeader ? (
          <div className="bk-admin-page-head">
            <h1 className="bk-space-title">{labels.title}</h1>
            <p className="bk-admin-subtitle">{labels.subtitle}</p>
          </div>
        ) : (
          <h2 className="bk-admin-section-title">{labels.typeBirthday}</h2>
        )}
        <EatsButton variant="primary" onClick={openAdd} disabled={businesses.length === 0}>
          {labels.add}
        </EatsButton>
      </div>

      {businesses.length === 0 && (
        <EatsCard variant="lime" className="bk-admin-card">
          <p className="bk-admin-muted">{labels.noBiz}</p>
        </EatsCard>
      )}

      {visibleOffers.length === 0 ? (
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{labels.empty}</p>
        </EatsCard>
      ) : (
        <div className="bk-biz-list">
          {visibleOffers.map((offer) => (
            <EatsCard key={offer.id} variant="sand" className="bk-admin-card">
              <div className="bk-admin-offer-row">
                <div className="bk-admin-offer-thumb">
                  {offer.photos[0] ? (
                    <img src={offer.photos[0]} alt={offer.title} className="bk-offer-img" />
                  ) : (
                    <EatsImagePlaceholder className="bk-offer-placeholder" />
                  )}
                </div>
                <div className="bk-admin-offer-info">
                  <div className="bk-biz-chips">
                    <EatsChip variant={offer.status === 'approved' ? 'green' : 'muted'}>
                      {offer.status === 'approved'
                        ? labels.statusApproved
                        : offer.status === 'hidden'
                          ? labels.statusHidden
                          : labels.statusDraft}
                    </EatsChip>
                    <EatsChip variant="lime">
                      {offer.bookingType === 'birthday'
                        ? labels.typeBirthday
                        : offer.bookingType === 'chauffeur'
                          ? labels.typeChauffeur
                          : labels.typeCar}
                    </EatsChip>
                  </div>
                  <p className="bk-biz-name">{offer.title}</p>
                  <p className="bk-biz-meta">{offer.businessName}</p>
                  <p className="bk-offer-price">{formatFcfa(offer.priceFcfa)}</p>
                </div>
              </div>

              <div className="bk-biz-actions">
                <EatsButton variant="off-white" onClick={() => openEdit(offer)}>
                  {labels.edit}
                </EatsButton>
                <EatsButton variant="secondary" onClick={() => void handleToggleVisibility(offer)}>
                  {offer.status === 'approved' ? labels.hide : labels.show}
                </EatsButton>
                <EatsButton
                  variant="secondary"
                  onClick={() => setConfirmDeleteOffer(offer)}
                >
                  {labels.delete}
                </EatsButton>
              </div>
            </EatsCard>
          ))}
        </div>
      )}

      {/* Add / Edit offer sheet */}
      <EatsBottomPanel
        open={sheetOpen}
        title={form.id ? labels.edit : labels.add}
        onClose={() => {
          if (!saving) setSheetOpen(false);
        }}
      >
        <form className="bk-admin-form" onSubmit={handleSave} noValidate>
          <label className="bk-field">
            <span className="bk-label">{labels.business}</span>
            <select
              className="bk-input bk-input-sand"
              value={form.businessId}
              onChange={(e) => setForm((prev) => ({ ...prev, businessId: e.target.value }))}
            >
              {businesses.map((biz) => (
                <option key={biz.id} value={biz.id}>
                  {biz.name}
                </option>
              ))}
            </select>
          </label>

          {!form.id && selectableTypes.length > 1 && (
            <label className="bk-field">
              <span className="bk-label">{labels.serviceType}</span>
              <select
                className="bk-input bk-input-sand"
                value={form.bookingType}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    bookingType: e.target.value as ActiveBookingServiceType,
                  }))
                }
              >
                {selectableTypes.map((type) => (
                  <option key={type} value={type}>
                    {type === 'birthday'
                      ? labels.typeBirthday
                      : type === 'chauffeur'
                        ? labels.typeChauffeur
                        : labels.typeCar}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="bk-field">
            <span className="bk-label">
              {form.bookingType === 'car' ? labels.modelName : labels.name}
            </span>
            <input
              type="text"
              className="bk-input bk-input-sand"
              maxLength={BOOKING_LIMITS.titleMax}
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              required
            />
          </label>

          <label className="bk-field">
            <span className="bk-label">
              {form.bookingType === 'birthday' ? labels.price : labels.pricePerDay}
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              className="bk-input bk-input-sand"
              value={form.priceFcfa}
              onChange={(e) => setForm((prev) => ({ ...prev, priceFcfa: e.target.value }))}
              required
            />
          </label>

          {form.bookingType === 'birthday' && (
            <label className="bk-field">
              <span className="bk-label">{labels.included}</span>
              <textarea
                className="bk-input bk-input-sand bk-textarea"
                rows={2}
                maxLength={BOOKING_LIMITS.descMax}
                value={form.includedText}
                onChange={(e) => setForm((prev) => ({ ...prev, includedText: e.target.value }))}
              />
            </label>
          )}

          {form.bookingType === 'chauffeur' && (
            <div className="bk-admin-grid-3">
              <label className="bk-field">
                <span className="bk-label">{labels.expYears}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={80}
                  className="bk-input bk-input-sand"
                  value={form.experienceYears}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, experienceYears: e.target.value }))
                  }
                />
              </label>
              <label className="bk-field">
                <span className="bk-label">{labels.hoursDay}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={24}
                  className="bk-input bk-input-sand"
                  value={form.hoursPerDay}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, hoursPerDay: e.target.value }))
                  }
                />
              </label>
              <label className="bk-field">
                <span className="bk-label">{labels.extraHour}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className="bk-input bk-input-sand"
                  value={form.extraHourPriceFcfa}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, extraHourPriceFcfa: e.target.value }))
                  }
                />
              </label>
            </div>
          )}

          {form.bookingType === 'car' && (
            <>
              <div className="bk-admin-grid-2">
                <label className="bk-field">
                  <span className="bk-label">{labels.seats}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={60}
                    className="bk-input bk-input-sand"
                    value={form.seats}
                    onChange={(e) => setForm((prev) => ({ ...prev, seats: e.target.value }))}
                  />
                </label>
                <label className="bk-field">
                  <span className="bk-label">{labels.deposit}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    className="bk-input bk-input-sand"
                    value={form.depositFcfa}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, depositFcfa: e.target.value }))
                    }
                  />
                </label>
              </div>

              <label className="bk-switch-row">
                <input
                  type="checkbox"
                  className="bk-checkbox"
                  checked={form.withDriver}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, withDriver: e.target.checked }))
                  }
                />
                <span className="bk-switch-copy">
                  <span className="bk-label">{labels.withDriver}</span>
                </span>
              </label>

              <label className="bk-field">
                <span className="bk-label">{labels.conditions}</span>
                <textarea
                  className="bk-input bk-input-sand bk-textarea"
                  rows={2}
                  maxLength={BOOKING_LIMITS.descMax}
                  value={form.conditionsText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, conditionsText: e.target.value }))
                  }
                />
              </label>
            </>
          )}

          <label className="bk-field">
            <span className="bk-label">{labels.desc}</span>
            <textarea
              className="bk-input bk-input-sand bk-textarea"
              rows={3}
              maxLength={BOOKING_LIMITS.descMax}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            />
          </label>

          {/* Photo upload (max 4, Cloudinary WebP) */}
          <div className="bk-field">
            <span className="bk-label">{labels.photos}</span>
            {form.photos.length > 0 && (
              <div className="bk-photo-list">
                {form.photos.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="bk-photo-item">
                    <img src={url} alt="" className="bk-offer-img" />
                    <button
                      type="button"
                      className="bk-photo-remove"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          photos: prev.photos.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      {labels.removePhoto}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {form.photos.length < BOOKING_LIMITS.maxPhotos && (
              <>
                <label className="yoyo-btn yoyo-btn-off-white bk-upload-label">
                  <span>{uploadingPhoto ? labels.uploading : labels.uploadBtn}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="bk-sr-file"
                    onChange={(e) => void handleUploadPhoto(e)}
                    disabled={uploadingPhoto}
                  />
                </label>
                <div className="bk-url-add-row">
                  <input
                    type="url"
                    className="bk-input bk-input-sand"
                    placeholder={labels.addUrl}
                    value={form.photoUrlDraft}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, photoUrlDraft: e.target.value }))
                    }
                  />
                  <EatsButton variant="secondary" onClick={handleAddPhotoUrl}>
                    {labels.addUrlBtn}
                  </EatsButton>
                </div>
              </>
            )}

            {photoError && <div className="bk-admin-alert">{photoError}</div>}
          </div>

          {formError && (
            <div className="bk-admin-alert" role="alert">
              {formError}
            </div>
          )}

          <div className="bk-admin-sheet-actions">
            <EatsButton
              variant="off-white"
              onClick={() => setSheetOpen(false)}
              disabled={saving}
            >
              {labels.cancel}
            </EatsButton>
            <EatsButton type="submit" variant="deep-green" disabled={saving || uploadingPhoto}>
              {saving ? labels.saving : labels.save}
            </EatsButton>
          </div>
        </form>
      </EatsBottomPanel>

      {/* Delete confirmation */}
      <EatsBottomPanel
        open={confirmDeleteOffer !== null}
        title={labels.confirmDelete}
        onClose={() => setConfirmDeleteOffer(null)}
      >
        <p className="bk-admin-muted">{confirmDeleteOffer?.title}</p>
        <div className="bk-admin-sheet-actions bk-admin-sheet-actions-top">
          <EatsButton variant="off-white" onClick={() => setConfirmDeleteOffer(null)}>
            {labels.cancel}
          </EatsButton>
          <EatsButton variant="deep-green" onClick={() => void handleDelete()}>
            {labels.delete}
          </EatsButton>
        </div>
      </EatsBottomPanel>
    </div>
  );
}
