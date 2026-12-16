import { X } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'

import { Price } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { ProductOptionsForm } from '@/features/products/ProductOptionsForm'
import { useProduct } from '@/hooks/useCatalog'
import { ApiError } from '@/services/api'

/**
 * One dish over the scan menu (?plat=<slug>). A native modal dialog: focus
 * stays inside, Escape closes it, and so does the phone's back button.
 */
export function DishSheet({ slug, canOrder }: { slug: string; canOrder: boolean }) {
  const { t } = useTranslation()
  const dialog = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const { key } = useLocation()
  const { data: product, isPending, isError, error, refetch } = useProduct(slug)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    element.showModal()
    // The menu behind stays where it was.
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = ''
      element.close()
    }
  }, [])

  const close = useCallback(() => {
    // Opened from the menu: go back, so the history holds no dead step.
    if (key !== 'default') {
      void navigate(-1)
      return
    }
    void navigate({ search: '' }, { replace: true, preventScrollReset: true })
  }, [key, navigate])

  const gone = error instanceof ApiError && error.status === 404

  return (
    <dialog
      ref={dialog}
      aria-labelledby={product ? 'dish-sheet-title' : undefined}
      aria-label={product ? undefined : t('common.loading')}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        // A tap on the backdrop lands on the dialog element itself.
        if (event.target === event.currentTarget) close()
      }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-xl animate-sheet overflow-y-auto overscroll-contain rounded-t-panel bg-background p-0 text-foreground backdrop:bg-black/60 sm:mb-auto sm:rounded-panel"
    >
      <div className="sticky top-0 z-20 h-0">
        <button
          type="button"
          onClick={close}
          aria-label={t('common.close')}
          className="absolute end-3 top-3 flex size-11 items-center justify-center rounded-full bg-surface text-foreground shadow-float"
        >
          <X aria-hidden className="size-5" strokeWidth={2.5} />
        </button>
      </div>

      {isPending ? (
        <div className="space-y-4 p-5">
          <Skeleton className="h-64 w-full bg-surface-raised" />
          <Skeleton className="h-10 w-2/3 bg-surface-raised" />
          <Skeleton className="h-16 w-full bg-surface-raised" />
        </div>
      ) : isError ? (
        <div className="p-5 pe-16">
          {gone ? (
            <EmptyState title={t('product.notFoundTitle')} hint={t('product.notFoundText')} />
          ) : (
            <ErrorState error={error} onRetry={() => void refetch()} />
          )}
        </div>
      ) : (
        <>
          {product.image && (
            <ProductImage
              src={product.image}
              alt={product.name}
              loading="eager"
              className="aspect-[4/3] w-full"
            />
          )}
          <div className="px-5 pt-5">
            <h2
              id="dish-sheet-title"
              className={
                product.image
                  ? 'font-display text-4xl text-balance'
                  : 'pe-14 font-display text-4xl text-balance'
              }
            >
              {product.name}
            </h2>
            {product.description && <p className="mt-2 text-lg">{product.description}</p>}
            <p className="mt-3 mb-6 text-3xl">
              <Price
                amount={product.effective_price}
                original={product.is_on_sale ? product.price : null}
              />
            </p>
            {canOrder && <ProductOptionsForm product={product} inSheet onAdded={close} />}
          </div>
        </>
      )}
    </dialog>
  )
}
