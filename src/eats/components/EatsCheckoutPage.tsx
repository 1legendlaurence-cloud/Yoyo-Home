import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import type { Lang } from '../../yoyo';
import { getCartSubtotal, type CartState } from '../cart';
import { EATS_COPY } from '../dictionary';
import { formatFcfa, normalizeCameroonPhone } from '../format';
import { placeOrder, PlaceOrderError, type PlacedOrderResult } from '../placeOrder';
import { EATS_LIMITS, type PaymentMethod } from '../types';
import { EatsBottomPanel, EatsButton, EatsCard, EatsSkeleton } from './BaseUi';

interface EatsCheckoutPageProps {
  lang: Lang;
  cart: CartState | null;
  onLanguageChange: (nextLang: Lang) => void;
  onBack: () => void;
  onBackHome: () => void;
  onCancelOrder: () => void;
  onOrderPlaced: (result: PlacedOrderResult) => void;
}

interface FieldErrors {
  name?: string;
  phone?: string;
  address?: string;
}

export function EatsCheckoutPage({
  lang,
  cart,
  onLanguageChange,
  onBack,
  onBackHome,
  onCancelOrder,
  onOrderPlaced,
}: EatsCheckoutPageProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mobile_money');
  const [honeypot, setHoneypot] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderResult | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const inFlightRef = useRef(false);

  const cancelCopy = isFr
    ? {
        cancelOrder: 'Annuler la commande',
        cancelTitle: 'Annuler cette commande ?',
        cancelBody: 'Votre panier sera vidé et vous retournerez à l’accueil.',
        confirmCancel: 'Oui, annuler',
        keepOrder: 'Continuer la commande',
      }
    : {
        cancelOrder: 'Cancel order',
        cancelTitle: 'Cancel this order?',
        cancelBody: 'Your cart will be cleared and you’ll return to the home screen.',
        confirmCancel: 'Yes, cancel',
        keepOrder: 'Keep my order',
      };

  const subtotal = getCartSubtotal(cart);
  const discount = cart?.discountAmount || 0;
  const deliveryFee = cart?.deliveryFee || 0;
  const total = Math.max(0, subtotal - discount + deliveryFee);

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();

    if (trimmedName.length < EATS_LIMITS.nameMin) {
      errors.name = dict.checkout_required;
    }

    if (!trimmedPhone) {
      errors.phone = dict.checkout_required;
    } else if (!normalizeCameroonPhone(trimmedPhone)) {
      errors.phone = dict.checkout_phone_error;
    }

    if (trimmedAddress.length < EATS_LIMITS.addressMin) {
      errors.address = dict.checkout_required;
    }

    return errors;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlightRef.current || submitting || !cart || cart.items.length === 0) return;

    setSubmitError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    inFlightRef.current = true;
    setSubmitting(true);

    try {
      const result = await placeOrder({
        cart,
        customerName: name,
        customerPhoneRaw: phone,
        deliveryAddress: address,
        note,
        paymentMethod,
        honeypot,
      });
      setPlacedOrder(result);
      onOrderPlaced(result);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (err) {
      if (err instanceof PlaceOrderError) {
        if (err.code === 'offline') {
          setSubmitError(dict.offline_notice);
        } else if (err.code === 'restaurant_closed') {
          setSubmitError(dict.menu_closed_notice);
        } else {
          setSubmitError(dict.error_generic);
        }
      } else {
        setSubmitError(dict.error_generic);
      }
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="eats-app">
        <div className="eats-page">
          <header className="eats-page-header">
            <span className="eats-header-spacer" aria-hidden="true" />
            <LanguageSwitch lang={lang} onChange={onLanguageChange} />
          </header>

          <main className="eats-checkout-main">
            <div className="eats-confirm-icon" aria-hidden="true">
              <Check size={28} strokeWidth={3} />
            </div>
            <h1 className="eats-page-title">{dict.order_received_title}</h1>
            <p className="eats-checkout-lead">{dict.order_received_text}</p>

            <EatsCard variant="sand" className="eats-summary-card">
              <div className="eats-summary-row is-total">
                <span>{dict.order_number}</span>
                <span>{placedOrder.orderNumber}</span>
              </div>
              <div className="eats-summary-row">
                <span>{dict.cart_subtotal}</span>
                <span>{formatFcfa(placedOrder.itemsTotal)}</span>
              </div>
              {placedOrder.discountTotal > 0 && (
                <div className="eats-summary-row is-discount">
                  <span>{dict.cart_discount}</span>
                  <span>-{formatFcfa(placedOrder.discountTotal)}</span>
                </div>
              )}
              <div className="eats-summary-row">
                <span>{dict.cart_delivery}</span>
                <span>{formatFcfa(placedOrder.deliveryFee)}</span>
              </div>
              <div className="eats-summary-row is-total">
                <span>{dict.cart_total}</span>
                <span>{formatFcfa(placedOrder.finalTotal)}</span>
              </div>
              <div className="eats-summary-row">
                <span>{dict.checkout_payment}</span>
                <span>
                  {placedOrder.paymentMethod === 'mobile_money'
                    ? dict.pay_mobile_money
                    : dict.pay_cash}
                </span>
              </div>
            </EatsCard>

            <EatsButton variant="primary" fullWidth onClick={onBackHome}>
              {dict.back_home}
            </EatsButton>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="eats-app">
      <div className="eats-page">
        <header className="eats-page-header">
          <button
            type="button"
            className="eats-icon-back-btn"
            onClick={onBack}
            disabled={submitting}
            aria-label={lang === 'fr' ? 'Retour' : 'Back'}
          >
            <ArrowLeft size={22} strokeWidth={2.5} aria-hidden="true" />
          </button>
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
        </header>

        <main className="eats-checkout-main">
          <h1 className="eats-page-title">{dict.checkout_title}</h1>

          {!cart || cart.items.length === 0 ? (
            <EatsCard variant="sand" className="eats-cart-empty-card">
              <p className="eats-home-empty-text">{dict.cart_empty}</p>
              <EatsButton variant="primary" fullWidth onClick={onBackHome}>
                {dict.back_home}
              </EatsButton>
            </EatsCard>
          ) : (
            <form className="eats-checkout-form" onSubmit={handleSubmit} noValidate>
              <div className="eats-sr-only-field" aria-hidden="true">
                <label htmlFor="eats-website-field">Website</label>
                <input
                  id="eats-website-field"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(event) => setHoneypot(event.target.value)}
                />
              </div>

              <EatsCard variant="sand" className="eats-checkout-card">
                <div className="eats-field">
                  <label htmlFor="eats-checkout-name" className="eats-field-label">
                    {dict.checkout_name}
                  </label>
                  <input
                    id="eats-checkout-name"
                    type="text"
                    value={name}
                    disabled={submitting}
                    maxLength={EATS_LIMITS.nameMax}
                    autoComplete="name"
                    onChange={(event) => {
                      setName(event.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((prev) => ({ ...prev, name: undefined }));
                      }
                    }}
                    className="eats-input"
                  />
                  {fieldErrors.name && (
                    <p className="eats-field-error" role="alert">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div className="eats-field">
                  <label htmlFor="eats-checkout-phone" className="eats-field-label">
                    {dict.checkout_phone}
                  </label>
                  <input
                    id="eats-checkout-phone"
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    disabled={submitting}
                    placeholder="6XX XXX XXX"
                    autoComplete="tel"
                    onChange={(event) => {
                      setPhone(event.target.value);
                      if (fieldErrors.phone) {
                        setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                      }
                    }}
                    className="eats-input"
                  />
                  {fieldErrors.phone && (
                    <p className="eats-field-error" role="alert">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div className="eats-field">
                  <label htmlFor="eats-checkout-address" className="eats-field-label">
                    {dict.checkout_address}
                  </label>
                  <textarea
                    id="eats-checkout-address"
                    rows={2}
                    value={address}
                    disabled={submitting}
                    maxLength={EATS_LIMITS.addressMax}
                    autoComplete="street-address"
                    onChange={(event) => {
                      setAddress(event.target.value);
                      if (fieldErrors.address) {
                        setFieldErrors((prev) => ({ ...prev, address: undefined }));
                      }
                    }}
                    className="eats-textarea"
                  />
                  {fieldErrors.address && (
                    <p className="eats-field-error" role="alert">
                      {fieldErrors.address}
                    </p>
                  )}
                </div>

                <div className="eats-field">
                  <label htmlFor="eats-checkout-note" className="eats-field-label">
                    {dict.checkout_note}
                  </label>
                  <textarea
                    id="eats-checkout-note"
                    rows={2}
                    value={note}
                    disabled={submitting}
                    maxLength={EATS_LIMITS.noteMax}
                    onChange={(event) => setNote(event.target.value)}
                    className="eats-textarea"
                  />
                </div>
              </EatsCard>

              <EatsCard variant="sand" className="eats-checkout-card">
                <p className="eats-field-label">{dict.checkout_payment}</p>
                <div className="eats-payment-options" role="radiogroup" aria-label={dict.checkout_payment}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === 'mobile_money'}
                    disabled={submitting}
                    className={`eats-payment-option ${
                      paymentMethod === 'mobile_money' ? 'is-selected' : ''
                    }`}
                    onClick={() => setPaymentMethod('mobile_money')}
                  >
                    <span className="eats-payment-dot" aria-hidden="true" />
                    <span className="eats-payment-label">{dict.pay_mobile_money}</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === 'cash'}
                    disabled={submitting}
                    className={`eats-payment-option ${
                      paymentMethod === 'cash' ? 'is-selected' : ''
                    }`}
                    onClick={() => setPaymentMethod('cash')}
                  >
                    <span className="eats-payment-dot" aria-hidden="true" />
                    <span className="eats-payment-label">{dict.pay_cash}</span>
                  </button>
                </div>
              </EatsCard>

              <EatsCard variant="sand" className="eats-summary-card">
                <div className="eats-summary-row">
                  <span>{dict.cart_subtotal}</span>
                  <span>{formatFcfa(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="eats-summary-row is-discount">
                    <span>{dict.cart_discount}</span>
                    <span>-{formatFcfa(discount)}</span>
                  </div>
                )}
                <div className="eats-summary-row">
                  <span>{dict.cart_delivery}</span>
                  <span>{formatFcfa(deliveryFee)}</span>
                </div>
                <div className="eats-summary-row is-total">
                  <span>{dict.cart_total}</span>
                  <span>{formatFcfa(total)}</span>
                </div>
              </EatsCard>

              {submitError && (
                <EatsCard variant="lime" className="eats-menu-closed-banner">
                  <p className="eats-menu-closed-text" role="alert">
                    {submitError}
                  </p>
                </EatsCard>
              )}

              {submitting ? (
                <div className="eats-checkout-submitting" aria-busy="true">
                  <EatsSkeleton height="56px" width="100%" className="eats-checkout-btn-skeleton" />
                </div>
              ) : (
                <>
                  <EatsButton type="submit" variant="primary" fullWidth disabled={submitting}>
                    {dict.checkout_button}
                  </EatsButton>
                  <EatsButton
                    variant="secondary"
                    fullWidth
                    disabled={submitting}
                    onClick={() => setConfirmCancel(true)}
                  >
                    {cancelCopy.cancelOrder}
                  </EatsButton>
                </>
              )}
            </form>
          )}
        </main>
      </div>

      <EatsBottomPanel
        open={confirmCancel}
        title={cancelCopy.cancelTitle}
        onClose={() => setConfirmCancel(false)}
      >
        <p className="eats-home-empty-text mb-5">{cancelCopy.cancelBody}</p>
        <div className="eats-sheet-actions">
          <EatsButton
            variant="primary"
            fullWidth
            onClick={() => {
              setConfirmCancel(false);
              onCancelOrder();
            }}
          >
            {cancelCopy.confirmCancel}
          </EatsButton>
          <EatsButton
            variant="secondary"
            fullWidth
            onClick={() => setConfirmCancel(false)}
          >
            {cancelCopy.keepOrder}
          </EatsButton>
        </div>
      </EatsBottomPanel>
    </div>
  );
}
