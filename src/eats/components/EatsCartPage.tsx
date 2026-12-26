import { useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, Minus, Plus, Trash2 } from 'lucide-react';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import type { Lang } from '../../yoyo';
import { getCartSubtotal, type CartLine, type CartState } from '../cart';
import { EATS_COPY } from '../dictionary';
import { db } from '../firebase';
import { formatFcfa } from '../format';
import { isDiscountCodeUsable } from '../orderLogic';
import type { DiscountCodeDoc } from '../types';
import { EatsBottomPanel, EatsButton, EatsCard } from './BaseUi';

interface EatsCartPageProps {
  lang: Lang;
  cart: CartState | null;
  onLanguageChange: (nextLang: Lang) => void;
  onBack: () => void;
  onBackHome: () => void;
  onChangeLineQty: (line: CartLine, delta: number) => void;
  onRemoveLine: (line: CartLine) => void;
  onCancelOrder: () => void;
  onApplyDiscount: (code: DiscountCodeDoc | null, discountAmount: number) => void;
  onContinue: () => void;
  onNotify: (msg: string) => void;
}

export function EatsCartPage({
  lang,
  cart,
  onLanguageChange,
  onBack,
  onBackHome,
  onChangeLineQty,
  onRemoveLine,
  onCancelOrder,
  onApplyDiscount,
  onContinue,
  onNotify,
}: EatsCartPageProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';
  const [promoInput, setPromoInput] = useState(cart?.promoCode || '');
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(
    cart?.promoCode ? { kind: 'ok', text: dict.cart_promo_applied } : null
  );
  const [confirmCancel, setConfirmCancel] = useState(false);

  const cancelCopy = isFr
    ? {
        removeItem: (name: string) => `Retirer ${name}`,
        cancelOrder: 'Annuler la commande',
        cancelTitle: 'Annuler cette commande ?',
        cancelBody: 'Tous les plats de votre panier seront supprimés.',
        confirmCancel: 'Oui, annuler',
        keepOrder: 'Garder ma commande',
      }
    : {
        removeItem: (name: string) => `Remove ${name}`,
        cancelOrder: 'Cancel order',
        cancelTitle: 'Cancel this order?',
        cancelBody: 'All items in your cart will be cleared.',
        confirmCancel: 'Yes, cancel',
        keepOrder: 'Keep my order',
      };

  const subtotal = getCartSubtotal(cart);
  const discount = cart?.discountAmount || 0;
  const deliveryFee = cart?.deliveryFee || 0;
  const total = Math.max(0, subtotal - discount + deliveryFee);

  const handleApplyPromo = async () => {
    if (!cart) return;
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned || !/^[A-Z0-9_-]{2,32}$/.test(cleaned)) {
      setPromoFeedback({ kind: 'error', text: dict.cart_promo_invalid });
      onApplyDiscount(null, 0);
      return;
    }

    setCheckingPromo(true);
    setPromoFeedback(null);

    try {
      const snap = await getDoc(
        doc(db, 'restaurants', cart.restaurantId, 'discountCodes', cleaned)
      );
      if (!snap.exists()) {
        setPromoFeedback({ kind: 'error', text: dict.cart_promo_invalid });
        onApplyDiscount(null, 0);
        return;
      }
      const codeDoc = {
        id: snap.id,
        ...(snap.data() as Omit<DiscountCodeDoc, 'id'>),
      };
      if (!isDiscountCodeUsable(codeDoc, subtotal)) {
        setPromoFeedback({ kind: 'error', text: dict.cart_promo_invalid });
        onApplyDiscount(null, 0);
        return;
      }
      const amount =
        codeDoc.type === 'percent'
          ? Math.floor((subtotal * codeDoc.value) / 100)
          : Math.min(subtotal, Math.round(codeDoc.value));
      onApplyDiscount(codeDoc, amount);
      setPromoFeedback({ kind: 'ok', text: dict.cart_promo_applied });
      onNotify(dict.cart_promo_applied);
    } catch {
      setPromoFeedback({ kind: 'error', text: dict.cart_promo_invalid });
      onApplyDiscount(null, 0);
    } finally {
      setCheckingPromo(false);
    }
  };

  return (
    <div className="eats-app">
      <div className="eats-page">
        <header className="eats-page-header">
          <button
            type="button"
            className="eats-icon-back-btn"
            onClick={onBack}
            aria-label={lang === 'fr' ? 'Retour' : 'Back'}
          >
            <ArrowLeft size={22} strokeWidth={2.5} aria-hidden="true" />
          </button>
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
        </header>

        <main className="eats-cart-main">
          <h1 className="eats-page-title">{dict.cart_title}</h1>

          {!cart || cart.items.length === 0 ? (
            <EatsCard variant="sand" className="eats-cart-empty-card">
              <p className="eats-home-empty-text">{dict.cart_empty}</p>
              <EatsButton variant="primary" fullWidth onClick={onBackHome}>
                {dict.back_home}
              </EatsButton>
            </EatsCard>
          ) : (
            <>
              <p className="eats-cart-restaurant-name">{cart.restaurantName}</p>

              <div className="eats-cart-items">
                {cart.items.map((line) => (
                  <EatsCard key={line.itemId} variant="sand" className="eats-cart-line">
                    <div className="eats-cart-line-top">
                      <span className="eats-dish-name">{line.name}</span>
                      <span className="eats-price">
                        {formatFcfa(line.priceFcfa * line.quantity)}
                      </span>
                    </div>
                    <div className="eats-cart-line-bottom flex items-center justify-between gap-3">
                      <div className="eats-qty-control">
                        <button
                          type="button"
                          className="eats-qty-btn"
                          aria-label={
                            lang === 'fr'
                              ? `Retirer un ${line.name}`
                              : `Remove one ${line.name}`
                          }
                          onClick={() => onChangeLineQty(line, -1)}
                        >
                          <Minus size={18} strokeWidth={2.6} aria-hidden="true" />
                        </button>
                        <span className="eats-qty-value">{line.quantity}</span>
                        <button
                          type="button"
                          className="eats-qty-btn eats-qty-btn-plus"
                          aria-label={
                            lang === 'fr'
                              ? `Ajouter un ${line.name}`
                              : `Add one ${line.name}`
                          }
                          onClick={() => onChangeLineQty(line, 1)}
                        >
                          <Plus size={18} strokeWidth={2.6} aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        className="eats-mtab-icon-btn"
                        aria-label={cancelCopy.removeItem(line.name)}
                        onClick={() => onRemoveLine(line)}
                      >
                        <Trash2 size={17} strokeWidth={2.3} aria-hidden="true" />
                      </button>
                    </div>
                  </EatsCard>
                ))}
              </div>

              <EatsCard variant="sand" className="eats-promo-card">
                <label htmlFor="eats-promo-input" className="eats-field-label">
                  {dict.cart_promo_label}
                </label>
                <div className="eats-promo-row">
                  <input
                    id="eats-promo-input"
                    type="text"
                    value={promoInput}
                    onChange={(event) => setPromoInput(event.target.value)}
                    placeholder={dict.cart_promo_label}
                    className="eats-input"
                    autoComplete="off"
                  />
                  <EatsButton
                    variant="deep-green"
                    onClick={handleApplyPromo}
                    disabled={checkingPromo}
                    className="eats-promo-apply-btn"
                  >
                    {dict.cart_promo_apply}
                  </EatsButton>
                </div>
                {promoFeedback && (
                  <p
                    className={`eats-promo-feedback ${
                      promoFeedback.kind === 'ok' ? 'is-ok' : 'is-error'
                    }`}
                  >
                    {promoFeedback.text}
                  </p>
                )}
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

              <EatsButton variant="primary" fullWidth onClick={onContinue}>
                {dict.cart_continue}
              </EatsButton>

              <EatsButton
                variant="secondary"
                fullWidth
                onClick={() => setConfirmCancel(true)}
              >
                {cancelCopy.cancelOrder}
              </EatsButton>
            </>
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
