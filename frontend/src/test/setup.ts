import '@testing-library/jest-dom/vitest'
import '@/i18n'

import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

import i18n from '@/i18n'
import { DEFAULT_LANGUAGE } from '@/i18n/languages'
import { useCartStore } from '@/store/cart'
import { useToastStore } from '@/store/toast'

// Tests run in parallel; under load, debounced quotes and lazy routes can
// take longer than the 1 s default to appear.
configure({ asyncUtilTimeout: 5000 })

// jsdom has <dialog> but not its modal methods.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false
}

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage(DEFAULT_LANGUAGE)
  useCartStore.setState({ lines: [] })
  useToastStore.setState({ toasts: [] })
  window.localStorage.clear()
})
