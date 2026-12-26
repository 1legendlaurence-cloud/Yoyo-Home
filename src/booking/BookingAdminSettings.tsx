import { useCallback, useEffect, useState, type FormEvent } from 'react';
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
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  EatsBottomPanel,
  EatsButton,
  EatsCard,
  EatsChip,
  EatsSkeleton,
} from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db, handleFirestoreError, OperationType } from '../eats/firebase';
import { normalizeCameroonPhone } from '../eats/format';
import { deleteSampleRestaurant, SAMPLE_RESTAURANT_ID } from '../eats/seed';
import type { Lang } from '../yoyo';
import { deleteEventsDemoData, seedEventsDemoData } from '../events/demoData';
import { EVENTS_LIMITS } from '../events/types';
import { BOOKING_ADMIN_COPY } from './adminCopy';
import { BusinessApplicationsAdmin } from '../components/BusinessApplicationsAdmin';
import type { BusinessApplicationDoc } from '../businessApplications';
import { deleteBookingDemoData, seedBookingDemoData } from './demoData';
import {
  BOOKING_LIMITS,
  BOOKING_SETTINGS_DOC_ID,
  DEFAULT_BOOKING_SETTINGS,
  type BookingBusinessDoc,
  type BookingBusinessStatus,
  type BookingSettingsDoc,
} from './types';

interface BookingAdminSettingsProps {
  lang: Lang;
  adminUid: string;
  adminEmail: string;
  onSignOut: () => void;
  onNotify: (msg: string) => void;
}

interface BusinessFormState {
  id: string | null;
  name: string;
  contactName: string;
  phone: string;
  payoutNumber: string;
  status: BookingBusinessStatus;
  isSubsidiary: boolean;
  commissionBirthdayPct: string;
  commissionChauffeurPct: string;
  commissionCarPct: string;
  commissionTicketsPct: string;
}

const EMPTY_BIZ_FORM: BusinessFormState = {
  id: null,
  name: '',
  contactName: '',
  phone: '',
  payoutNumber: '',
  status: 'approved',
  isSubsidiary: false,
  commissionBirthdayPct: '',
  commissionChauffeurPct: '',
  commissionCarPct: '',
  commissionTicketsPct: '',
};

function toLocalPhone(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  return clean.startsWith('237') ? clean.slice(3) : clean;
}

function parsePct(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isInteger(num) || num < 0 || num > 100) return null;
  return num;
}

function parseOptionalOverride(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return -1;
  return parsePct(trimmed);
}

export function BookingAdminSettings({
  lang,
  adminUid,
  adminEmail,
  onSignOut,
  onNotify,
}: BookingAdminSettingsProps) {
  const copy = BOOKING_ADMIN_COPY[lang];
  const commonDict = EATS_COPY[lang];

  const [loading, setLoading] = useState(true);
  const [settingsExists, setSettingsExists] = useState(false);

  // Settings form state
  const [mtnMomoNumber, setMtnMomoNumber] = useState<string>(DEFAULT_BOOKING_SETTINGS.mtnMomoNumber);
  const [orangeMoneyNumber, setOrangeMoneyNumber] = useState<string>(
    DEFAULT_BOOKING_SETTINGS.orangeMoneyNumber
  );
  const [commissionBirthdayPct, setCommissionBirthdayPct] = useState<string>(
    String(DEFAULT_BOOKING_SETTINGS.commissionBirthdayPct)
  );
  const [commissionChauffeurPct, setCommissionChauffeurPct] = useState<string>(
    String(DEFAULT_BOOKING_SETTINGS.commissionChauffeurPct)
  );
  const [commissionCarPct, setCommissionCarPct] = useState<string>(
    String(DEFAULT_BOOKING_SETTINGS.commissionCarPct)
  );
  const [commissionTicketsPct, setCommissionTicketsPct] = useState<string>(
    String(DEFAULT_BOOKING_SETTINGS.commissionTicketsPct)
  );
  const [ticketHoldMinutes, setTicketHoldMinutes] = useState<string>(
    String(DEFAULT_BOOKING_SETTINGS.ticketHoldMinutes)
  );
  const [sameDayPayoutFeePct, setSameDayPayoutFeePct] = useState<string>(
    String(DEFAULT_BOOKING_SETTINGS.sameDayPayoutFeePct)
  );
  const [cancellationTermsEn, setCancellationTermsEn] = useState<string>(
    DEFAULT_BOOKING_SETTINGS.cancellationTermsEn
  );
  const [cancellationTermsFr, setCancellationTermsFr] = useState<string>(
    DEFAULT_BOOKING_SETTINGS.cancellationTermsFr
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Businesses state
  const [businesses, setBusinesses] = useState<BookingBusinessDoc[]>([]);
  const [bizSheetOpen, setBizSheetOpen] = useState(false);
  const [bizForm, setBizForm] = useState<BusinessFormState>(EMPTY_BIZ_FORM);
  const [bizError, setBizError] = useState<string | null>(null);
  const [savingBiz, setSavingBiz] = useState(false);
  const [togglingBizId, setTogglingBizId] = useState<string | null>(null);

  // Demo data state
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [deletingDemo, setDeletingDemo] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsSnap, businessesSnap] = await Promise.all([
        getDoc(doc(db, 'bookingSettings', BOOKING_SETTINGS_DOC_ID)),
        getDocs(query(collection(db, 'bookingBusinesses'), limit(100))),
      ]);

      if (settingsSnap.exists()) {
        const s = settingsSnap.data() as BookingSettingsDoc;
        setSettingsExists(true);
        setMtnMomoNumber(s.mtnMomoNumber || '');
        setOrangeMoneyNumber(s.orangeMoneyNumber || '');
        setCommissionBirthdayPct(String(s.commissionBirthdayPct));
        setCommissionChauffeurPct(String(s.commissionChauffeurPct));
        setCommissionCarPct(String(s.commissionCarPct));
        setCommissionTicketsPct(String(s.commissionTicketsPct));
        setTicketHoldMinutes(
          String(
            typeof s.ticketHoldMinutes === 'number'
              ? s.ticketHoldMinutes
              : DEFAULT_BOOKING_SETTINGS.ticketHoldMinutes
          )
        );
        setSameDayPayoutFeePct(String(s.sameDayPayoutFeePct));
        setCancellationTermsEn(s.cancellationTermsEn || '');
        setCancellationTermsFr(s.cancellationTermsFr || '');
      } else {
        setSettingsExists(false);
      }

      const list = businessesSnap.docs
        .map((snap) => ({
          id: snap.id,
          ...(snap.data() as Omit<BookingBusinessDoc, 'id'>),
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      setBusinesses(list);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.GET, 'bookingSettings/default');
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

  const handleSaveSettings = async (event: FormEvent) => {
    event.preventDefault();
    setSettingsError(null);

    const bPct = parsePct(commissionBirthdayPct);
    const chPct = parsePct(commissionChauffeurPct);
    const cPct = parsePct(commissionCarPct);
    const tPct = parsePct(commissionTicketsPct);
    const sPct = parsePct(sameDayPayoutFeePct);
    const trimmedHold = ticketHoldMinutes.trim();
    const holdNum = /^\d+$/.test(trimmedHold) ? Number(trimmedHold) : NaN;

    if (bPct === null || chPct === null || cPct === null || tPct === null || sPct === null) {
      setSettingsError(copy.settingsInvalidPct);
      return;
    }

    if (
      !Number.isInteger(holdNum) ||
      holdNum < EVENTS_LIMITS.minHoldMinutes ||
      holdNum > EVENTS_LIMITS.maxHoldMinutes
    ) {
      setSettingsError(copy.settingsInvalidHold);
      return;
    }

    setSavingSettings(true);
    try {
      const ref = doc(db, 'bookingSettings', BOOKING_SETTINGS_DOC_ID);
      const payload = {
        mtnMomoNumber: mtnMomoNumber.trim().slice(0, 60),
        orangeMoneyNumber: orangeMoneyNumber.trim().slice(0, 60),
        commissionBirthdayPct: bPct,
        commissionChauffeurPct: chPct,
        commissionCarPct: cPct,
        commissionTicketsPct: tPct,
        ticketHoldMinutes: holdNum,
        sameDayPayoutFeePct: sPct,
        cancellationTermsEn: cancellationTermsEn.trim().slice(0, 600),
        cancellationTermsFr: cancellationTermsFr.trim().slice(0, 600),
        isDemo: false,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      };

      if (settingsExists) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setSettingsExists(true);
      }
      onNotify(copy.settingsSaved);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'bookingSettings/default');
      } catch {
        // Logged
      }
      setSettingsError(commonDict.error_generic);
    } finally {
      setSavingSettings(false);
    }
  };

  const openAddBusiness = () => {
    setBizError(null);
    setBizForm(EMPTY_BIZ_FORM);
    setBizSheetOpen(true);
  };

  const openAddBusinessFromApp = (app: BusinessApplicationDoc) => {
    setBizError(null);
    setBizForm({
      ...EMPTY_BIZ_FORM,
      name: app.businessName.slice(0, BOOKING_LIMITS.nameMax),
      contactName: app.ownerName.slice(0, BOOKING_LIMITS.nameMax),
      phone: toLocalPhone(app.phone),
      status: 'approved',
    });
    setBizSheetOpen(true);
  };

  const openEditBusiness = (biz: BookingBusinessDoc) => {
    setBizError(null);
    setBizForm({
      id: biz.id,
      name: biz.name,
      contactName: biz.contactName,
      phone: toLocalPhone(biz.phone),
      payoutNumber: toLocalPhone(biz.payoutNumber),
      status: biz.status,
      isSubsidiary: biz.isSubsidiary,
      commissionBirthdayPct: biz.commissionBirthdayPct >= 0 ? String(biz.commissionBirthdayPct) : '',
      commissionChauffeurPct:
        biz.commissionChauffeurPct >= 0 ? String(biz.commissionChauffeurPct) : '',
      commissionCarPct: biz.commissionCarPct >= 0 ? String(biz.commissionCarPct) : '',
      commissionTicketsPct:
        typeof biz.commissionTicketsPct === 'number' && biz.commissionTicketsPct >= 0
          ? String(biz.commissionTicketsPct)
          : '',
    });
    setBizSheetOpen(true);
  };

  const syncOffersForBusiness = async (
    businessId: string,
    businessName: string,
    businessApproved: boolean
  ) => {
    const [offersSnap, eventsSnap] = await Promise.all([
      getDocs(
        query(collection(db, 'bookingOffers'), where('businessId', '==', businessId), limit(100))
      ),
      getDocs(query(collection(db, 'events'), where('businessId', '==', businessId), limit(100))),
    ]);
    if (offersSnap.empty && eventsSnap.empty) return;
    const batch = writeBatch(db);
    offersSnap.docs.forEach((offerDoc) => {
      batch.update(offerDoc.ref, {
        businessName,
        businessApproved,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      });
    });
    eventsSnap.docs.forEach((eventDoc) => {
      batch.update(eventDoc.ref, {
        businessName,
        businessApproved,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  };

  const handleSaveBusiness = async (event: FormEvent) => {
    event.preventDefault();
    setBizError(null);

    const cleanName = bizForm.name.trim().slice(0, BOOKING_LIMITS.nameMax);
    if (cleanName.length < BOOKING_LIMITS.nameMin) {
      setBizError(copy.bizNameError);
      return;
    }

    const cleanPhone = normalizeCameroonPhone(bizForm.phone);
    if (!cleanPhone) {
      setBizError(copy.bizPhoneError);
      return;
    }

    let cleanPayout = '';
    if (bizForm.payoutNumber.trim()) {
      const normalized = normalizeCameroonPhone(bizForm.payoutNumber);
      if (!normalized) {
        setBizError(copy.bizPayoutError);
        return;
      }
      cleanPayout = normalized;
    }

    const overrideBirthday = parseOptionalOverride(bizForm.commissionBirthdayPct);
    const overrideChauffeur = parseOptionalOverride(bizForm.commissionChauffeurPct);
    const overrideCar = parseOptionalOverride(bizForm.commissionCarPct);
    const overrideTickets = parseOptionalOverride(bizForm.commissionTicketsPct);

    if (
      overrideBirthday === null ||
      overrideChauffeur === null ||
      overrideCar === null ||
      overrideTickets === null
    ) {
      setBizError(copy.settingsInvalidPct);
      return;
    }

    setSavingBiz(true);
    try {
      const commonFields = {
        name: cleanName,
        contactName: bizForm.contactName.trim().slice(0, BOOKING_LIMITS.nameMax),
        phone: cleanPhone,
        payoutNumber: cleanPayout,
        status: bizForm.status,
        isSubsidiary: bizForm.isSubsidiary,
        commissionBirthdayPct: overrideBirthday,
        commissionChauffeurPct: overrideChauffeur,
        commissionCarPct: overrideCar,
        commissionTicketsPct: overrideTickets,
        isDemo: false,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      };

      if (bizForm.id) {
        const ref = doc(db, 'bookingBusinesses', bizForm.id);
        await updateDoc(ref, commonFields);
        await syncOffersForBusiness(bizForm.id, cleanName, bizForm.status === 'approved');
        setBusinesses((prev) =>
          prev
            .map((item) =>
              item.id === bizForm.id
                ? {
                    ...item,
                    ...commonFields,
                    createdAt: item.createdAt,
                    updatedAt: item.updatedAt,
                  }
                : item
            )
            .sort((a, b) => a.name.localeCompare(b.name))
        );
      } else {
        const ref = doc(collection(db, 'bookingBusinesses'));
        await setDoc(ref, {
          ...commonFields,
          createdByUid: adminUid,
          createdAt: serverTimestamp(),
        });
        setBusinesses((prev) =>
          [
            ...prev,
            {
              id: ref.id,
              ...commonFields,
              createdByUid: adminUid,
              createdAt: null,
              updatedAt: null,
            },
          ].sort((a, b) => a.name.localeCompare(b.name))
        );
      }

      setBizSheetOpen(false);
      setBizForm(EMPTY_BIZ_FORM);
      onNotify(copy.bizSaved);
    } catch (error) {
      try {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          bizForm.id ? `bookingBusinesses/${bizForm.id}` : 'bookingBusinesses'
        );
      } catch {
        // Logged
      }
      setBizError(commonDict.error_generic);
    } finally {
      setSavingBiz(false);
    }
  };

  const handleToggleBusinessStatus = async (biz: BookingBusinessDoc) => {
    const nextStatus: BookingBusinessStatus =
      biz.status === 'approved' ? 'suspended' : 'approved';
    setTogglingBizId(biz.id);
    try {
      await updateDoc(doc(db, 'bookingBusinesses', biz.id), {
        status: nextStatus,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      });
      await syncOffersForBusiness(biz.id, biz.name, nextStatus === 'approved');
      setBusinesses((prev) =>
        prev.map((item) => (item.id === biz.id ? { ...item, status: nextStatus } : item))
      );
      onNotify(nextStatus === 'approved' ? copy.bizApprovedMsg : copy.bizSuspendedMsg);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, `bookingBusinesses/${biz.id}`);
      } catch {
        // Logged
      }
      onNotify(commonDict.error_generic);
    } finally {
      setTogglingBizId(null);
    }
  };

  const handleSeedDemo = async () => {
    setSeedingDemo(true);
    try {
      await seedBookingDemoData(adminUid);
      await seedEventsDemoData(adminUid);
      await loadData();
      onNotify(copy.demoSeeded);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'bookingBusinesses');
      } catch {
        // Logged
      }
      onNotify(commonDict.error_generic);
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleDeleteDemo = async () => {
    setDeletingDemo(true);
    try {
      const eventsCount = await deleteEventsDemoData();
      const bookingCount = await deleteBookingDemoData();
      let eatsSampleCount = 0;
      const sampleRestSnap = await getDoc(doc(db, 'restaurants', SAMPLE_RESTAURANT_ID));
      if (sampleRestSnap.exists() && sampleRestSnap.data()?.isSample === true) {
        await deleteSampleRestaurant();
        eatsSampleCount = 1;
      }
      const count = eventsCount + bookingCount + eatsSampleCount;
      setConfirmDeleteOpen(false);
      await loadData();
      onNotify(count > 0 ? copy.demoDeleted(count) : copy.demoNoneLeft);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, 'bookingBusinesses');
      } catch {
        // Logged
      }
      onNotify(commonDict.error_generic);
    } finally {
      setDeletingDemo(false);
    }
  };

  const statusLabel = (status: BookingBusinessStatus) => {
    if (status === 'approved') return copy.statusApproved;
    if (status === 'suspended') return copy.statusSuspended;
    return copy.statusPending;
  };

  const statusVariant = (status: BookingBusinessStatus) => {
    if (status === 'approved') return 'green' as const;
    if (status === 'suspended') return 'muted' as const;
    return 'lime' as const;
  };

  const formatRate = (override: number) =>
    override >= 0 ? `${override}%` : copy.bizDefaultShort;

  if (loading) {
    return (
      <div className="bk-admin-stack">
        <EatsSkeleton height="40px" width="50%" />
        <EatsSkeleton height="220px" />
        <EatsSkeleton height="160px" />
      </div>
    );
  }

  return (
    <div className="bk-admin-stack">
      <div className="bk-admin-page-head">
        <h1 className="bk-space-title">{copy.settingsTitle}</h1>
        <p className="bk-admin-subtitle">{copy.settingsSubtitle}</p>
      </div>

      {/* Section 1: Payment numbers & default rates */}
      <EatsCard variant="sand" className="bk-admin-card">
        <h2 className="bk-admin-section-title">{copy.sectionPayments}</h2>
        <form className="bk-admin-form" onSubmit={handleSaveSettings} noValidate>
          <div className="bk-admin-grid-2">
            <label className="bk-field">
              <span className="bk-label">{copy.mtnLabel}</span>
              <input
                type="text"
                className="bk-input"
                value={mtnMomoNumber}
                onChange={(e) => setMtnMomoNumber(e.target.value)}
                maxLength={60}
              />
            </label>
            <label className="bk-field">
              <span className="bk-label">{copy.orangeLabel}</span>
              <input
                type="text"
                className="bk-input"
                value={orangeMoneyNumber}
                onChange={(e) => setOrangeMoneyNumber(e.target.value)}
                maxLength={60}
              />
            </label>
          </div>

          <div className="bk-admin-grid-2">
            <label className="bk-field">
              <span className="bk-label">{copy.commBirthdayLabel}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                className="bk-input"
                value={commissionBirthdayPct}
                onChange={(e) => setCommissionBirthdayPct(e.target.value)}
              />
            </label>
            <label className="bk-field">
              <span className="bk-label">{copy.commChauffeurLabel}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                className="bk-input"
                value={commissionChauffeurPct}
                onChange={(e) => setCommissionChauffeurPct(e.target.value)}
              />
            </label>
            <label className="bk-field">
              <span className="bk-label">{copy.commCarLabel}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                className="bk-input"
                value={commissionCarPct}
                onChange={(e) => setCommissionCarPct(e.target.value)}
              />
            </label>
            <label className="bk-field">
              <span className="bk-label">{copy.sameDayFeeLabel}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                className="bk-input"
                value={sameDayPayoutFeePct}
                onChange={(e) => setSameDayPayoutFeePct(e.target.value)}
              />
            </label>
          </div>

          <div className="bk-admin-grid-2">
            <label className="bk-field">
              <span className="bk-label">{copy.commTicketsLabel}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                className="bk-input"
                value={commissionTicketsPct}
                onChange={(e) => setCommissionTicketsPct(e.target.value)}
              />
              <span className="bk-hint">{copy.commTicketsHint}</span>
            </label>
            <label className="bk-field">
              <span className="bk-label">{copy.ticketHoldLabel}</span>
              <input
                type="number"
                inputMode="numeric"
                min={EVENTS_LIMITS.minHoldMinutes}
                max={EVENTS_LIMITS.maxHoldMinutes}
                className="bk-input"
                value={ticketHoldMinutes}
                onChange={(e) => setTicketHoldMinutes(e.target.value)}
              />
              <span className="bk-hint">{copy.ticketHoldHint}</span>
            </label>
          </div>

          <label className="bk-field">
            <span className="bk-label">{copy.termsEnLabel}</span>
            <textarea
              className="bk-input bk-textarea"
              rows={3}
              maxLength={600}
              value={cancellationTermsEn}
              onChange={(e) => setCancellationTermsEn(e.target.value)}
            />
          </label>

          <label className="bk-field">
            <span className="bk-label">{copy.termsFrLabel}</span>
            <textarea
              className="bk-input bk-textarea"
              rows={3}
              maxLength={600}
              value={cancellationTermsFr}
              onChange={(e) => setCancellationTermsFr(e.target.value)}
            />
          </label>

          {settingsError && (
            <div className="bk-admin-alert" role="alert">
              {settingsError}
            </div>
          )}

          <EatsButton type="submit" variant="deep-green" fullWidth disabled={savingSettings}>
            {savingSettings ? copy.saving : copy.saveSettings}
          </EatsButton>
        </form>
      </EatsCard>

      {/* Section 2: Incoming business applications */}
      <BusinessApplicationsAdmin
        lang={lang}
        onNotify={onNotify}
        onAddToBusinesses={openAddBusinessFromApp}
      />

      {/* Section 3: Businesses */}
      <EatsCard variant="sand" className="bk-admin-card">
        <div className="bk-admin-section-row">
          <h2 className="bk-admin-section-title">{copy.sectionBusinesses}</h2>
          <EatsButton variant="primary" onClick={openAddBusiness}>
            {copy.addBusiness}
          </EatsButton>
        </div>

        {businesses.length === 0 ? (
          <p className="bk-admin-muted">{copy.emptyBusinesses}</p>
        ) : (
          <div className="bk-biz-list">
            {businesses.map((biz) => {
              const isBusy = togglingBizId === biz.id;
              return (
                <div key={biz.id} className="bk-biz-row">
                  <div className="bk-biz-row-top">
                    <div className="bk-biz-identity">
                      <p className="bk-biz-name">{biz.name}</p>
                      {biz.contactName && <p className="bk-biz-meta">{biz.contactName}</p>}
                    </div>
                    <div className="bk-biz-chips">
                      <EatsChip variant={statusVariant(biz.status)}>
                        {statusLabel(biz.status)}
                      </EatsChip>
                      <EatsChip variant={biz.isSubsidiary ? 'lime' : 'sand'}>
                        {biz.isSubsidiary ? copy.bizSubsidiaryTag : copy.bizPartnerTag}
                      </EatsChip>
                    </div>
                  </div>

                  <div className="bk-biz-details">
                    <span>
                      {copy.bizPhoneLabelShort}: +{biz.phone}
                    </span>
                    <span>
                      {copy.bizPayoutLabelShort}:{' '}
                      {biz.payoutNumber ? `+${biz.payoutNumber}` : '—'}
                    </span>
                    <span>
                      {copy.bizCommSummary}: {lang === 'fr' ? 'Anniv.' : 'Birthday'}{' '}
                      {formatRate(biz.commissionBirthdayPct)} ·{' '}
                      {lang === 'fr' ? 'Chauffeur' : 'Driver'}{' '}
                      {formatRate(biz.commissionChauffeurPct)} ·{' '}
                      {lang === 'fr' ? 'Voiture' : 'Car'} {formatRate(biz.commissionCarPct)} ·{' '}
                      {lang === 'fr' ? 'Billets' : 'Tickets'}{' '}
                      {formatRate(
                        typeof biz.commissionTicketsPct === 'number'
                          ? biz.commissionTicketsPct
                          : -1
                      )}
                    </span>
                  </div>

                  <div className="bk-biz-actions">
                    <EatsButton
                      variant="off-white"
                      onClick={() => openEditBusiness(biz)}
                      disabled={isBusy}
                    >
                      {copy.bizEditBtn}
                    </EatsButton>
                    <EatsButton
                      variant={biz.status === 'approved' ? 'secondary' : 'deep-green'}
                      onClick={() => void handleToggleBusinessStatus(biz)}
                      disabled={isBusy}
                    >
                      {biz.status === 'approved' ? copy.bizSuspendBtn : copy.bizApproveBtn}
                    </EatsButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </EatsCard>

      {/* Section 3: Demo data */}
      <EatsCard variant="sand" className="bk-admin-card">
        <h2 className="bk-admin-section-title">{copy.sectionDemo}</h2>
        <p className="bk-admin-muted">{copy.demoDesc}</p>
        <div className="bk-admin-demo-actions">
          <EatsButton
            variant="off-white"
            onClick={() => void handleSeedDemo()}
            disabled={seedingDemo || deletingDemo}
          >
            {seedingDemo ? copy.seedingDemo : copy.seedDemoBtn}
          </EatsButton>
          <EatsButton
            variant="secondary"
            onClick={() => setConfirmDeleteOpen(true)}
            disabled={seedingDemo || deletingDemo}
          >
            {deletingDemo ? copy.deletingDemo : copy.deleteDemoBtn}
          </EatsButton>
        </div>
      </EatsCard>

      {/* Section 4: Account */}
      <EatsCard variant="sand" className="bk-admin-card">
        <h2 className="bk-admin-section-title">{copy.sectionAccount}</h2>
        <p className="bk-admin-muted">
          {copy.signedInAs}: {adminEmail}
        </p>
        <EatsButton variant="off-white" onClick={onSignOut}>
          {copy.signOutBtn}
        </EatsButton>
      </EatsCard>

      {/* Add / Edit business bottom panel */}
      <EatsBottomPanel
        open={bizSheetOpen}
        title={bizForm.id ? copy.editBusiness : copy.addBusiness}
        onClose={() => {
          if (!savingBiz) setBizSheetOpen(false);
        }}
      >
        <form className="bk-admin-form" onSubmit={handleSaveBusiness} noValidate>
          <label className="bk-field">
            <span className="bk-label">{copy.bizNameLabel}</span>
            <input
              type="text"
              className="bk-input bk-input-sand"
              value={bizForm.name}
              onChange={(e) => setBizForm((prev) => ({ ...prev, name: e.target.value }))}
              maxLength={BOOKING_LIMITS.nameMax}
              required
            />
          </label>

          <label className="bk-field">
            <span className="bk-label">{copy.bizContactLabel}</span>
            <input
              type="text"
              className="bk-input bk-input-sand"
              value={bizForm.contactName}
              onChange={(e) => setBizForm((prev) => ({ ...prev, contactName: e.target.value }))}
              maxLength={BOOKING_LIMITS.nameMax}
            />
          </label>

          <div className="bk-admin-grid-2">
            <label className="bk-field">
              <span className="bk-label">{copy.bizPhoneLabel}</span>
              <input
                type="tel"
                className="bk-input bk-input-sand"
                value={bizForm.phone}
                onChange={(e) => setBizForm((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="670000000"
                required
              />
            </label>
            <label className="bk-field">
              <span className="bk-label">{copy.bizPayoutLabel}</span>
              <input
                type="tel"
                className="bk-input bk-input-sand"
                value={bizForm.payoutNumber}
                onChange={(e) => setBizForm((prev) => ({ ...prev, payoutNumber: e.target.value }))}
                placeholder="670000000"
              />
              <span className="bk-hint">{copy.bizPayoutHint}</span>
            </label>
          </div>

          <label className="bk-field">
            <span className="bk-label">{copy.bizStatusLabel}</span>
            <select
              className="bk-input bk-input-sand"
              value={bizForm.status}
              onChange={(e) =>
                setBizForm((prev) => ({
                  ...prev,
                  status: e.target.value as BookingBusinessStatus,
                }))
              }
            >
              <option value="approved">{copy.statusApproved}</option>
              <option value="pending">{copy.statusPending}</option>
              <option value="suspended">{copy.statusSuspended}</option>
            </select>
          </label>

          <label className="bk-switch-row">
            <input
              type="checkbox"
              className="bk-checkbox"
              checked={bizForm.isSubsidiary}
              onChange={(e) => setBizForm((prev) => ({ ...prev, isSubsidiary: e.target.checked }))}
            />
            <span className="bk-switch-copy">
              <span className="bk-label">{copy.bizSubsidiaryLabel}</span>
              <span className="bk-hint">{copy.bizSubsidiaryHint}</span>
            </span>
          </label>

          <div className="bk-field">
            <span className="bk-label">{copy.bizOverridesTitle}</span>
            <span className="bk-hint">{copy.bizOverridesHint}</span>
            <div className="bk-admin-grid-2">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                className="bk-input bk-input-sand"
                placeholder={`${copy.bizOverridePlaceholder} (%)`}
                aria-label={copy.commBirthdayLabel}
                value={bizForm.commissionBirthdayPct}
                onChange={(e) =>
                  setBizForm((prev) => ({ ...prev, commissionBirthdayPct: e.target.value }))
                }
              />
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                className="bk-input bk-input-sand"
                placeholder={`${copy.bizOverridePlaceholder} (%)`}
                aria-label={copy.commChauffeurLabel}
                value={bizForm.commissionChauffeurPct}
                onChange={(e) =>
                  setBizForm((prev) => ({ ...prev, commissionChauffeurPct: e.target.value }))
                }
              />
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                className="bk-input bk-input-sand"
                placeholder={`${copy.bizOverridePlaceholder} (%)`}
                aria-label={copy.commCarLabel}
                value={bizForm.commissionCarPct}
                onChange={(e) =>
                  setBizForm((prev) => ({ ...prev, commissionCarPct: e.target.value }))
                }
              />
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                className="bk-input bk-input-sand"
                placeholder={`${copy.bizOverridePlaceholder} (%)`}
                aria-label={copy.commTicketsLabel}
                value={bizForm.commissionTicketsPct}
                onChange={(e) =>
                  setBizForm((prev) => ({ ...prev, commissionTicketsPct: e.target.value }))
                }
              />
            </div>
            <div className="bk-admin-grid-2 bk-hint-row">
              <span className="bk-hint">{lang === 'fr' ? 'Anniv. / Chauffeur' : 'Birthday / Driver'}</span>
              <span className="bk-hint">{lang === 'fr' ? 'Voiture / Billets' : 'Car / Tickets'}</span>
            </div>
          </div>

          {bizError && (
            <div className="bk-admin-alert" role="alert">
              {bizError}
            </div>
          )}

          <div className="bk-admin-sheet-actions">
            <EatsButton
              variant="off-white"
              onClick={() => setBizSheetOpen(false)}
              disabled={savingBiz}
            >
              {copy.bizCancel}
            </EatsButton>
            <EatsButton type="submit" variant="deep-green" disabled={savingBiz}>
              {savingBiz ? copy.saving : copy.bizSave}
            </EatsButton>
          </div>
        </form>
      </EatsBottomPanel>

      {/* Confirm delete demo data panel */}
      <EatsBottomPanel
        open={confirmDeleteOpen}
        title={copy.demoConfirmTitle}
        onClose={() => {
          if (!deletingDemo) setConfirmDeleteOpen(false);
        }}
      >
        <p className="bk-admin-muted">{copy.demoConfirmText}</p>
        <div className="bk-admin-sheet-actions bk-admin-sheet-actions-top">
          <EatsButton
            variant="off-white"
            onClick={() => setConfirmDeleteOpen(false)}
            disabled={deletingDemo}
          >
            {copy.bizCancel}
          </EatsButton>
          <EatsButton
            variant="deep-green"
            onClick={() => void handleDeleteDemo()}
            disabled={deletingDemo}
          >
            {deletingDemo ? copy.deletingDemo : copy.demoConfirmBtn}
          </EatsButton>
        </div>
      </EatsBottomPanel>
    </div>
  );
}
