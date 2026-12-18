# Connecter RestoFlow à Supabase

RestoFlow utilise React/Vite et une API Django. Django se connecte à PostgreSQL ;
les clés Supabase ne doivent pas être ajoutées au frontend ou à la landing page.

## Profil local séparé

La configuration habituelle reste dans `.env`. Pour travailler explicitement
avec une base hébergée, créer `.env.supabase.local` à la racine du dépôt et
renseigner les valeurs privées. Ce fichier est ignoré par Git.

```dotenv
DJANGO_SECRET_KEY=YOUR_RANDOM_DJANGO_SECRET
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
DATABASE_URL=postgres://postgres.PROJECT_REF:YOUR_PASSWORD@YOUR_POOLER_HOST:5432/postgres?sslmode=require
DB_CONN_MAX_AGE=0
SUPABASE_URL=https://PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_ONLY_KEY
SUPABASE_STORAGE_BUCKET=media
AUTO_BOOTSTRAP_DATABASE=false
RESTOFLOW_MODE=production
CSRF_TRUSTED_ORIGINS=http://localhost:5180,http://127.0.0.1:5180
CORS_ALLOWED_ORIGINS=http://localhost:5180,http://127.0.0.1:5180
PUBLIC_SITE_URL=http://127.0.0.1:5180
```

Copier les paramètres exacts depuis **Supabase → Connect → Session pooler**.
Encoder les caractères réservés du mot de passe dans l’URL. Une clé publique,
une clé de service ou le secret JWT ne remplacent pas le mot de passe PostgreSQL.

Depuis PowerShell, à la racine du dépôt :

```powershell
$env:DJANGO_ENV_FILE = '.env.supabase.local'
backend/.venv/Scripts/python.exe backend/manage.py check
# Quand l’accès à la base est confirmé :
backend/.venv/Scripts/python.exe backend/manage.py runserver 127.0.0.1:8010
```

Configurer le proxy du frontend sur `http://127.0.0.1:8010` pour utiliser ce
backend. La landing page reste un site statique indépendant sur le port 5500.

Les variables du processus prennent toujours le dessus sur le fichier choisi.
Pour revenir au profil habituel dans ce terminal :

```powershell
Remove-Item Env:DJANGO_ENV_FILE
```

## Hébergement

Sur l’hébergement, renseigner les secrets dans les variables d’environnement de
la plateforme, jamais dans le dépôt. `DATABASE_URL` a priorité sur
`POSTGRES_URL`, y compris en local. Les URL Supabase du pooler transactionnel
(port 6543) sont acceptées : les paramètres spécifiques à d’autres clients sont
filtrés et les curseurs serveur désactivés. Le chiffrement SSL est activé par
défaut pour les URL PostgreSQL ; un PostgreSQL local sans TLS peut utiliser
explicitement `sslmode=disable`.

Avec `SUPABASE_URL` et une clé de service, les fichiers passent par Supabase
Storage en développement comme en production. Sans ces valeurs, le stockage
reste local. Les tests utilisent toujours un stockage de fichiers temporaire.

Pour une base existante, `AUTO_BOOTSTRAP_DATABASE=false` empêche le démarrage
Vercel de lancer automatiquement migrations et chargement initial. Examiner
les migrations avant de décider de les appliquer. Ne pas lancer les tests
avec les identifiants de production : utiliser une base de test séparée.

## État de la vérification du 18 décembre 2026

Les paramètres transmis ont été préparés dans le profil privé, mais la connexion
n’a pas pu être validée : le pooler de session répond **tenant/user not found**
et l’hôte direct n’a pas pu être résolu. Vérifier l’état du projet et recopier
les paramètres actuels de son écran Connect avant de démarrer sur cette base.
Aucune migration, import SQL ou écriture en production n’a été effectué.

Le push Git livre la configuration applicative et la documentation. Il ne
configure pas les variables de la plateforme d’hébergement. Renouveler les
identifiants de production partagés dans la conversation, puis remplacer leurs
valeurs dans les profils privés et sur l’hébergement.
