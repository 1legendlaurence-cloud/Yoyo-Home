/**
 * Format a whole number of FCFA with a space between thousands.
 * Never shows decimals, identical format in English and French.
 * Example: 2500 -> "2 500 FCFA"
 */
export function formatFcfa(amount: number): string {
  const safeWhole = Math.round(Number.isFinite(amount) ? amount : 0);
  const sign = safeWhole < 0 ? '-' : '';
  const digits = Math.abs(safeWhole).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${grouped} FCFA`;
}

/**
 * Normalize a Cameroon mobile number into a single format: 2376XXXXXXXX.
 * Returns null if the value is not a valid 9-digit Cameroon mobile number starting with 6.
 */
export function normalizeCameroonPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (/^6\d{8}$/.test(digits)) {
    return `237${digits}`;
  }
  if (/^2376\d{8}$/.test(digits)) {
    return digits;
  }
  return null;
}

export function isValidCameroonPhone(raw: string): boolean {
  return normalizeCameroonPhone(raw) !== null;
}
