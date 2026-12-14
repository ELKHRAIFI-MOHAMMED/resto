import { afterEach, describe, expect, it } from 'vitest'

import themeInit from '../../public/theme-init.js?raw'

import {
  applyBrand,
  BRAND_STORAGE_KEY,
  brandVariables,
  contrastRatio,
  ensureContrast,
  isHexColor,
  readableOn,
} from './brand'

describe('brand colours', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('style')
    localStorage.removeItem(BRAND_STORAGE_KEY)
  })

  it('accepts only strict #RRGGBB values', () => {
    expect(isHexColor('#2340D8')).toBe(true)
    expect(isHexColor('#fff')).toBe(false)
    expect(isHexColor('red')).toBe(false)
    expect(isHexColor('#000000;background:url(x)')).toBe(false)
    expect(brandVariables({ primary_color: 'url(javascript:alert(1))' })).toEqual({})
  })

  it('picks a readable text colour for each brand colour', () => {
    expect(readableOn('#2340D8')).toBe('#ffffff') // Majorelle blue: white text
    expect(readableOn('#FFC21A')).toBe('#15172a') // saffron: ink text
  })

  it('darkens a pale brand colour until text reaches WCAG AA', () => {
    const text = ensureContrast('#FFD84D')
    expect(contrastRatio(text, '#ffffff')).toBeGreaterThanOrEqual(4.5)
    // A colour that already passes is kept as is.
    expect(ensureContrast('#2340d8')).toBe('#2340d8')
  })

  it('applies and then removes CSS variables on the document', () => {
    const root = document.documentElement
    applyBrand({ primary_color: '#112233', secondary_color: '#FFC21A' })
    expect(root.style.getPropertyValue('--color-brand')).toBe('#112233')
    expect(root.style.getPropertyValue('--color-on-cta')).toBe('#15172a')

    applyBrand({ secondary_color: '#FFC21A' })
    expect(root.style.getPropertyValue('--color-brand')).toBe('')
  })

  it('remembers the brand so the next visit paints in its colours', () => {
    const root = document.documentElement
    applyBrand({ primary_color: '#0E6B5C', secondary_color: '#F4B400' })
    root.removeAttribute('style')

    new Function(themeInit)()
    expect(root.style.getPropertyValue('--color-brand')).toBe('#0E6B5C')
    expect(root.style.getPropertyValue('--color-cta')).toBe('#F4B400')
  })

  it('ignores a tampered cache', () => {
    const root = document.documentElement
    root.removeAttribute('style')
    localStorage.setItem(
      BRAND_STORAGE_KEY,
      JSON.stringify({ '--color-brand': 'red;background:url(x)', '--color-evil': '#000000' }),
    )

    new Function(themeInit)()
    expect(root.getAttribute('style') ?? '').toBe('')
  })
})
