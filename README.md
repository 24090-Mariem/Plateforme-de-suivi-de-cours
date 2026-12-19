# PIS3 — Plateforme de suivi des cours

Application web de gestion scolaire : emplois du temps, séances, suivi de la progression des matières (CM / TD / TP) et évaluation des séances par le chef de classe.

Trois espaces :

| Rôle | Pages | Fonctions |
|---|---|---|
| Administrateur | `views/admin/` | Utilisateurs, groupes, matières, salles, périodes, semaines, emplois du temps, progression |
| Professeur | `views/profs/` | Son emploi du temps, progression de ses matières |
| Étudiant | `views/etudiants/` | Emploi du temps de son groupe, progression ; le chef de classe évalue les séances |

**Technologies :** Node.js 20+, Express 5, MySQL 8, JWT, HTML/CSS/JS sans framework.

---

## Installation locale

### 1. Prérequis
- Node.js 20 ou plus récent
- MySQL 8 (WAMP, XAMPP ou installation directe)

### 2. Dépendances
```bash
npm install
```

### 3. Configuration
```bash
cp .env.example .env
```
Remplissez `.env`. **`JWT_SECRET` est obligatoire** (32 caractères minimum) ; pour en générer un :
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 4. Base de données
```bash
mysql -u root -p -e "CREATE DATABASE school_db CHARACTER SET utf8mb4"
mysql -u root -p school_db < database/schema.sql
```

L'application ne doit **pas** se connecter en `root`. Créez un compte MySQL limité (SELECT, INSERT, UPDATE, DELETE sur `school_db`) ; le script génère un mot de passe et l'écrit dans `.env` :
```bash
npm run create-db-user                   # montre ce qui sera fait
npm run create-db-user -- --appliquer    # root avec mot de passe : MYSQL_ADMIN_PASSWORD=... devant
```

### Base existante (créée avant `schema.sql`) : migration

Les anciennes bases utilisent le moteur MyISAM, sans transactions ni clés étrangères. Pour les mettre à niveau :
```bash
mysqldump -u root -p school_db > sauvegarde.sql   # sauvegarde AVANT tout
npm run migrate-db -- --verifier                   # liste les problèmes, ne modifie rien
npm run migrate-db                                 # migre si les données sont propres
npm run migrate-db -- --nettoyer                   # corrige automatiquement les données, puis migre
```
La migration modifie la structure des tables : si `DB_USER` est le compte limité, lancez-la avec un compte administrateur : `MIGRATION_DB_USER=root MIGRATION_DB_PASSWORD=... npm run migrate-db`.

`--nettoyer` supprime les séances orphelines (professeur, salle, période ou matière supprimés) et, pour chaque créneau en conflit, garde la séance déjà évaluée, sinon la plus ancienne. La liste des séances supprimées est affichée.

### 5. Premier administrateur
```bash
npm run create-admin -- "Nom Admin" admin@exemple.com "MotDePasseSolide"
```

### 6. Lancement
```bash
npm run dev      # développement (redémarrage automatique)
npm start        # production
```
Ouvrez http://localhost:4000 : la page de connexion s'affiche.

`npm run verify` vérifie la configuration (fichiers, dépendances, `.env`) et signale les réglages dangereux.

---

## Mise en production : liste de contrôle

1. Partir de `.env.production.example` (copié en `.env` sur le serveur) et remplir chaque valeur :
   `NODE_ENV=production`, un **nouveau** `JWT_SECRET`, `JWT_EXPIRE=8h`, `CORS_ORIGIN` vide ou le domaine exact, `TRUST_PROXY=1`, un vrai compte SMTP.
2. Compte MySQL dédié (`npm run create-db-user -- --appliquer`), jamais `root`.
3. HTTPS obligatoire via un reverse proxy (Nginx, Caddy, hébergeur).
4. `npm run verify` : aucune ligne ❌.
5. Sauvegarde automatique de la base (ex. `mysqldump` chaque nuit).

En production, le serveur **refuse de démarrer** si `DB_USER=root`, si `DB_PASSWORD` est vide ou si `CORS_ORIGIN=*`.

---

## Déploiement avec Docker

```bash
cp .env.production.example .env    # remplir JWT_SECRET, DB_PASSWORD, MYSQL_ROOT_PASSWORD, EMAIL_*
docker compose up -d --build
docker compose exec app node scripts/create-admin.js "Nom Admin" admin@exemple.com "MotDePasseSolide"
```

- Le schéma `database/schema.sql` est créé automatiquement au **premier** démarrage de MySQL.
- Les données MySQL sont conservées dans le volume `db_data`.
- En production, placez l'application derrière un reverse proxy HTTPS (Nginx, Caddy…) et mettez `TRUST_PROXY=1` dans `.env`.

---

## Sécurité

- Toutes les routes de l'API demandent un token JWT (`Authorization: Bearer …`), sauf la connexion et la réinitialisation du mot de passe.
- Les routes d'écriture sont réservées aux administrateurs ; un étudiant ou un professeur ne peut lire que ses propres données.
- Mots de passe hachés avec bcrypt. Les anciens mots de passe en clair sont convertis à la connexion, ou en une fois avec `npm run migrate-passwords`.
- Limitation du nombre de tentatives : connexion, demande et vérification du code de réinitialisation.
- En-têtes de sécurité (Helmet, CSP) et CORS limité aux origines de `CORS_ORIGIN`.

---

## Tests

```bash
npm test                                             # contrôles d'accès, sans base de données
TEST_DB_NAME=school_db_test npm run test:integration # logique métier, sur une base de TEST
```
Les tests d'intégration créent puis suppriment leurs propres données. Ils refusent de tourner si le nom de la base ne contient pas « test ». La base de test doit avoir le schéma (`database/schema.sql`).

---

## Structure

```
app.js                  Point d'entrée (Express)
config/db.js            Connexion MySQL (pool)
controllers/            Logique métier
models/                 Accès aux données
routes/                 Endpoints de l'API, avec contrôle d'accès
middleware/             Authentification, CORS, limitation, réponses
services/               Logique partagée (séances, contrôle d'utilisation)
utils/                  Erreurs, validation, mots de passe, email
database/schema.sql     Schéma de la base
scripts/                create-admin, migrate-db, migrate-passwords, verify-setup
test/                   Tests automatiques
views/                  Frontend (admin, profs, etudiants, Login, assets)
```

## Principales routes de l'API

| Préfixe | Accès | Rôle |
|---|---|---|
| `/auth` | public | Connexion, vérification du token |
| `/password` | public (limité) | Mot de passe oublié par code email |
| `/admins`, `/profs`, `/matieres`, `/salles`, `/periodes`, `/api/seance` | administrateur | Gestion |
| `/students`, `/groupes`, `/semaines`, `/tableaux` | administrateur (écriture), connecté (lecture) | Gestion et consultation |
| `/api/emploi/data` | connecté, limité à ses propres données | Emploi du temps |
| `/api/progression/dashboard` | connecté | Progression des matières |
| `/api/seances-evaluation` | chef de classe | Évaluation des séances |

## Licence

Voir [LICENSE](LICENSE).
