# RestoFlow — la commande en ligne pour votre restaurant

**RestoFlow est un site de commande complet pour un restaurant.** Vos
clients consultent la carte sur leur téléphone, composent leur commande et
l'envoient au restaurant sur **WhatsApp**. Votre équipe gère la carte, les
offres, les codes promo et les commandes depuis un tableau de bord privé. Vos
livreurs ont leur propre application.

Le site est disponible en **français, arabe et anglais**. Les prix sont en
dirhams (MAD) et le paiement se fait à la livraison ou au retrait, sans
paiement en ligne.

Le site est livré **à vos couleurs** : votre nom, votre logo, vos trois
couleurs, vos photos et votre carte. Il n'y a ni abonnement à une plateforme
ni commission sur les commandes : c'est votre site.

> Les captures ci-dessous viennent de la démonstration (appelée Derb Smash
> sur ces images), un restaurant **fictif** créé pour présenter le produit. Le nom, les plats,
> les prix et les commandes sont inventés.

| Accueil | Fiche plat | Code promo | Envoi WhatsApp |
| --- | --- | --- | --- |
| [![Accueil](docs/v2/screenshots/after/home-mobile.png)](docs/v2/screenshots/after/home-mobile.png) | [![Fiche plat](docs/v2/screenshots/after/product-mobile.png)](docs/v2/screenshots/after/product-mobile.png) | [![Code promo](docs/v2/screenshots/after/checkout-coupon-mobile.png)](docs/v2/screenshots/after/checkout-coupon-mobile.png) | [![Commande](docs/v2/screenshots/after/order-mobile.png)](docs/v2/screenshots/after/order-mobile.png) |

---

## Sommaire

1. [Pourquoi RestoFlow](#pourquoi-restoflow)
2. [Le parcours du client](#le-parcours-du-client)
3. [Les offres et les codes promo](#les-offres-et-les-codes-promo)
4. [Le tableau de bord du restaurant](#le-tableau-de-bord-du-restaurant)
5. [Votre carte en quelques minutes](#votre-carte-en-quelques-minutes)
6. [L'application livreur](#lapplication-livreur)
7. [Trois langues, mode clair et mode sombre](#trois-langues-mode-clair-et-mode-sombre)
8. [Fiabilité et sécurité](#fiabilité-et-sécurité)
9. [Sous le capot](#sous-le-capot)
10. [Essayer le projet](#essayer-le-projet)

---

## Pourquoi RestoFlow

| Pour le client | Pour le restaurant |
| --- | --- |
| Une carte claire, avec photos, prix et disponibilité du jour | Une seule carte à tenir à jour, visible partout immédiatement |
| Commander en quelques gestes, sans créer de compte | Chaque commande arrive sur WhatsApp, déjà détaillée et chiffrée |
| Le total exact, frais de livraison et réduction compris, avant d'envoyer | Les prix sont toujours recalculés par le serveur : aucune erreur de montant |
| Des offres à composer soi-même et des codes promo | Des promotions créées en quelques clics, avec dates et limite d'utilisation |
| Le site dans sa langue, arabe compris | Un suivi des commandes, des livreurs et du chiffre d'affaires |

---

## Le parcours du client

1. **Il découvre la carte** : catégories, recherche, photos, plats mis en
   avant et offres en tête de carte. Il peut aussi arriver par le **QR code**
   posé sur la table.
2. **Il choisit ses plats** : format (taille), suppléments, remarques pour la
   cuisine (« sans oignons, bien cuit… »).
3. **Il vérifie son panier** : chaque article peut être modifié ou retiré, et
   le sous-total est confirmé par le serveur.
4. **Il passe la commande** : livraison (adresse et quartier) ou retrait sur
   place, et un **code promo** s'il en a un. Les frais de livraison, le
   minimum de commande, la livraison offerte et la réduction s'affichent
   avant l'envoi.
5. **Il envoie sur WhatsApp** : la commande est enregistrée avec une
   référence (par exemple `RF-2026-0042`), puis WhatsApp s'ouvre avec le
   message prêt. **Le client appuie lui-même sur Envoyer**, et la commande
   n'est confirmée que par le restaurant.

| La carte (mobile) | Composer une offre | Le panier |
| --- | --- | --- |
| [![La carte](docs/v2/screenshots/after/menu-mobile.png)](docs/v2/screenshots/after/menu-mobile.png) | [![Offre](docs/v2/screenshots/after/offer-mobile.png)](docs/v2/screenshots/after/offer-mobile.png) | [![Panier](docs/v2/screenshots/after/cart-mobile.png)](docs/v2/screenshots/after/cart-mobile.png) |

---

## Les offres et les codes promo

**Les offres** sont des formules à prix fixe que le client compose
lui-même. Exemple dans la démonstration : le **Menu famille à 299 MAD**
(4 plats parmi les burgers et les tacos, 2 frites, 4 boissons et
2 desserts). Chaque offre a un nom et une description dans les trois
langues, une image, un prix, une période facultative et ses règles (combien
de plats choisir, et parmi lesquels). Le serveur revérifie toutes les règles
et applique toujours le prix de l'offre.

**Les codes promo** se créent dans l'administration :

- une réduction **en pourcentage** (par exemple `BIENVENUE` : 10 %) ou **en
  montant** (par exemple `RESTO20` : 20 MAD) ;
- un minimum de commande, des dates de début et de fin, une limite
  d'utilisation ;
- la réduction porte sur les articles, jamais sur les frais de livraison, et
  elle est calculée par le serveur : un client ne peut pas choisir son
  montant.

Le code utilisé apparaît sur la commande, le ticket cuisine et le message
WhatsApp.

---

## Le tableau de bord du restaurant

Accessible sur `/admin`, réservé à l'équipe (propriétaire et gérants).

| Section | Ce que l'équipe y fait |
| --- | --- |
| **Tableau de bord** | Les chiffres du jour, puis sur 7, 30 ou 90 jours (ou des dates au choix) : commandes, chiffre d'affaires confirmé, panier moyen, annulations, évolution jour par jour, plats les plus commandés, part livraison et à emporter |
| **Commandes** | Recherche et filtres, détail complet, message WhatsApp reçu, changement de statut, ticket cuisine imprimable, affectation d'un livreur |
| **Produits** | Plats en trois langues, prix et prix promo, formats, suppléments, photos ; « disponible aujourd'hui » en un clic ; **import de la carte** depuis Excel |
| **Offres, Codes promo** | Packs et leurs règles ; codes de réduction |
| **QR code menu** | QR code de la carte à télécharger (PNG, SVG) et carte de table A6 à imprimer, en trois langues |
| **Catégories, Livraison** | Ordre de la carte, quartiers livrés avec leurs frais et minimum de commande |
| **Livreurs** | Comptes livreurs, téléphone et quartiers desservis |
| **Réglages** | Coordonnées, numéro WhatsApp, horaires, logo, couleurs avec aperçu, textes et photos de l'accueil, bandeau d'annonce, description pour Google (propriétaire uniquement) |

| Tableau de bord | Une commande | Réglages : logo et couleurs |
| --- | --- | --- |
| [![Tableau de bord](docs/v2/screenshots/after/admin-dashboard.png)](docs/v2/screenshots/after/admin-dashboard.png) | [![Commande](docs/v2/screenshots/after/admin-order.png)](docs/v2/screenshots/after/admin-order.png) | [![Réglages](docs/v2/screenshots/after/admin-settings.png)](docs/v2/screenshots/after/admin-settings.png) |

**Attribution des livraisons.** Une commande en livraison peut être confiée
à un livreur **à la main**, ou **automatiquement** dès sa confirmation : elle
va au livreur en service qui dessert le quartier et qui a le moins de
livraisons en cours.

---

## Votre carte en quelques minutes

Pas besoin de saisir les plats un par un : la carte peut être **importée
depuis un fichier Excel ou CSV** (un modèle est fourni).

1. Vous envoyez le fichier : catégorie, nom, prix, prix promo, description,
   disponibilité.
2. RestoFlow affiche un **aperçu ligne par ligne** : plats à créer, à mettre
   à jour, ignorés ou en erreur (prix invalide, doublon, colonne manquante…),
   avec un rapport d'erreurs à télécharger.
3. Vous validez : tout est importé d'un coup, ou rien si une ligne pose
   problème. Les catégories manquantes sont créées.

| Import de la carte | Carte de table avec QR code |
| --- | --- |
| [![Import](docs/v2/screenshots/after/admin-import.png)](docs/v2/screenshots/after/admin-import.png) | [![QR code](docs/v2/screenshots/after/admin-qr.png)](docs/v2/screenshots/after/admin-qr.png) |

---

## L'application livreur

Accessible sur `/livreur` depuis le téléphone, avec un compte livreur créé
dans l'administration. Le livreur ne voit **que ses livraisons**.

- un bouton **« En service »** pour recevoir des commandes ;
- la liste des livraisons à faire et déjà faites, mise à jour automatiquement ;
- pour chaque commande : client, adresse, articles, remarques et
  **montant à encaisser** ;
- boutons **Appeler**, **WhatsApp** et **Itinéraire** (Google Maps) ;
- **« J'ai récupéré la commande »** puis **« Commande livrée »** : le
  restaurant suit l'avancement en direct.

[![Application livreur](docs/v2/screenshots/after/courier-mobile.png)](docs/v2/screenshots/after/courier-mobile.png)

---

## Trois langues, mode clair et mode sombre

- **Français** (par défaut), **arabe** avec une mise en page entièrement de
  droite à gauche, et **anglais**, sur le site, l'administration et
  l'application livreur.
- Les plats, catégories, offres et quartiers se saisissent dans les trois
  langues. Le message WhatsApp part dans la langue du client.
- **Mode clair** par défaut, **mode sombre** en un clic, mémorisé sur
  l'appareil. Vos couleurs restent lisibles dans les deux : le contraste du
  texte est ajusté automatiquement.

| Arabe, de droite à gauche | Mode sombre |
| --- | --- |
| [![Version arabe](docs/v2/screenshots/after/home-ar-mobile.png)](docs/v2/screenshots/after/home-ar-mobile.png) | [![Mode sombre](docs/v2/screenshots/after/home-dark-mobile.png)](docs/v2/screenshots/after/home-dark-mobile.png) |

---

## Fiabilité et sécurité

- **Les montants viennent toujours du serveur** : prix, suppléments, offres,
  codes promo, frais de livraison et minimum de commande sont recalculés à
  chaque fois. Un prix modifié dans le navigateur est ignoré.
- **Pas de commande en double** : un client qui réessaie après une coupure
  réseau retrouve la même commande.
- **Historique fidèle** : chaque commande garde les noms, les prix et le code
  promo du moment, même si la carte change ensuite.
- **Jamais de confirmation automatique** : une commande WhatsApp reste « en
  attente » jusqu'à ce que le restaurant la confirme.
- **Accès protégés** : connexion sécurisée, rôles distincts (propriétaire,
  gérant, livreur), limitation des tentatives de connexion, contrôle des
  images et des fichiers envoyés. Toutes les vérifications sont faites côté
  serveur.
- **Aucune donnée fictive chez vous** : un site de production démarre vide ;
  le contenu de démonstration ne peut se charger qu'en mode démonstration.
- **Accessibilité et référencement** : navigation au clavier, lecteurs
  d'écran, contrastes vérifiés, pages optimisées pour Google (sitemap,
  balises de partage, données structurées du restaurant).
- **Testé** : près de 500 tests automatiques (332 côté serveur, 154 côté
  site), dont des contrôles d'accessibilité en français et en arabe.

---

## Sous le capot

| Partie | Technologies |
| --- | --- |
| Serveur et API | Python, Django, Django REST Framework, PostgreSQL |
| Site, administration, application livreur | React, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, i18next |
| Mise en production | Docker, Gunicorn, Nginx, HTTPS ; ou Vercel et Supabase |
| Qualité | pytest, Vitest, Testing Library, axe-core, Ruff, ESLint, Prettier |

Documentation technique :

- [README](README.md) : installation, configuration, tests ;
- [Architecture](docs/architecture.md) ;
- [Base de données](docs/database.md) ;
- [API](docs/api.md) ;
- [Mise en production](docs/deployment.md) ;
- [Personnaliser pour un restaurant](docs/CLIENT_CUSTOMIZATION.md).

---

## Essayer le projet

Le [README](README.md#getting-started) décrit l'installation pas à pas
(Docker pour la base de données, Django, puis le site). Deux commandes
chargent la démonstration :

- `python manage.py seed_demo` : 17 plats sur 5 catégories, 3 offres
  (Menu burger, Menu tacos, Menu famille), 5 quartiers de Casablanca,
  2 codes promo et 2 livreurs de démo ;
- `python manage.py seed_demo_orders` : 30 jours de commandes fictives pour
  remplir le tableau de bord.

Toutes ces données sont fictives et réservées au développement ou à un site
de démonstration (`RESTOFLOW_MODE=demo`).

| Adresse | Pour qui |
| --- | --- |
| `/` | Les clients : le site et la carte |
| `/admin` | L'équipe du restaurant |
| `/livreur` | Les livreurs |
