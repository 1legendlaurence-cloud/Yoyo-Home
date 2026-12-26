import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { EatsButton, EatsCard } from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db } from '../eats/firebase';
import { formatFcfa, isValidCameroonPhone } from '../eats/format';
import { markFirstBookingForInstallPrompt } from '../pwa/usePWAInstall';
import type { Lang } from '../yoyo';
import { stripDemoLabel } from '../events/eventLogic';
import {
  addDaysToDateKey,
  countInclusiveDays,
  getTodayDoualaKey,
  listDateRangeKeys,
} from './bookingLogic';
import { createBookingRequest, CreateBookingError } from './createBooking';
import { saveBookingRef } from './savedBookings';
import { BOOKING_LIMITS, type BookingDateLockDoc, type BookingOfferDoc } from './types';

interface BookingFormProps {
  lang: Lang;
  offer: BookingOfferDoc;
  onBack: () => void;
  onSubmitted: (privateToken: string) => void;
}

function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14.8 5.2a1.4 1.4 0 0 1 0 2L10 12l4.8 4.8a1.4 1.4 0 0 1-2 2l-5.8-5.8a1.4 1.4 0 0 1 0-2l5.8-5.8a1.4 1.4 0 0 1 2 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function BookingForm({ lang, offer, onBack, onSubmitted }: BookingFormProps) {
  const dict = EATS_COPY[lang];
  const today = getTodayDoualaKey();
  const isBirthday = offer.bookingType === 'birthday';
  const isChauffeur = offer.bookingType === 'chauffeur';
  const isCar = offer.bookingType === 'car';

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [daysCount, setDaysCount] = useState(1);
  const [startTime, setStartTime] = useState('08:00');
  const [place, setPlace] = useState('');
  const [message, setMessage] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch active date locks for Chauffeur and Car rental
  useEffect(() => {
    if (isBirthday) {
      setBlockedDates([]);
      return;
    }
    let active = true;
    const loadLocks = async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'bookingDateLocks'),
            where('isActive', '==', true),
            limit(200)
          )
        );
        if (!active) return;
        const dates = snap.docs
          .map((d) => d.data() as BookingDateLockDoc)
          .filter((item) => item.offerId === offer.id && item.dateKey >= today)
          .map((item) => item.dateKey)
          .sort();
        setBlockedDates(dates);
      } catch {
        if (active) setBlockedDates([]);
      }
    };
    void loadLocks();
    return () => {
      active = false;
    };
  }, [isBirthday, offer.id, today]);

  // Compute inclusive end date & day count
  const effectiveEndDate = isBirthday
    ? startDate
    : isChauffeur
      ? addDaysToDateKey(startDate, Math.max(0, daysCount - 1))
      : endDate;

  const effectiveDays = isBirthday
    ? 1
    : isChauffeur
      ? Math.max(1, Math.min(BOOKING_LIMITS.maxDays, daysCount))
      : countInclusiveDays(startDate, effectiveEndDate);

  const selectedHasBlockedDate = useMemo(() => {
    if (isBirthday || blockedDates.length === 0 || effectiveDays <= 0) return false;
    const rangeKeys = listDateRangeKeys(startDate, effectiveEndDate);
    const blockedSet = new Set(blockedDates);
    return rangeKeys.some((k) => blockedSet.has(k));
  }, [blockedDates, effectiveDays, effectiveEndDate, isBirthday, startDate]);

  const totalFcfa = offer.priceFcfa * Math.max(0, effectiveDays);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);

    if (!isBirthday && selectedHasBlockedDate) {
      setErrorMsg(dict.bk_unavailable);
      return;
    }

    if (!customerName.trim() || customerName.trim().length < BOOKING_LIMITS.nameMin) {
      setErrorMsg(dict.checkout_required);
      return;
    }

    if (!isValidCameroonPhone(customerPhone)) {
      setErrorMsg(dict.checkout_phone_error);
      return;
    }

    if (!place.trim() || place.trim().length < BOOKING_LIMITS.placeMin) {
      setErrorMsg(dict.checkout_required);
      return;
    }

    if (!startDate || effectiveDays < 1 || effectiveDays > BOOKING_LIMITS.maxDays) {
      setErrorMsg(dict.checkout_required);
      return;
    }

    setSubmitting(true);
    try {
      const result = await createBookingRequest({
        offerId: offer.id,
        customerName,
        customerPhoneRaw: customerPhone,
        customerLang: lang,
        startDate,
        endDate: effectiveEndDate,
        startTime: isChauffeur ? startTime : '',
        place,
        message: isBirthday ? message : '',
        honeypot,
      });

      saveBookingRef({
        token: result.privateToken,
        bookingNumber: result.bookingNumber,
        offerTitle: result.offerTitle,
        savedAt: Date.now(),
      });
      markFirstBookingForInstallPrompt();

      onSubmitted(result.privateToken);
    } catch (err) {
      if (err instanceof CreateBookingError) {
        if (err.code === 'offline') {
          setErrorMsg(dict.offline_notice);
        } else if (err.code === 'dates_unavailable') {
          setErrorMsg(dict.bk_unavailable);
        } else if (err.code === 'rate_limited') {
          setErrorMsg(
            lang === 'fr'
              ? 'Trop de demandes envoyées récemment. Veuillez patienter un peu.'
              : 'Too many requests sent recently. Please wait a bit.'
          );
        } else {
          setErrorMsg(dict.error_generic);
        }
      } else {
        setErrorMsg(dict.error_generic);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bk-home-stack">
      <div className="bk-sub-head">
        <button
          type="button"
          className="bk-icon-btn"
          onClick={onBack}
          aria-label={isBirthday ? dict.ev_nav_explore : dict.nav_book}
          disabled={submitting}
        >
          <BackIcon />
        </button>
        <h1 className="bk-space-title">{dict.bk_form_title}</h1>
      </div>

      <EatsCard variant="sand" className="bk-detail-card">
        <p className="bk-offer-title">{stripDemoLabel(offer.title)}</p>
        <p className="bk-offer-price">
          {isBirthday
            ? formatFcfa(offer.priceFcfa)
            : `${formatFcfa(offer.priceFcfa)} ${dict.bk_per_day}`}
        </p>
      </EatsCard>

      <EatsCard variant="sand" className="bk-admin-card">
        <form className="bk-admin-form" onSubmit={handleSubmit} noValidate>
          {isBirthday && (
            <>
              <label className="bk-field">
                <span className="bk-label">{dict.bk_event_date}</span>
                <input
                  type="date"
                  className="bk-input"
                  min={today}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </label>

              <label className="bk-field">
                <span className="bk-label">{dict.bk_event_location}</span>
                <input
                  type="text"
                  className="bk-input"
                  maxLength={BOOKING_LIMITS.placeMax}
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  required
                />
              </label>

              <label className="bk-field">
                <span className="bk-label">{dict.bk_message}</span>
                <textarea
                  className="bk-input bk-textarea"
                  rows={3}
                  maxLength={BOOKING_LIMITS.messageMax}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </label>
            </>
          )}

          {isChauffeur && (
            <>
              <label className="bk-field">
                <span className="bk-label">{dict.bk_pickup_place}</span>
                <input
                  type="text"
                  className="bk-input"
                  maxLength={BOOKING_LIMITS.placeMax}
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  required
                />
              </label>

              <div className="bk-admin-grid-2">
                <label className="bk-field">
                  <span className="bk-label">{dict.bk_start_date}</span>
                  <input
                    type="date"
                    className="bk-input"
                    min={today}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </label>

                <label className="bk-field">
                  <span className="bk-label">{dict.bk_start_time}</span>
                  <input
                    type="time"
                    className="bk-input"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </label>
              </div>

              <label className="bk-field">
                <span className="bk-label">{dict.bk_days}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={BOOKING_LIMITS.maxDays}
                  className="bk-input"
                  value={daysCount}
                  onChange={(e) => {
                    const next = Math.max(
                      1,
                      Math.min(BOOKING_LIMITS.maxDays, Math.round(Number(e.target.value) || 1))
                    );
                    setDaysCount(next);
                  }}
                  required
                />
                <span className="bk-hint">
                  {startDate} → {effectiveEndDate} ({effectiveDays}{' '}
                  {effectiveDays === 1
                    ? lang === 'fr'
                      ? 'jour'
                      : 'day'
                    : lang === 'fr'
                      ? 'jours'
                      : 'days'}
                  )
                </span>
              </label>
            </>
          )}

          {isCar && (
            <>
              <label className="bk-field">
                <span className="bk-label">{dict.bk_pickup_place}</span>
                <input
                  type="text"
                  className="bk-input"
                  maxLength={BOOKING_LIMITS.placeMax}
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  required
                />
              </label>

              <div className="bk-admin-grid-2">
                <label className="bk-field">
                  <span className="bk-label">{dict.bk_start_date}</span>
                  <input
                    type="date"
                    className="bk-input"
                    min={today}
                    value={startDate}
                    onChange={(e) => {
                      const next = e.target.value;
                      setStartDate(next);
                      if (endDate < next) setEndDate(next);
                    }}
                    required
                  />
                </label>

                <label className="bk-field">
                  <span className="bk-label">{dict.bk_end_date}</span>
                  <input
                    type="date"
                    className="bk-input"
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </label>
              </div>
              {effectiveDays > 0 && (
                <span className="bk-hint">
                  {dict.bk_days}: {effectiveDays}
                </span>
              )}
            </>
          )}

          {!isBirthday && blockedDates.length > 0 && (
            <div className="bk-hint">
              {lang === 'fr' ? 'Dates déjà réservées : ' : 'Already booked dates: '}
              {blockedDates.slice(0, 8).join(', ')}
              {blockedDates.length > 8 ? '…' : ''}
            </div>
          )}

          {!isBirthday && selectedHasBlockedDate && (
            <div className="bk-admin-alert" role="alert">
              {dict.bk_unavailable}
            </div>
          )}

          <label className="bk-field">
            <span className="bk-label">{dict.bk_name}</span>
            <input
              type="text"
              className="bk-input"
              maxLength={BOOKING_LIMITS.nameMax}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
            />
          </label>

          <label className="bk-field">
            <span className="bk-label">{dict.bk_phone}</span>
            <input
              type="tel"
              className="bk-input"
              placeholder="670000000"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              required
            />
          </label>

          {/* Honeypot anti-spam trap (hidden from real users) */}
          <div className="bk-honeypot" aria-hidden="true">
            <label>
              Website
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </label>
          </div>

          <div className="bk-summary-box">
            <div className="bk-summary-row">
              <span className="bk-label">{dict.bk_total}</span>
              <span className="bk-detail-price">{formatFcfa(totalFcfa)}</span>
            </div>
            {isCar && offer.depositFcfa > 0 && (
              <p className="bk-detail-text">
                {dict.bk_deposit}: {formatFcfa(offer.depositFcfa)}
              </p>
            )}
            {isCar && offer.conditionsText && (
              <p className="bk-detail-text">
                {dict.bk_conditions}: {offer.conditionsText}
              </p>
            )}
            <p className="bk-detail-label">{dict.bk_terms_title}</p>
            {isChauffeur && (
              <p className="bk-detail-text">{dict.bk_terms_chauffeur}</p>
            )}
            {isCar && <p className="bk-detail-text">{dict.bk_terms_car}</p>}
            <p className="bk-detail-text">{dict.bk_terms_cancel}</p>
          </div>

          {errorMsg && (
            <div className="bk-admin-alert" role="alert">
              {errorMsg}
            </div>
          )}

          <EatsButton
            type="submit"
            variant="deep-green"
            fullWidth
            disabled={submitting || selectedHasBlockedDate}
          >
            {submitting
              ? lang === 'fr'
                ? 'Envoi…'
                : 'Sending…'
              : dict.bk_submit}
          </EatsButton>
        </form>
      </EatsCard>
    </div>
  );
}
