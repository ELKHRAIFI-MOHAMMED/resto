const menuButton = document.querySelector('.menu-toggle');
const { t } = window.landingI18n;
const navigation = document.querySelector('#navigation');
function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  navigation.classList.remove('is-open');
}
menuButton.addEventListener('click', () => {
  const expanded = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(expanded));
  navigation.classList.toggle('is-open', expanded);
});
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});

const screens = {
  home: ['current-home-desktop.png', 'homeAlt', 'homeCaption'],
  menu: ['current-menu-desktop.png', 'menuAlt', 'menuCaption'],
  qr: ['current-qr-desktop.png', 'qrAlt', 'qrCaption'],
};
let activeScreen = 'home';
function renderScreen() {
  const [file, alt, caption] = screens[activeScreen];
  const image = document.querySelector('#product-screen');
  image.src = `assets/${file}`;
  image.alt = t(alt);
  document.querySelector('#screen-link').href = image.src;
  document.querySelector('#screen-caption').textContent = t(caption);
}
document.querySelectorAll('[data-screen]').forEach((button) => {
  button.addEventListener('click', () => {
    activeScreen = button.dataset.screen;
    document.querySelectorAll('[data-screen]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    renderScreen();
  });
});

const number = String(window.RESTOFLOW_CONFIG?.whatsappNumber ?? '').trim();
const hasContact = /^[1-9]\d{7,14}$/.test(number);
function prepareMessage(focus = false) {
  const form = document.querySelector('#demo-form');
  const restaurant = form.elements.restaurant.value.trim();
  const city = form.elements.city.value.trim();
  if (!restaurant || !city) {
    const input = !restaurant ? form.elements.restaurant : form.elements.city;
    input.setCustomValidity(t('required'));
    if (focus) input.reportValidity();
    input.addEventListener('input', () => input.setCustomValidity(''), { once: true });
    return;
  }
  const message = window.landingI18n.language === 'ary'
    ? `السلام عليكم! بغيت نتعرف على RestoFlow للمطعم ديالي ${restaurant}، فـ ${city}. اللي محتاج: ${form.elements.need.value}. واش نقدر نشوف عرض توضيحي؟`
    : `Bonjour ! Je souhaite découvrir RestoFlow pour mon restaurant ${restaurant}, à ${city}. Mon besoin : ${form.elements.need.value}. Pourrions-nous organiser une démonstration ?`;
  document.querySelector('#prepared-message').value = message;
  document.querySelector('#message-result').hidden = false;
  document.querySelector('#form-status').textContent = t(hasContact ? 'ready' : 'noContact');
  const send = document.querySelector('#send-message');
  if (hasContact) {
    send.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    send.hidden = false;
  }
  if (focus) document.querySelector('#prepared-message').focus();
}
document.querySelector('#demo-form').addEventListener('submit', (event) => {
  event.preventDefault();
  prepareMessage(true);
});
document.querySelector('#copy-message').addEventListener('click', async () => {
  const field = document.querySelector('#prepared-message');
  const status = document.querySelector('#form-status');
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = t('copied');
  } catch {
    field.focus();
    field.select();
    status.textContent = t('copyFallback');
  }
});
function refreshLanguage() {
  closeMenu();
  renderScreen();
  document.querySelector('#contact-note').textContent = t(hasContact ? 'contactNote' : 'note');
  document.querySelectorAll('#demo-form input').forEach(input => input.setCustomValidity(''));
  if (!document.querySelector('#message-result').hidden) prepareMessage();
}
document.addEventListener('landing:languagechange', refreshLanguage);
refreshLanguage();
