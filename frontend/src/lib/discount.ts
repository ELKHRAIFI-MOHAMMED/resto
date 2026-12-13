import { parseMoney } from '@/lib/money'

/** Percentage saved on a discounted price, for the promotion badge. */
export function discountPercent(price: string, salePrice: string | null): number | null {
  if (!salePrice) return null
  const full = parseMoney(price)
  const sale = parseMoney(salePrice)
  if (full <= 0 || sale >= full) return null
  return Math.round(((full - sale) / full) * 100)
}
