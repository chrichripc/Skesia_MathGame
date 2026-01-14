# SKESIA - Plateforme de Mini-Jeux Éducatifs Assistée par IA

##  Présentation

**SKESIA** est une plateforme web interactive proposant une suite de mini-jeux mathématiques. L'innovation majeure du projet réside dans l'intégration de l'**Intelligence Artificielle Générative (Google Gemini)** pour créer dynamiquement des questions adaptées au niveau du joueur, garantissant une rejouabilité infinie et une difficulté progressive.

Ce projet a été développé avec une exigence de qualité "Ingénieur" (architecture modulaire, typage fort, documentation complète).

---

##  Stack Technique

### Frontend (Client)
- **Framework** : [Phaser 3](https://phaser.io/) (Moteur de jeu 2D)
- **Langage** : [TypeScript](https://www.typescriptlang.org/) (JavaScript typé pour la robustesse)
- **Build Tool** : [Vite](https://vitejs.dev/) (Compilation ultra-rapide)
- **Styling** : [TailwindCSS](https://tailwindcss.com/) (Pour les interfaces UI/DOM)

### Backend (Serveur & API)
- **Environnement** : [Node.js](https://nodejs.org/) & [Express](https://expressjs.com/) (Développement local)
- **Serverless** : [Vercel Functions](https://vercel.com/docs/functions) (Production)
- **Base de Données** : [Vercel KV](https://vercel.com/docs/storage/vercel-kv) (Redis) pour le classement en temps réel.
- **IA** : [Google Gemini API](https://ai.google.dev/) (Modèle `gemini-1.5-flash` pour la génération de contenu)

### Outils & DevOps
- **Gestionnaire de versions** : Git
- **Déploiement** : Vercel (CI/CD)

---

## 🚀 Installation & Lancement Local

Suivez ces instructions pour lancer le projet sur votre machine en mode développement.

### Pré-requis
- **Node.js** (version 18 ou supérieure)
- **npm** (inclus avec Node.js)
- Une clé API Google Gemini (dans un fichier `.env`)

### Procédure

1.  **Installation des dépendances**
    ```bash
    npm install
    npm install --prefix llm-server # Uniquement nécessaire pour le test local du backend Node classique
    ```

2.  **Configuration**
    Créez un fichier `.env` à la racine (et dans `llm-server/.env`) contenant votre clé API :
    ```env
    GEMINI_API_KEY=votre_cle_api_ici
    ```

3.  **Lancement (Mode Développeur)**
    Il est nécessaire de lancer deux terminaux :

    *Terminal 1 (Serveur Backend Local)* :
    ```bash
    cd llm-server
    npm start
    ```
    *Le serveur écoutera sur `http://localhost:3000`.*

    *Terminal 2 (Jeu Frontend)* :
    ```bash
    npm run dev
    ```
    *Le jeu sera accessible sur `http://localhost:8080`.*

---

## ☁️ Déploiement (Production)

Le projet est optimisé pour être déployé sur **Vercel**. L'architecture bascule automatiquement d'un serveur Node.js classique (en local) vers des "Serverless Functions" (en production) grâce au dossier `api/`.

### Méthode Rapide (Vercel CLI)

1.  Installez Vercel CLI (si nécessaire) :
    ```bash
    npm i -g vercel
    ```

2.  Lancez le déploiement :
    ```bash
    npx vercel
    ```
    Suivez les instructions à l'écran. Vercel détectera automatiquement la configuration.

3.  **Important : Variables d'environnement**
    Une fois le projet créé sur Vercel, allez dans **Settings > Environment Variables** sur votre tableau de bord Vercel et ajoutez :
    - `GEMINI_API_KEY` : Votre clé API Google.

4.  **Configuration Base de Données (Classement en ligne)**
    Le projet utilise **Vercel KV** (Redis) pour gérer le classement des joueurs.
    *   Allez dans l'onglet **Storage** de votre projet Vercel.
    *   Créez une base de données **Upstash for Redis**.
    *   Liez-la au projet. Cela ajoutera automatiquement les variables nécessaires (`KV_URL`, `KV_REST_API_TOKEN`).
    *   Redéployez le projet pour appliquer les changements.

---

##  Architecture du Projet

```text
/
├── api/                  # Fonctions Serverless pour Vercel (Production)
├── src/
│   ├── scenes/           # Scènes du jeu (Menu, MathRunner, Quiz, etc.)
│   ├── GameDataManager.ts # Gestion de l'état (Score, Pièces, Sauvegarde)
│   ├── QuestionManager.ts # Logique de récupération des questions (IA ou Local)
│   └── ...
├── llm-server/           # Serveur Express pour le développement local
├── public/               # Assets statiques (Images, Sons)
├── vercel.json           # Configuration de routage pour la production
└── package.json          # Dépendances et scripts
```

##  Auteur
Projet réalisé dans le cadre d'un cursus d'ingénierie.
