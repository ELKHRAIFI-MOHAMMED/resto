import { useTranslation } from 'react-i18next'

/**
 * Label of the add-to-cart buttons in the bottom bars: "Ajouter" on narrow phones,
 * where the full text and the price do not fit on one line, "Ajouter au panier" elsewhere.
 * Assistive technology always gets the full text.
 */
export function AddToCartLabel({ editing = false }: { editing?: boolean }) {
  const { t } = useTranslation()
  if (editing) return <span className="whitespace-nowrap">{t('product.updateCart')}</span>
  return (
    <span className="whitespace-nowrap">
      <span aria-hidden className="sm:hidden">
        {t('menu.add')}
      </span>
      <span className="max-sm:sr-only">{t('product.addToCart')}</span>
    </span>
  )
}
