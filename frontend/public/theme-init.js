// Apply the saved theme before the page renders. Light is the default.
;(function () {
  try {
    if (localStorage.getItem('restoflow.theme') === 'dark') {
      document.documentElement.dataset.theme = 'dark'
      var meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', '#0e1122')
    }
  } catch (e) {
    /* storage unavailable: keep the default */
  }
})()
