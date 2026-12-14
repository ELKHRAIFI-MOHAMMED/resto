// Runs before the page renders, so the first paint already looks right:
// the saved light/dark theme (light is the default) and the restaurant's
// colours from the last visit (see src/lib/brand.ts). Only known variable
// names with strict #RRGGBB values are applied.
;(function () {
  var root = document.documentElement
  try {
    if (localStorage.getItem('restoflow.theme') === 'dark') {
      root.dataset.theme = 'dark'
      var meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', '#0e1122')
    }
  } catch (e) {
    /* storage unavailable: keep the default */
  }
  try {
    var saved = JSON.parse(localStorage.getItem('restoflow.brand') || '{}')
    var names = [
      '--color-brand',
      '--color-on-brand',
      '--color-brand-text',
      '--color-cta',
      '--color-on-cta',
      '--color-promo',
      '--color-on-promo',
    ]
    for (var i = 0; i < names.length; i++) {
      var value = saved && saved[names[i]]
      if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
        root.style.setProperty(names[i], value)
      }
    }
  } catch (e) {
    /* nothing saved or unreadable: the default colours stay until the brand loads */
  }
})()
