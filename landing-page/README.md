# Landing page RestoFlow — V3 français / darija

Site commercial autonome en français et darija marocaine (caractères arabes), destiné aux restaurateurs. HTML, CSS et JavaScript natifs, sans installation, sans compilation et sans dépendance au frontend ou au backend. Les images et polices sont incluses dans `assets/`.

## Positionnement V3

La page s’adresse aux snacks et fast-foods marocains : identité de marque, présentation claire des produits, menu à scanner sur les tables, mise à jour des prix, packs et promotions, données de commandes et organisation des livreurs. La darija est rédigée comme une conversation avec le gérant, plutôt qu’une traduction mot à mot des slogans français.

La section QR explique le parcours réel (caméra → lien → menu) et ouvre la capture correspondante dans la galerie. Elle ne présente pas de faux code à scanner : le QR du restaurant se génère dans son administration, avec l’adresse de son menu. Aucun lien local n’est présenté comme accessible depuis le téléphone d’un prospect.

L’exemple de changement de prix est interactif et purement illustratif : le bouton passe de 45 à 49 DH, puis revient à 45 DH, des deux côtés de l’illustration. Il ne modifie aucune donnée du restaurant. Les textes précisent que l’application ne calcule pas les coûts de revient ou marges et que les statistiques concernent les commandes enregistrées dans RestoFlow.

## Langues

Le sélecteur Français / الدارجة traduit le contenu, la FAQ, les libellés accessibles, les retours du formulaire et le message WhatsApp. La darija utilise `lang="ary"`, une mise en page RTL et la police locale Readex Pro. Les captures réelles restent en français, comme indiqué dans leurs légendes en darija.

- Français : `http://127.0.0.1:5500/?lang=fr`
- Darija : `http://127.0.0.1:5500/?lang=ary`
- La langue du lien est prioritaire, puis le choix mémorisé dans le navigateur ; français par défaut.
- Sans JavaScript, le contenu français reste accessible. Le stockage bloqué n’empêche pas le changement de langue.
- `i18n.js` contient les traductions. Les originaux français restent dans `index.html`.
- La V1 reste disponible dans Git au commit `1e86fa1`.
- La V2 reste disponible dans Git au commit `6652320`.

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

- `index.html` : promesse, identité et produits, menu QR, prix modifiables, offres, parcours client et galerie, suivi de l’activité et livraison, mise en place, FAQ et contact.
- `styles.css` : styles adaptatifs, focus clavier et réduction des animations.
- `script.js` : navigation mobile, sélecteur de captures, génération et copie du message.
- `config.js` : numéro WhatsApp commercial.
- `assets/` : captures du produit, favicon et polices locales avec leurs licences.

Les captures ont été réalisées sur la version actuelle à `http://127.0.0.1:5180/` le 17 décembre 2026 et montrent **RestoFlow, restaurant de démonstration**. La galerie présente l’accueil, la carte et le menu QR publics. Les anciennes captures du tableau de bord ont été retirées : l’administration actuelle nécessite une connexion. Les chiffres ne sont pas des résultats clients. Les photos des plats visibles dans ces captures proviennent de la démonstration ; crédits d’origine dans `backend/demo/images/CREDITS.md` du dépôt. Aucun témoignage, client réel ou résultat commercial n’est revendiqué.

Direction visuelle : prune RestoFlow `#481044`, jaune `#ffb511`, blanc `#ffffff`, surface douce `#f4f0f4`, texte `#281b28`. Titres Archivo, texte Jost. Les captures sont la preuve produit centrale ; les illustrations de personnalisation et d'offre sont explicitement identifiées.
