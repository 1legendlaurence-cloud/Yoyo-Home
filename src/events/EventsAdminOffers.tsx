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
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { BookingAdminOffers } from '../booking/BookingAdminOffers';
import type { ActiveBookingServiceType, BookingBusinessDoc } from '../booking/types';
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
import { formatEventDateTimeDouala, stripDemoLabel } from './eventLogic';
import {
  cancelEventAndVoidAllTickets,
  completeEventAndCreatePayout,
} from './ticketActions';
import {
  EVENTS_LIMITS,
  type EventDoc,
  type EventOrderDoc,
  type EventStatus,
  type EventTicketTypeDoc,
} from './types';

const BIRTHDAY_ONLY: ReadonlyArray<ActiveBookingServiceType> = ['birthday'];
const DOUALA_OFFSET_MS = 60 * 60 * 1000;

interface EventsAdminOffersProps {
  lang: Lang;
  adminUid: string;
  onNotify: (msg: string) => void;
}

interface TierDraft {
  id: string | null;
  name: string;
  priceFcfa: string;
  totalQty: string;
  maxPerOrder: string;
  heldQty: number;
  soldQty: number;
  lastHoldId: string;
  isDemo: boolean;
}

interface EventFormState {
  id: string | null;
  businessId: string;
  status: EventStatus;
  title: string;
  description: string;
  venue: string;
  startsAtInput: string;
  salesCloseAtInput: string;
  photoUrl: string;
  photoUrlDraft: string;
  tiers: TierDraft[];
  removedTierIds: string[];
  totalSoldCount: number;
  totalEnteredCount: number;
  isDemo: boolean;
}

interface CancelPreview {
  event: EventDoc;
  paidOrdersCount: number;
  unpaidOrdersCount: number;
  refundTotalFcfa: number;
  loading: boolean;
}

function msToDoualaInput(ms: number): string {
  const shifted = new Date(ms + DOUALA_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(
    shifted.getUTCDate()
  )}T${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;
}

function doualaInputToDate(value: string): Date | null {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) return null;
  const parsed = new Date(`${trimmed}:00+01:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function createEmptyTier(): TierDraft {
  return {
    id: null,
    name: '',
    priceFcfa: '',
    totalQty: '50',
    maxPerOrder: '10',
    heldQty: 0,
    soldQty: 0,
    lastHoldId: '',
    isDemo: false,
  };
}

function createDefaultForm(businessId: string): EventFormState {
  const defaultStart = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const defaultClose = defaultStart - 2 * 60 * 60 * 1000;
  return {
    id: null,
    businessId,
    status: 'approved',
    title: '',
    description: '',
    venue: '',
    startsAtInput: msToDoualaInput(defaultStart),
    salesCloseAtInput: msToDoualaInput(defaultClose),
    photoUrl: '',
    photoUrlDraft: '',
    tiers: [createEmptyTier()],
    removedTierIds: [],
    totalSoldCount: 0,
    totalEnteredCount: 0,
    isDemo: false,
  };
}

export function EventsAdminOffers({
  lang,
  adminUid,
  onNotify,
}: EventsAdminOffersProps) {
  const isFr = lang === 'fr';
  const commonDict = EATS_COPY[lang];

  const [section, setSection] = useState<'events' | 'birthday'>('events');
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<EventDoc[]>([]);
  const [businesses, setBusinesses] = useState<BookingBusinessDoc[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [form, setForm] = useState<EventFormState>(() => createDefaultForm(''));
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancelPreview, setCancelPreview] = useState<CancelPreview | null>(null);
  const [cancellingEvent, setCancellingEvent] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<EventDoc | null>(null);
  const [deletingEvent, setDeletingEvent] = useState(false);

  const labels = isFr
    ? {
        title: 'Offres',
        subtitle: 'Gérez vos événements, billets et packs anniversaire.',
        tabEvents: 'Billets d’événements',
        tabBirthday: 'Packs anniversaire',
        addEvent: 'Nouvel événement',
        editEvent: 'Modifier l’événement',
        empty: 'Aucun événement pour le moment.',
        noBiz: 'Ajoutez d’abord une entreprise dans l’onglet Réglages.',
        business: 'Organisateur',
        eventTitle: 'Titre de l’événement',
        venue: 'Lieu',
        desc: 'Description',
        startsAt: 'Date et heure (Douala)',
        salesCloseAt: 'Fin des ventes (Douala)',
        photo: 'Photo de l’événement',
        uploadPhoto: 'Ajouter une photo',
        uploading: 'Envoi…',
        photoUrlPlaceholder: 'Ou collez un lien https://',
        useUrl: 'Utiliser',
        removePhoto: 'Retirer',
        tiersTitle: 'Types de billets',
        addTier: 'Ajouter un tarif',
        tierName: 'Nom (ex. Standard, VIP)',
        tierPrice: 'Prix (FCFA)',
        tierQty: 'Quantité',
        tierMax: 'Max / commande',
        tierSoldHeld: (sold: number, held: number) =>
          `${sold} vendus · ${held} réservés`,
        removeTier: 'Retirer',
        statusVisible: 'Visible',
        statusDraft: 'Masqué',
        statusCompleted: 'Terminé',
        statusCancelled: 'Annulé',
        soldCount: (sold: number, entered: number) =>
          `${sold} vendus · ${entered} entrés`,
        edit: 'Modifier',
        hide: 'Masquer',
        show: 'Afficher',
        markCompleted: 'Terminer',
        cancelEvent: 'Annuler l’événement',
        delete: 'Supprimer',
        save: 'Enregistrer',
        saving: 'Enregistrement…',
        close: 'Fermer',
        savedMsg: 'Événement enregistré.',
        shownMsg: 'Événement visible.',
        hiddenMsg: 'Événement masqué.',
        completedMsg: 'Événement marqué terminé. Paiement créé pour demain.',
        completedNoPayoutMsg: 'Événement marqué terminé. Aucun paiement à créer.',
        deletedMsg: 'Événement supprimé.',
        cancelledMsg: (refunded: number, voided: number) =>
          `Événement annulé. ${voided} billet(s) invalidé(s), ${refunded} commande(s) payée(s) à rembourser à la main.`,
        cancelConfirmTitle: 'Annuler cet événement ?',
        cancelConfirmBody:
          'Tous les billets seront invalidés et chaque commande payée sera marquée remboursée en totalité. Envoyez les remboursements à la main.',
        cancelConfirmStats: (paid: number, totalFcfa: string, unpaid: number) =>
          `${paid} commande(s) payée(s) (${totalFcfa}) · ${unpaid} commande(s) en attente`,
        cancelConfirmBtn: 'Annuler et invalider',
        deleteConfirmTitle: 'Supprimer cet événement ?',
        deleteConfirmNote: 'Supprime l’événement et ses types de billets.',
        errTitle: 'Entrez un titre d’au moins 2 caractères.',
        errVenue: 'Entrez un lieu d’au moins 2 caractères.',
        errDates: 'Entrez des dates valides (fin des ventes avant ou à la date).',
        errTiers: 'Ajoutez au moins un type de billet valide.',
        errTierStock: (name: string, min: number) =>
          `Quantité trop faible pour "${name}" (minimum ${min}).`,
        errTierRemove: (name: string) =>
          `Impossible de retirer "${name}" : des billets sont déjà vendus ou réservés.`,
        errBadUrl: 'Le lien doit commencer par https:// ou /.',
      }
    : {
        title: 'Offers',
        subtitle: 'Manage events, tickets, and birthday packages.',
        tabEvents: 'Event tickets',
        tabBirthday: 'Birthday packages',
        addEvent: 'Add event',
        editEvent: 'Edit event',
        empty: 'No events yet.',
        noBiz: 'Add a business in the Settings tab first.',
        business: 'Business',
        eventTitle: 'Event title',
        venue: 'Venue',
        desc: 'Description',
        startsAt: 'Date and time (Douala)',
        salesCloseAt: 'Sales close (Douala)',
        photo: 'Event photo',
        uploadPhoto: 'Add photo',
        uploading: 'Uploading…',
        photoUrlPlaceholder: 'Or paste an https:// link',
        useUrl: 'Use',
        removePhoto: 'Remove',
        tiersTitle: 'Ticket types',
        addTier: 'Add ticket type',
        tierName: 'Name (e.g. Regular, VIP)',
        tierPrice: 'Price (FCFA)',
        tierQty: 'Quantity',
        tierMax: 'Max / order',
        tierSoldHeld: (sold: number, held: number) =>
          `${sold} sold · ${held} held`,
        removeTier: 'Remove',
        statusVisible: 'Visible',
        statusDraft: 'Hidden',
        statusCompleted: 'Completed',
        statusCancelled: 'Cancelled',
        soldCount: (sold: number, entered: number) =>
          `${sold} sold · ${entered} entered`,
        edit: 'Edit',
        hide: 'Hide',
        show: 'Show',
        markCompleted: 'Mark completed',
        cancelEvent: 'Cancel event',
        delete: 'Delete',
        save: 'Save event',
        saving: 'Saving…',
        close: 'Close',
        savedMsg: 'Event saved.',
        shownMsg: 'Event shown.',
        hiddenMsg: 'Event hidden.',
        completedMsg: 'Event marked completed. Payout created for tomorrow.',
        completedNoPayoutMsg: 'Event marked completed. No payout owed.',
        deletedMsg: 'Event deleted.',
        cancelledMsg: (refunded: number, voided: number) =>
          `Event cancelled. ${voided} ticket(s) voided, ${refunded} paid order(s) marked refunded.`,
        cancelConfirmTitle: 'Cancel this event?',
        cancelConfirmBody:
          'All tickets will be voided and every paid order will be recorded for a full refund. Send refunds by hand outside the app.',
        cancelConfirmStats: (paid: number, totalFcfa: string, unpaid: number) =>
          `${paid} paid order(s) (${totalFcfa}) · ${unpaid} waiting order(s)`,
        cancelConfirmBtn: 'Cancel event & void tickets',
        deleteConfirmTitle: 'Delete this event?',
        deleteConfirmNote: 'Deletes the event and all of its ticket types.',
        errTitle: 'Enter a title with at least 2 characters.',
        errVenue: 'Enter a venue with at least 2 characters.',
        errDates: 'Enter valid start and sales close times.',
        errTiers: 'Add at least one valid ticket type.',
        errTierStock: (name: string, min: number) =>
          `Quantity too low for "${name}" (minimum ${min}).`,
        errTierRemove: (name: string) =>
          `Cannot remove "${name}" while tickets are sold or held.`,
        errBadUrl: 'Link must start with https:// or /.',
      };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [eventsSnap, bizSnap] = await Promise.all([
        getDocs(query(collection(db, 'events'), limit(100))),
        getDocs(query(collection(db, 'bookingBusinesses'), limit(100))),
      ]);
      const nextEvents = eventsSnap.docs
        .map((snap) => ({
          id: snap.id,
          ...(snap.data() as Omit<EventDoc, 'id'>),
        }))
        .sort((a, b) => b.startsAt.toMillis() - a.startsAt.toMillis());
      setEvents(nextEvents);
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
        handleFirestoreError(error, OperationType.LIST, 'events');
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

  const openAdd = () => {
    setFormError(null);
    setPhotoError(null);
    setForm(createDefaultForm(businesses[0]?.id || ''));
    setSheetOpen(true);
  };

  const openEdit = async (ev: EventDoc) => {
    setFormError(null);
    setPhotoError(null);
    setLoadingEdit(true);
    setSheetOpen(true);
    setForm({
      id: ev.id,
      businessId: ev.businessId,
      status: ev.status,
      title: ev.title,
      description: ev.description,
      venue: ev.venue,
      startsAtInput: msToDoualaInput(ev.startsAt.toMillis()),
      salesCloseAtInput: msToDoualaInput(ev.salesCloseAt.toMillis()),
      photoUrl: ev.photoUrl || '',
      photoUrlDraft: '',
      tiers: [],
      removedTierIds: [],
      totalSoldCount: ev.totalSoldCount,
      totalEnteredCount: ev.totalEnteredCount,
      isDemo: ev.isDemo === true,
    });
    try {
      const tiersSnap = await getDocs(
        query(collection(db, 'events', ev.id, 'ticketTypes'), limit(50))
      );
      const loadedTiers: TierDraft[] = tiersSnap.docs
        .map((snap) => {
          const data = snap.data() as Omit<EventTicketTypeDoc, 'id'>;
          return {
            id: snap.id,
            name: data.name,
            priceFcfa: String(data.priceFcfa),
            totalQty: String(data.totalQty),
            maxPerOrder: String(data.maxPerOrder),
            heldQty: data.heldQty,
            soldQty: data.soldQty,
            lastHoldId: data.lastHoldId || '',
            isDemo: data.isDemo === true,
            sortOrder: data.sortOrder,
          };
        })
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(({ sortOrder: _ignore, ...rest }) => rest);

      setForm((prev) => ({
        ...prev,
        tiers: loadedTiers.length > 0 ? loadedTiers : [createEmptyTier()],
      }));
    } catch {
      setFormError(commonDict.error_generic);
    } finally {
      setLoadingEdit(false);
    }
  };

  const handleUploadPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const url = await uploadResizedWebpPhoto(
        file,
        `events/${form.businessId || 'general'}/${Date.now()}.webp`,
        lang
      );
      setForm((prev) => ({ ...prev, photoUrl: url }));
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

  const handleUsePhotoUrl = () => {
    const trimmed = form.photoUrlDraft.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
      setPhotoError(labels.errBadUrl);
      return;
    }
    setPhotoError(null);
    setForm((prev) => ({
      ...prev,
      photoUrl: trimmed.slice(0, 500),
      photoUrlDraft: '',
    }));
  };

  const updateTierField = (
    idx: number,
    key: 'name' | 'priceFcfa' | 'totalQty' | 'maxPerOrder',
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      tiers: prev.tiers.map((t, i) => (i === idx ? { ...t, [key]: value } : t)),
    }));
  };

  const handleRemoveTier = (idx: number) => {
    const target = form.tiers[idx];
    if (!target) return;
    if (target.soldQty > 0 || target.heldQty > 0) {
      setFormError(labels.errTierRemove(target.name || `#${idx + 1}`));
      return;
    }
    setFormError(null);
    setForm((prev) => ({
      ...prev,
      tiers: prev.tiers.filter((_, i) => i !== idx),
      removedTierIds: target.id ? [...prev.removedTierIds, target.id] : prev.removedTierIds,
    }));
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const biz = businesses.find((b) => b.id === form.businessId);
    if (!biz) {
      setFormError(labels.noBiz);
      return;
    }

    const cleanTitle = form.title.trim().slice(0, EVENTS_LIMITS.titleMax);
    if (cleanTitle.length < EVENTS_LIMITS.titleMin) {
      setFormError(labels.errTitle);
      return;
    }

    const cleanVenue = form.venue.trim().slice(0, EVENTS_LIMITS.venueMax);
    if (cleanVenue.length < EVENTS_LIMITS.venueMin) {
      setFormError(labels.errVenue);
      return;
    }

    const startsAtDate = doualaInputToDate(form.startsAtInput);
    const salesCloseDate = doualaInputToDate(form.salesCloseAtInput);
    if (!startsAtDate || !salesCloseDate || salesCloseDate.getTime() > startsAtDate.getTime()) {
      setFormError(labels.errDates);
      return;
    }

    if (form.tiers.length === 0) {
      setFormError(labels.errTiers);
      return;
    }

    const validatedTiers: Array<{
      draft: TierDraft;
      name: string;
      priceFcfa: number;
      totalQty: number;
      maxPerOrder: number;
    }> = [];

    for (const tier of form.tiers) {
      const name = tier.name.trim().slice(0, EVENTS_LIMITS.ticketNameMax);
      const priceFcfa = Number(tier.priceFcfa.trim());
      const totalQty = Number(tier.totalQty.trim());
      const maxPerOrder = Number(tier.maxPerOrder.trim());

      if (
        name.length < EVENTS_LIMITS.ticketNameMin ||
        !Number.isInteger(priceFcfa) ||
        priceFcfa < 0 ||
        priceFcfa > EVENTS_LIMITS.maxFcfa ||
        !Number.isInteger(totalQty) ||
        totalQty < 0 ||
        totalQty > EVENTS_LIMITS.maxTicketQty ||
        !Number.isInteger(maxPerOrder) ||
        maxPerOrder < 1 ||
        maxPerOrder > EVENTS_LIMITS.maxTicketsPerOrder
      ) {
        setFormError(labels.errTiers);
        return;
      }

      const minStock = tier.heldQty + tier.soldQty;
      if (totalQty < minStock) {
        setFormError(labels.errTierStock(name, minStock));
        return;
      }

      validatedTiers.push({ draft: tier, name, priceFcfa, totalQty, maxPerOrder });
    }

    const lowestPriceFcfa = Math.min(...validatedTiers.map((t) => t.priceFcfa));

    setSaving(true);
    try {
      const eventRef = form.id ? doc(db, 'events', form.id) : doc(collection(db, 'events'));
      const eventId = eventRef.id;

      const eventPayload = {
        businessId: biz.id,
        businessName: biz.name,
        businessApproved: biz.status === 'approved',
        title: cleanTitle,
        description: form.description.trim().slice(0, EVENTS_LIMITS.descMax),
        photoUrl: form.photoUrl.trim().slice(0, 500),
        venue: cleanVenue,
        startsAt: Timestamp.fromDate(startsAtDate),
        salesCloseAt: Timestamp.fromDate(salesCloseDate),
        lowestPriceFcfa,
        status: form.status,
        totalSoldCount: form.totalSoldCount,
        totalEnteredCount: Math.min(form.totalEnteredCount, form.totalSoldCount),
        isDemo: form.isDemo,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      };

      if (form.id) {
        await updateDoc(eventRef, eventPayload);
      } else {
        await setDoc(eventRef, {
          ...eventPayload,
          createdByUid: adminUid,
          createdAt: serverTimestamp(),
        });
      }

      const batch = writeBatch(db);
      for (const removedId of form.removedTierIds) {
        batch.delete(doc(db, 'events', eventId, 'ticketTypes', removedId));
      }

      validatedTiers.forEach((item, idx) => {
        if (item.draft.id) {
          batch.update(doc(db, 'events', eventId, 'ticketTypes', item.draft.id), {
            name: item.name,
            priceFcfa: item.priceFcfa,
            totalQty: item.totalQty,
            maxPerOrder: item.maxPerOrder,
            sortOrder: idx,
            updatedAt: serverTimestamp(),
          });
        } else {
          const ttRef = doc(collection(db, 'events', eventId, 'ticketTypes'));
          batch.set(ttRef, {
            eventId,
            name: item.name,
            priceFcfa: item.priceFcfa,
            totalQty: item.totalQty,
            heldQty: 0,
            soldQty: 0,
            maxPerOrder: item.maxPerOrder,
            sortOrder: idx,
            lastHoldId: '',
            isDemo: form.isDemo,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });

      await batch.commit();
      setSheetOpen(false);
      await loadData();
      onNotify(labels.savedMsg);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'events');
      } catch {
        // Logged
      }
      setFormError(commonDict.error_generic);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (ev: EventDoc) => {
    if (ev.status === 'completed' || ev.status === 'cancelled') return;
    const nextStatus: EventStatus = ev.status === 'approved' ? 'draft' : 'approved';
    setBusyId(ev.id);
    try {
      await updateDoc(doc(db, 'events', ev.id), {
        status: nextStatus,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      });
      setEvents((prev) =>
        prev.map((item) => (item.id === ev.id ? { ...item, status: nextStatus } : item))
      );
      onNotify(nextStatus === 'approved' ? labels.shownMsg : labels.hiddenMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkCompleted = async (ev: EventDoc) => {
    setBusyId(ev.id);
    try {
      const result = await completeEventAndCreatePayout(ev.id);
      setEvents((prev) =>
        prev.map((item) => (item.id === ev.id ? { ...item, status: 'completed' } : item))
      );
      onNotify(
        result.payoutCreated
          ? `${labels.completedMsg} (${formatFcfa(result.amountOwedFcfa)})`
          : labels.completedNoPayoutMsg
      );
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyId(null);
    }
  };

  const openCancelPreview = async (ev: EventDoc) => {
    setCancelPreview({
      event: ev,
      paidOrdersCount: 0,
      unpaidOrdersCount: 0,
      refundTotalFcfa: 0,
      loading: true,
    });
    try {
      const snap = await getDocs(
        query(collection(db, 'eventOrders'), where('eventId', '==', ev.id), limit(500))
      );
      let paid = 0;
      let unpaid = 0;
      let totalFcfa = 0;
      snap.docs.forEach((d) => {
        const order = d.data() as EventOrderDoc;
        if (order.status === 'paid') {
          paid += 1;
          totalFcfa += order.totalFcfa;
        } else if (order.status === 'held' || order.status === 'payment_submitted') {
          unpaid += 1;
        }
      });
      setCancelPreview({
        event: ev,
        paidOrdersCount: paid,
        unpaidOrdersCount: unpaid,
        refundTotalFcfa: totalFcfa,
        loading: false,
      });
    } catch {
      setCancelPreview((prev) => (prev ? { ...prev, loading: false } : null));
    }
  };

  const handleConfirmCancelEvent = async () => {
    if (!cancelPreview) return;
    setCancellingEvent(true);
    try {
      const result = await cancelEventAndVoidAllTickets(cancelPreview.event.id);
      setEvents((prev) =>
        prev.map((item) =>
          item.id === cancelPreview.event.id ? { ...item, status: 'cancelled' } : item
        )
      );
      setCancelPreview(null);
      onNotify(labels.cancelledMsg(result.refundedOrdersCount, result.voidedTicketsCount));
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setCancellingEvent(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingEvent(true);
    try {
      const tiersSnap = await getDocs(
        query(collection(db, 'events', deleteTarget.id, 'ticketTypes'), limit(50))
      );
      if (!tiersSnap.empty) {
        const batch = writeBatch(db);
        tiersSnap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
      await deleteDoc(doc(db, 'events', deleteTarget.id));
      setEvents((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      onNotify(labels.deletedMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setDeletingEvent(false);
    }
  };

  const statusChip = (status: EventStatus) => {
    if (status === 'approved') return { label: labels.statusVisible, variant: 'green' as const };
    if (status === 'completed') return { label: labels.statusCompleted, variant: 'lime' as const };
    if (status === 'cancelled') return { label: labels.statusCancelled, variant: 'muted' as const };
    return { label: labels.statusDraft, variant: 'muted' as const };
  };

  return (
    <div className="bk-admin-stack">
      <div className="bk-admin-page-head">
        <h1 className="bk-space-title">{labels.title}</h1>
        <p className="bk-admin-subtitle">{labels.subtitle}</p>
      </div>

      {/* Sub-switch: Event tickets vs Birthday packages */}
      <div className="bk-filter-bar">
        <button
          type="button"
          className={`bk-filter-pill ${section === 'events' ? 'is-active' : ''}`}
          onClick={() => setSection('events')}
        >
          {labels.tabEvents}
        </button>
        <button
          type="button"
          className={`bk-filter-pill ${section === 'birthday' ? 'is-active' : ''}`}
          onClick={() => setSection('birthday')}
        >
          {labels.tabBirthday}
        </button>
      </div>

      {section === 'birthday' ? (
        <BookingAdminOffers
          lang={lang}
          adminUid={adminUid}
          onNotify={onNotify}
          allowedTypes={BIRTHDAY_ONLY}
          hideHeader
        />
      ) : loading ? (
        <div className="bk-admin-stack">
          <EatsSkeleton height="44px" width="40%" />
          <EatsSkeleton height="160px" />
        </div>
      ) : (
        <div className="bk-admin-stack">
          <div className="bk-admin-section-row">
            <h2 className="bk-admin-section-title">{labels.tabEvents}</h2>
            <EatsButton variant="primary" onClick={openAdd} disabled={businesses.length === 0}>
              {labels.addEvent}
            </EatsButton>
          </div>

          {businesses.length === 0 && (
            <EatsCard variant="lime" className="bk-admin-card">
              <p className="bk-admin-muted">{labels.noBiz}</p>
            </EatsCard>
          )}

          {events.length === 0 ? (
            <EatsCard variant="sand" className="bk-space-empty">
              <p className="bk-space-empty-text">{labels.empty}</p>
            </EatsCard>
          ) : (
            <div className="bk-biz-list">
              {events.map((ev) => {
                const chip = statusChip(ev.status);
                const isBusy = busyId === ev.id;
                const canToggle = ev.status === 'approved' || ev.status === 'draft';
                const canComplete = ev.status === 'approved' || ev.status === 'draft';
                const canCancel = ev.status !== 'cancelled' && ev.status !== 'completed';
                return (
                  <EatsCard key={ev.id} variant="sand" className="bk-admin-card">
                    <div className="bk-admin-offer-row">
                      <div className="bk-admin-offer-thumb">
                        {ev.photoUrl ? (
                          <img src={ev.photoUrl} alt={ev.title} className="bk-offer-img" />
                        ) : (
                          <EatsImagePlaceholder className="bk-offer-placeholder" />
                        )}
                      </div>
                      <div className="bk-admin-offer-info">
                        <div className="bk-biz-chips">
                          <EatsChip variant={chip.variant}>{chip.label}</EatsChip>
                          <EatsChip variant="sand">
                            {labels.soldCount(ev.totalSoldCount, ev.totalEnteredCount)}
                          </EatsChip>
                        </div>
                        <p className="bk-biz-name">{stripDemoLabel(ev.title)}</p>
                        <p className="bk-biz-meta">
                          {stripDemoLabel(ev.businessName)} · {stripDemoLabel(ev.venue)}
                        </p>
                        <p className="bk-biz-meta">
                          {formatEventDateTimeDouala(ev.startsAt.toMillis(), lang)}
                        </p>
                        <p className="bk-offer-price">
                          {commonDict.ev_from_price.replace(
                            '{price}',
                            formatFcfa(ev.lowestPriceFcfa)
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="bk-biz-actions">
                      <EatsButton
                        variant="off-white"
                        onClick={() => void openEdit(ev)}
                        disabled={isBusy}
                      >
                        {labels.edit}
                      </EatsButton>
                      {canToggle && (
                        <EatsButton
                          variant="secondary"
                          onClick={() => void handleToggleVisibility(ev)}
                          disabled={isBusy}
                        >
                          {ev.status === 'approved' ? labels.hide : labels.show}
                        </EatsButton>
                      )}
                      {canComplete && (
                        <EatsButton
                          variant="deep-green"
                          onClick={() => void handleMarkCompleted(ev)}
                          disabled={isBusy}
                        >
                          {labels.markCompleted}
                        </EatsButton>
                      )}
                      {canCancel && (
                        <EatsButton
                          variant="secondary"
                          onClick={() => void openCancelPreview(ev)}
                          disabled={isBusy}
                        >
                          {labels.cancelEvent}
                        </EatsButton>
                      )}
                      <EatsButton
                        variant="secondary"
                        onClick={() => setDeleteTarget(ev)}
                        disabled={isBusy}
                      >
                        {labels.delete}
                      </EatsButton>
                    </div>
                  </EatsCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit event sheet */}
      <EatsBottomPanel
        open={sheetOpen}
        title={form.id ? labels.editEvent : labels.addEvent}
        onClose={() => {
          if (!saving) setSheetOpen(false);
        }}
      >
        {loadingEdit ? (
          <div className="bk-admin-stack">
            <EatsSkeleton height="48px" />
            <EatsSkeleton height="120px" />
          </div>
        ) : (
          <form className="bk-admin-form" onSubmit={handleSave} noValidate>
            <label className="bk-field">
              <span className="bk-label">{labels.business}</span>
              <select
                className="bk-input bk-input-sand"
                value={form.businessId}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, businessId: e.target.value }))
                }
              >
                {businesses.map((biz) => (
                  <option key={biz.id} value={biz.id}>
                    {biz.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="bk-field">
              <span className="bk-label">{labels.eventTitle}</span>
              <input
                type="text"
                className="bk-input bk-input-sand"
                maxLength={EVENTS_LIMITS.titleMax}
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                required
              />
            </label>

            <label className="bk-field">
              <span className="bk-label">{labels.venue}</span>
              <input
                type="text"
                className="bk-input bk-input-sand"
                maxLength={EVENTS_LIMITS.venueMax}
                value={form.venue}
                onChange={(e) => setForm((prev) => ({ ...prev, venue: e.target.value }))}
                required
              />
            </label>

            <div className="bk-admin-grid-2">
              <label className="bk-field">
                <span className="bk-label">{labels.startsAt}</span>
                <input
                  type="datetime-local"
                  className="bk-input bk-input-sand"
                  value={form.startsAtInput}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, startsAtInput: e.target.value }))
                  }
                  required
                />
              </label>
              <label className="bk-field">
                <span className="bk-label">{labels.salesCloseAt}</span>
                <input
                  type="datetime-local"
                  className="bk-input bk-input-sand"
                  value={form.salesCloseAtInput}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, salesCloseAtInput: e.target.value }))
                  }
                  required
                />
              </label>
            </div>

            <label className="bk-field">
              <span className="bk-label">{labels.desc}</span>
              <textarea
                className="bk-input bk-input-sand bk-textarea"
                rows={3}
                maxLength={EVENTS_LIMITS.descMax}
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
              />
            </label>

            {/* Single event photo */}
            <div className="bk-field">
              <span className="bk-label">{labels.photo}</span>
              {form.photoUrl && (
                <div className="bk-photo-list">
                  <div className="bk-photo-item">
                    <img src={form.photoUrl} alt="" className="bk-offer-img" />
                    <button
                      type="button"
                      className="bk-photo-remove"
                      onClick={() => setForm((prev) => ({ ...prev, photoUrl: '' }))}
                    >
                      {labels.removePhoto}
                    </button>
                  </div>
                </div>
              )}

              {!form.photoUrl && (
                <>
                  <label className="yoyo-btn yoyo-btn-off-white bk-upload-label">
                    <span>{uploadingPhoto ? labels.uploading : labels.uploadPhoto}</span>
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
                      placeholder={labels.photoUrlPlaceholder}
                      value={form.photoUrlDraft}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, photoUrlDraft: e.target.value }))
                      }
                    />
                    <EatsButton variant="secondary" onClick={handleUsePhotoUrl}>
                      {labels.useUrl}
                    </EatsButton>
                  </div>
                </>
              )}

              {photoError && <div className="bk-admin-alert">{photoError}</div>}
            </div>

            {/* Ticket types editor */}
            <div className="bk-field">
              <div className="bk-admin-section-row">
                <span className="bk-label">{labels.tiersTitle}</span>
                <EatsButton
                  variant="secondary"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      tiers: [...prev.tiers, createEmptyTier()],
                    }))
                  }
                >
                  {labels.addTier}
                </EatsButton>
              </div>

              <div className="ev-tier-editor-list">
                {form.tiers.map((tier, idx) => (
                  <div key={tier.id || `new-${idx}`} className="ev-tier-editor-card">
                    <div className="ev-tier-editor-head">
                      <span className="bk-hint">
                        {tier.soldQty > 0 || tier.heldQty > 0
                          ? labels.tierSoldHeld(tier.soldQty, tier.heldQty)
                          : `#${idx + 1}`}
                      </span>
                      {form.tiers.length > 1 && (
                        <button
                          type="button"
                          className="ev-tier-remove-btn"
                          onClick={() => handleRemoveTier(idx)}
                        >
                          {labels.removeTier}
                        </button>
                      )}
                    </div>

                    <label className="bk-field">
                      <span className="bk-hint">{labels.tierName}</span>
                      <input
                        type="text"
                        className="bk-input"
                        maxLength={EVENTS_LIMITS.ticketNameMax}
                        value={tier.name}
                        onChange={(e) => updateTierField(idx, 'name', e.target.value)}
                        required
                      />
                    </label>

                    <div className="bk-admin-grid-3">
                      <label className="bk-field">
                        <span className="bk-hint">{labels.tierPrice}</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          className="bk-input"
                          value={tier.priceFcfa}
                          onChange={(e) => updateTierField(idx, 'priceFcfa', e.target.value)}
                          required
                        />
                      </label>
                      <label className="bk-field">
                        <span className="bk-hint">{labels.tierQty}</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={tier.heldQty + tier.soldQty}
                          max={EVENTS_LIMITS.maxTicketQty}
                          className="bk-input"
                          value={tier.totalQty}
                          onChange={(e) => updateTierField(idx, 'totalQty', e.target.value)}
                          required
                        />
                      </label>
                      <label className="bk-field">
                        <span className="bk-hint">{labels.tierMax}</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={EVENTS_LIMITS.maxTicketsPerOrder}
                          className="bk-input"
                          value={tier.maxPerOrder}
                          onChange={(e) => updateTierField(idx, 'maxPerOrder', e.target.value)}
                          required
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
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
                {labels.close}
              </EatsButton>
              <EatsButton type="submit" variant="deep-green" disabled={saving || uploadingPhoto}>
                {saving ? labels.saving : labels.save}
              </EatsButton>
            </div>
          </form>
        )}
      </EatsBottomPanel>

      {/* Cancel event confirmation */}
      <EatsBottomPanel
        open={cancelPreview !== null}
        title={labels.cancelConfirmTitle}
        onClose={() => {
          if (!cancellingEvent) setCancelPreview(null);
        }}
      >
        {cancelPreview && (
          <div className="bk-admin-stack">
            <p className="bk-biz-name">{stripDemoLabel(cancelPreview.event.title)}</p>
            <p className="bk-admin-muted">{labels.cancelConfirmBody}</p>
            {cancelPreview.loading ? (
              <EatsSkeleton height="44px" />
            ) : (
              <EatsCard variant="lime" className="bk-admin-card">
                <p className="bk-label">
                  {labels.cancelConfirmStats(
                    cancelPreview.paidOrdersCount,
                    formatFcfa(cancelPreview.refundTotalFcfa),
                    cancelPreview.unpaidOrdersCount
                  )}
                </p>
              </EatsCard>
            )}
            <div className="bk-admin-sheet-actions">
              <EatsButton
                variant="off-white"
                onClick={() => setCancelPreview(null)}
                disabled={cancellingEvent}
              >
                {labels.close}
              </EatsButton>
              <EatsButton
                variant="primary"
                onClick={() => void handleConfirmCancelEvent()}
                disabled={cancellingEvent || cancelPreview.loading}
              >
                {labels.cancelConfirmBtn}
              </EatsButton>
            </div>
          </div>
        )}
      </EatsBottomPanel>

      {/* Delete confirmation */}
      <EatsBottomPanel
        open={deleteTarget !== null}
        title={labels.deleteConfirmTitle}
        onClose={() => {
          if (!deletingEvent) setDeleteTarget(null);
        }}
      >
        <div className="bk-admin-stack">
          <p className="bk-biz-name">{deleteTarget ? stripDemoLabel(deleteTarget.title) : ''}</p>
          <p className="bk-admin-muted">{labels.deleteConfirmNote}</p>
          <div className="bk-admin-sheet-actions">
            <EatsButton
              variant="off-white"
              onClick={() => setDeleteTarget(null)}
              disabled={deletingEvent}
            >
              {labels.close}
            </EatsButton>
            <EatsButton
              variant="deep-green"
              onClick={() => void handleConfirmDelete()}
              disabled={deletingEvent}
            >
              {labels.delete}
            </EatsButton>
          </div>
        </div>
      </EatsBottomPanel>
    </div>
  );
}
