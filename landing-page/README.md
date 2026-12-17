# Landing page RestoFlow

Site commercial autonome en français, destiné aux restaurateurs. HTML, CSS et JavaScript natifs, sans installation, sans compilation et sans dépendance au frontend ou au backend. Les images et polices sont incluses dans `assets/`.

## Prévisualiser

Ouvrir `index.html` directement dans un navigateur, ou depuis la racine du projet :

```powershell
python -m http.server 5500 --bind 127.0.0.1 --directory landing-page
```

Puis ouvrir http://127.0.0.1:5500.

## Configurer le contact

Dans `config.js`, renseigner `whatsappNumber` avec le numéro **commercial** au format international, uniquement des chiffres, sans `+` ni espaces. Aucun numéro fictif n'est fourni.

Le formulaire prépare un message que le visiteur vérifie avant d'ouvrir WhatsApp. L'envoi reste manuel dans WhatsApp. Sans numéro configuré, le visiteur peut copier le message et voit explicitement qu'il n'a pas été envoyé. Aucun formulaire n'est enregistré ou envoyé à un serveur et aucun outil de suivi n'est intégré.

## Héberger séparément

Déployer le contenu de ce dossier sur un hébergement statique, avec `index.html` à sa racine. Aucun build requis. Pour un projet Vercel séparé, choisir `landing-page` comme répertoire racine, le preset « Other », sans commande de build et le répertoire courant comme sortie. Ne pas modifier la configuration Vercel de l'application principale.

Avant publication commerciale : renseigner le contact, préciser les conditions de l'offre et ajouter les informations légales correspondant à l'entreprise. Les tarifs et délais restent sur devis et ne sont pas inventés.

## Structure

- `index.html` : promesse, problèmes, parcours client, personnalisation, gestion, promotions, mise en place et offre, FAQ, contact.
- `styles.css` : styles adaptatifs, focus clavier et réduction des animations.
- `script.js` : navigation mobile, sélecteur de captures, génération et copie du message.
- `config.js` : numéro WhatsApp commercial.
- `assets/` : captures du produit, favicon et polices locales avec leurs licences.

Les captures ont été réalisées sur la version actuelle à `http://127.0.0.1:5180/` le 17 décembre 2026 et montrent **RestoFlow, restaurant de démonstration**. La galerie présente l’accueil, la carte et le menu QR publics. Les anciennes captures du tableau de bord ont été retirées : l’administration actuelle nécessite une connexion. Les chiffres ne sont pas des résultats clients. Les photos des plats visibles dans ces captures proviennent de la démonstration ; crédits d’origine dans `backend/demo/images/CREDITS.md` du dépôt. Aucun témoignage, client réel ou résultat commercial n’est revendiqué.

Direction visuelle : prune RestoFlow `#481044`, jaune `#ffb511`, blanc `#ffffff`, surface douce `#f4f0f4`, texte `#281b28`. Titres Archivo, texte Jost. Les captures sont la preuve produit centrale ; les illustrations de personnalisation et d'offre sont explicitement identifiées.
