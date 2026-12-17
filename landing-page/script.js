const menuButton = document.querySelector('.menu-toggle');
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
  home: ['current-home-desktop.png', 'Accueil actuel du restaurant de démonstration RestoFlow', 'Accueil RestoFlow · Capture de la version actuelle. Restaurant, plats et prix fictifs.'],
  menu: ['current-menu-desktop.png', 'Carte actuelle de RestoFlow avec catégories et plats', 'La carte RestoFlow · Capture actuelle, plats et prix de démonstration.'],
  qr: ['current-qr-desktop.png', 'Menu RestoFlow accessible par QR code', 'Menu QR code · Vue actuelle du menu seul, accessible depuis un QR code.'],
};
document.querySelectorAll('[data-screen]').forEach((button) => {
  button.addEventListener('click', () => {
    const [file, alt, caption] = screens[button.dataset.screen];
    document.querySelectorAll('[data-screen]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    const image = document.querySelector('#product-screen');
    image.src = `assets/${file}`;
    image.alt = alt;
    document.querySelector('#screen-link').href = image.src;
    document.querySelector('#screen-caption').textContent = caption;
  });
});

const number = String(window.RESTOFLOW_CONFIG?.whatsappNumber ?? '').trim();
const hasContact = /^[1-9]\d{7,14}$/.test(number);
if (hasContact) {
  document.querySelector('#contact-note').textContent = 'Vérifiez votre message, puis ouvrez WhatsApp pour l’envoyer. Aucune donnée n’est enregistrée sur cette page.';
}
document.querySelector('#demo-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const restaurant = form.elements.restaurant.value.trim();
  const city = form.elements.city.value.trim();
  if (!restaurant || !city) {
    const input = !restaurant ? form.elements.restaurant : form.elements.city;
    input.setCustomValidity('Merci de renseigner ce champ.');
    input.reportValidity();
    input.addEventListener('input', () => input.setCustomValidity(''), { once: true });
    return;
  }
  const message = `Bonjour ! Je souhaite découvrir RestoFlow pour mon restaurant ${restaurant}, à ${city}. Mon besoin : ${form.elements.need.value}. Pourrions-nous organiser une démonstration ?`;
  document.querySelector('#prepared-message').value = message;
  document.querySelector('#message-result').hidden = false;
  document.querySelector('#form-status').textContent = hasContact ? 'Votre message est prêt. Il sera envoyé uniquement lorsque vous le confirmerez dans WhatsApp.' : 'Message préparé, non envoyé. Le contact commercial sera bientôt disponible ; vous pouvez copier votre demande.';
  const send = document.querySelector('#send-message');
  if (hasContact) {
    send.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    send.hidden = false;
  }
  document.querySelector('#prepared-message').focus();
});
document.querySelector('#copy-message').addEventListener('click', async () => {
  const field = document.querySelector('#prepared-message');
  const status = document.querySelector('#form-status');
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = 'Message copié. Vous pouvez le coller dans votre conversation.';
  } catch {
    field.focus();
    field.select();
    status.textContent = 'Sélectionnez Copier dans le menu de votre appareil, ou utilisez Ctrl+C / Cmd+C.';
  }
});
