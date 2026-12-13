import { useEffect } from 'react'

import { applyBrand, applyFavicon } from '@/lib/brand'
import type { Restaurant } from '@/types/catalog'

/** Applies the restaurant's colours and favicon as soon as its profile loads. */
export function useBrand(restaurant?: Restaurant) {
  useEffect(() => {
    if (!restaurant) return
    applyBrand(restaurant)
    applyFavicon(restaurant.favicon ?? restaurant.logo)
  }, [restaurant])
}
