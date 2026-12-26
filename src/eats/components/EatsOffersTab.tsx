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
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { Plus } from 'lucide-react';
import type { Lang } from '../../yoyo';
import { EATS_COPY } from '../dictionary';
import { db } from '../firebase';
import { formatFcfa } from '../format';
import type { DiscountCodeDoc, DiscountType, RestaurantDoc } from '../types';
import { EatsBottomPanel, EatsButton, EatsCard, EatsChip, EatsSkeleton } from './BaseUi';

interface EatsOffersTabProps {
  lang: Lang;
  restaurant: RestaurantDoc;
  onNotify: (msg: string) => void;
}

function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function EatsOffersTab({ lang, restaurant, onNotify }: EatsOffersTabProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';

  const [codes, setCodes] = useState<DiscountCodeDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);

  const [codeText, setCodeText] = useState('');
  const [type, setType] = useState<DiscountType>('percent');
  const [value, setValue] = useState('10');
  const [startDate, setStartDate] = useState(() => toDateInputValue(new Date()));
  const [endDate, setEndDate] = useState(() => {
    const next = new Date();
    next.setDate(next.getDate() + 30);
    return toDateInputValue(next);
  });
  const [minOrder, setMinOrder] = useState('0');
  const [useLimit, setUseLimit] = useState('100');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const copy = isFr
    ? {
        title: 'Codes promo',
        addBtn: 'Nouveau code',
        empty: 'Aucun code promo pour le moment.',
        codeLabel: 'Code (lettres et chiffres)',
        typeLabel: 'Type',
        typePercent: 'Pourcentage (%)',
        typeFixed: 'Montant fixe (FCFA)',
        valueLabel: 'Valeur',
        startLabel: 'Date de début',
        endLabel: 'Date de fin',
        minOrderLabel: 'Commande minimum (FCFA)',
        limitLabel: 'Nombre max d’utilisations',
        save: 'Créer le code',
        saving: 'Enregistrement…',
        cancel: 'Annuler',
        active: 'Actif',
        inactive: 'Inactif',
        turnOn: 'Activer',
        turnOff: 'Désactiver',
        usedOf: (used: number, max: number) => `Utilisé ${used} / ${max}`,
        saved: 'Code enregistré.',
        badCode: 'Utilisez 2 à 32 lettres majuscules, chiffres, - ou _.',
        existsCode: 'Ce code existe déjà.',
        badValue: 'Entrez une valeur valide.',
        badDates: 'La date de fin doit être après la date de début.',
      }
    : {
        title: 'Discount codes',
        addBtn: 'New code',
        empty: 'No discount codes yet.',
        codeLabel: 'Code (letters and numbers)',
        typeLabel: 'Type',
        typePercent: 'Percent (%)',
        typeFixed: 'Fixed amount (FCFA)',
        valueLabel: 'Value',
        startLabel: 'Start date',
        endLabel: 'End date',
        minOrderLabel: 'Minimum order (FCFA)',
        limitLabel: 'Use limit',
        save: 'Create code',
        saving: 'Saving…',
        cancel: 'Cancel',
        active: 'Active',
        inactive: 'Off',
        turnOn: 'Turn on',
        turnOff: 'Turn off',
        usedOf: (used: number, max: number) => `Used ${used} / ${max}`,
        saved: 'Code saved.',
        badCode: 'Use 2 to 32 letters, numbers, - or _.',
        existsCode: 'This code already exists.',
        badValue: 'Enter a valid value.',
        badDates: 'End date must be after start date.',
      };

  const loadCodes = useCallback(async () => {
    try {
      const snap = await getDocs(
        query(collection(db, 'restaurants', restaurant.id, 'discountCodes'), limit(100))
      );
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DiscountCodeDoc, 'id'>),
      }));
      rows.sort((a, b) => a.code.localeCompare(b.code));
      setCodes(rows);
    } catch {
      onNotify(dict.error_generic);
    } finally {
      setLoading(false);
    }
  }, [dict.error_generic, onNotify, restaurant.id]);

  useEffect(() => {
    void loadCodes();
  }, [loadCodes]);

  const handleToggleActive = async (item: DiscountCodeDoc) => {
    try {
      await updateDoc(
        doc(db, 'restaurants', restaurant.id, 'discountCodes', item.id),
        {
          isActive: !item.isActive,
          updatedAt: serverTimestamp(),
        }
      );
      setCodes((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, isActive: !c.isActive } : c))
      );
      onNotify(copy.saved);
    } catch {
      onNotify(dict.error_generic);
    }
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const cleanedCode = codeText.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{2,32}$/.test(cleanedCode)) {
      setFormError(copy.badCode);
      return;
    }

    const numVal = Math.round(Number(value));
    if (
      !Number.isFinite(numVal) ||
      numVal <= 0 ||
      (type === 'percent' && numVal > 100) ||
      (type === 'fixed' && numVal > 500000)
    ) {
      setFormError(copy.badValue);
      return;
    }

    const startObj = new Date(`${startDate}T00:00:00`);
    const endObj = new Date(`${endDate}T23:59:59`);
    if (Number.isNaN(startObj.getTime()) || Number.isNaN(endObj.getTime()) || endObj <= startObj) {
      setFormError(copy.badDates);
      return;
    }

    const safeMin = Math.min(500000, Math.max(0, Math.round(Number(minOrder) || 0)));
    const safeLimit = Math.min(100000, Math.max(1, Math.round(Number(useLimit) || 1)));

    setSaving(true);
    try {
      const codeRef = doc(db, 'restaurants', restaurant.id, 'discountCodes', cleanedCode);
      const existing = await getDoc(codeRef);
      if (existing.exists()) {
        setFormError(copy.existsCode);
        return;
      }

      await setDoc(codeRef, {
        restaurantId: restaurant.id,
        code: cleanedCode,
        type,
        value: numVal,
        startsAt: Timestamp.fromDate(startObj),
        endsAt: Timestamp.fromDate(endObj),
        minOrderAmount: safeMin,
        useLimit: safeLimit,
        usedCount: 0,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setCodeText('');
      setPanelOpen(false);
      onNotify(copy.saved);
      await loadCodes();
    } catch {
      setFormError(dict.error_generic);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="eats-dash-list" aria-busy="true">
        <EatsCard variant="sand" className="eats-dash-order-card">
          <EatsSkeleton height="24px" width="45%" />
          <EatsSkeleton height="48px" width="100%" />
        </EatsCard>
      </div>
    );
  }

  return (
    <div className="eats-mtab">
      <div className="eats-admin-header">
        <p className="eats-menu-category-title">{copy.title}</p>
        <button
          type="button"
          className="eats-admin-toggle-btn"
          onClick={() => {
            setFormError(null);
            setPanelOpen(true);
          }}
        >
          <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
          <span>{copy.addBtn}</span>
        </button>
      </div>

      {codes.length === 0 ? (
        <EatsCard variant="sand" className="eats-checkout-card">
          <p className="eats-home-empty-text">{copy.empty}</p>
        </EatsCard>
      ) : (
        <div className="eats-dash-list">
          {codes.map((item) => (
            <EatsCard key={item.id} variant="sand" className="eats-admin-rest-card">
              <div className="eats-dash-order-top w-full">
                <div className="eats-dash-order-id">
                  <span className="eats-dish-name">{item.code}</span>
                  <span className="eats-home-card-time">
                    {item.type === 'percent' ? `${item.value}%` : formatFcfa(item.value)} ·{' '}
                    {copy.usedOf(item.usedCount, item.useLimit)}
                  </span>
                </div>
                <EatsChip variant={item.isActive ? 'lime' : 'muted'}>
                  {item.isActive ? copy.active : copy.inactive}
                </EatsChip>
              </div>

              <button
                type="button"
                className="eats-copy-btn"
                onClick={() => void handleToggleActive(item)}
              >
                {item.isActive ? copy.turnOff : copy.turnOn}
              </button>
            </EatsCard>
          ))}
        </div>
      )}

      <EatsBottomPanel
        open={panelOpen}
        title={copy.addBtn}
        onClose={() => setPanelOpen(false)}
      >
        <form className="eats-checkout-form" onSubmit={handleCreate} noValidate>
          <div className="eats-field">
            <label htmlFor="offer-code" className="eats-field-label">
              {copy.codeLabel}
            </label>
            <input
              id="offer-code"
              type="text"
              className="eats-input"
              maxLength={32}
              value={codeText}
              onChange={(e) => setCodeText(e.target.value)}
            />
          </div>

          <div className="eats-field">
            <span className="eats-field-label">{copy.typeLabel}</span>
            <div className="eats-admin-two-col">
              <button
                type="button"
                className={`eats-payment-option ${type === 'percent' ? 'is-selected' : ''}`}
                onClick={() => setType('percent')}
              >
                <span className="eats-payment-dot" aria-hidden="true" />
                <span className="eats-payment-label">{copy.typePercent}</span>
              </button>
              <button
                type="button"
                className={`eats-payment-option ${type === 'fixed' ? 'is-selected' : ''}`}
                onClick={() => setType('fixed')}
              >
                <span className="eats-payment-dot" aria-hidden="true" />
                <span className="eats-payment-label">{copy.typeFixed}</span>
              </button>
            </div>
          </div>

          <div className="eats-admin-two-col">
            <div className="eats-field">
              <label htmlFor="offer-value" className="eats-field-label">
                {copy.valueLabel}
              </label>
              <input
                id="offer-value"
                type="number"
                min={1}
                max={type === 'percent' ? 100 : 500000}
                className="eats-input"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </div>

            <div className="eats-field">
              <label htmlFor="offer-limit" className="eats-field-label">
                {copy.limitLabel}
              </label>
              <input
                id="offer-limit"
                type="number"
                min={1}
                max={100000}
                className="eats-input"
                value={useLimit}
                onChange={(e) => setUseLimit(e.target.value)}
              />
            </div>
          </div>

          <div className="eats-field">
            <label htmlFor="offer-min" className="eats-field-label">
              {copy.minOrderLabel}
            </label>
            <input
              id="offer-min"
              type="number"
              min={0}
              max={500000}
              className="eats-input"
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
            />
          </div>

          <div className="eats-admin-two-col">
            <div className="eats-field">
              <label htmlFor="offer-start" className="eats-field-label">
                {copy.startLabel}
              </label>
              <input
                id="offer-start"
                type="date"
                className="eats-input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="eats-field">
              <label htmlFor="offer-end" className="eats-field-label">
                {copy.endLabel}
              </label>
              <input
                id="offer-end"
                type="date"
                className="eats-input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {formError && (
            <p className="eats-field-error" role="alert">
              {formError}
            </p>
          )}

          <div className="eats-sheet-actions">
            <EatsButton type="submit" variant="primary" fullWidth disabled={saving}>
              {saving ? copy.saving : copy.save}
            </EatsButton>
            <EatsButton variant="secondary" fullWidth onClick={() => setPanelOpen(false)}>
              {copy.cancel}
            </EatsButton>
          </div>
        </form>
      </EatsBottomPanel>
    </div>
  );
}
