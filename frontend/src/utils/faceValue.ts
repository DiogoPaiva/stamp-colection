export function formatFaceValue(
  faceText: string | null | undefined,
  currencyText: string | null | undefined,
): string {
  const face = faceText?.trim() ?? '';
  const currency = currencyText?.trim() ?? '';

  if (!face) return currency;
  if (!currency) return face;
  if (face === currency) return face;

  const escapedCurrency = currency.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`(?:^|\\s)${escapedCurrency}$`, 'iu').test(face)) return face;

  return `${face} ${currency}`;
}
