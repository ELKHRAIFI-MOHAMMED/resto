import { useTranslation } from 'react-i18next'

import { Money } from '@/components/Price'
import { useRestaurant } from '@/hooks/useCatalog'
import { useLanguage } from '@/hooks/useLanguage'
import { parseMoney } from '@/lib/money'
import { summarizeChoices } from '@/lib/offers'

import type { AdminOrderDetail } from './api'
import { formatDateTime } from '@/lib/dates'

/**
 * The ticket the kitchen works from, sized for an 80 mm receipt printer.
 * Hidden on screen; only this prints when the order page is printed.
 */
export function KitchenTicket({ order }: { order: AdminOrderDetail }) {
  const { t } = useTranslation()
  const language = useLanguage()
  const { data: restaurant } = useRestaurant()

  return (
    <article
      aria-hidden
      className="hidden w-[72mm] bg-white text-[12pt] leading-snug text-black print:block"
    >
      <header className="border-b-2 border-dashed border-black pb-2 text-center">
        <p className="font-bold">{restaurant?.name ?? t('brand.name')}</p>
        <p className="text-[10pt]">{t('admin.orders.ticketTitle')}</p>
      </header>
      <div className="border-b-2 border-dashed border-black py-2 text-center">
        <p className="text-[20pt] font-black" dir="ltr">
          {order.reference}
        </p>
        <p className="text-[14pt] font-black">
          {order.order_type === 'delivery'
            ? t('admin.orders.ticketDelivery')
            : t('admin.orders.ticketPickup')}
        </p>
        <p className="text-[10pt]">{formatDateTime(order.created_at, language)}</p>
      </div>
      <ol className="divide-y divide-dashed divide-black border-b-2 border-dashed border-black">
        {order.items.map((item) => (
          <li key={item.id} className="py-2">
            <p className="text-[14pt] font-bold">
              {item.quantity}× {item.product_name}
            </p>
            {item.variant_name && <p>{item.variant_name}</p>}
            {item.addons.map((addon) => (
              <p key={addon.id}>+ {addon.addon_name}</p>
            ))}
            {summarizeChoices(item.choices).map(({ group, items }) => (
              <p key={group}>{t('offers.choiceLine', { group, items })}</p>
            ))}
            {item.special_instructions && (
              <p className="mt-1 font-bold">» {item.special_instructions}</p>
            )}
          </li>
        ))}
      </ol>
      {order.customer_notes && (
        <p className="border-b-2 border-dashed border-black py-2 font-bold">
          {t('admin.orders.notes')} : {order.customer_notes}
        </p>
      )}
      <div className="py-2 text-[10pt]">
        <p className="font-bold">{order.customer_name}</p>
        <p dir="ltr">{order.customer_phone}</p>
        {order.order_type === 'delivery' && (
          <>
            <p>
              {order.delivery_address}, {order.city}
            </p>
            <p>{order.delivery_zone_name}</p>
            {order.courier_name && (
              <p>
                {t('admin.orders.courier')} : {order.courier_name}
              </p>
            )}
          </>
        )}
        {parseMoney(order.discount_amount) > 0 && (
          <p className="mt-2 flex justify-between">
            <span>{t('admin.orders.discount', { code: order.coupon_code })}</span>
            <span>
              −<Money cents={parseMoney(order.discount_amount)} />
            </span>
          </p>
        )}
        <p className="mt-2 flex justify-between text-[12pt] font-bold">
          <span>{t('admin.orders.total')}</span>
          <Money cents={parseMoney(order.total)} />
        </p>
      </div>
    </article>
  )
}
