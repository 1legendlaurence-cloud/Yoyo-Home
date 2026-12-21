import type { Lang } from '../../yoyo';
import { getCartItemCount, getCartSubtotal, type CartState } from '../cart';
import { EATS_COPY } from '../dictionary';
import { formatFcfa } from '../format';

interface EatsCartBarProps {
  lang: Lang;
  cart: CartState | null;
  onViewCart: () => void;
}

export function EatsCartBar({ lang, cart, onViewCart }: EatsCartBarProps) {
  const count = getCartItemCount(cart);
  if (!cart || count === 0) return null;

  const dict = EATS_COPY[lang];
  const subtotal = getCartSubtotal(cart);
  const countLabel =
    lang === 'fr'
      ? `${count} ${count === 1 ? 'plat' : 'plats'}`
      : `${count} ${count === 1 ? 'item' : 'items'}`;

  return (
    <div className="eats-fixed-bottom-bar eats-cart-bar" role="region" aria-label={dict.cart_title}>
      <div className="eats-cart-bar-inner">
        <div className="eats-cart-bar-info">
          <span className="eats-cart-bar-count">{countLabel}</span>
          <span className="eats-cart-bar-total">{formatFcfa(subtotal)}</span>
        </div>
        <button
          type="button"
          className="yoyo-btn yoyo-btn-primary eats-cart-bar-btn"
          onClick={onViewCart}
        >
          {dict.cart_view}
        </button>
      </div>
    </div>
  );
}
