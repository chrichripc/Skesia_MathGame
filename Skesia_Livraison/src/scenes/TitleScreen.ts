import Phaser from 'phaser';
import { LevelManager } from '../LevelManager.js';
import { UserManager } from '../UserManager';
import * as utils from '../utils';

export class TitleScreen extends Phaser.Scene {
  // Éléments UI
  uiContainer!: Phaser.GameObjects.DOMElement;

  // Contrôles d'entrée - gestionnaires d'événements HTML
  keydownHandler?: (event: KeyboardEvent) => void;
  clickHandler?: (event: Event) => void;

  // Audio
  backgroundMusic!: Phaser.Sound.BaseSound;

  // Drapeaux d'état
  isStarting: boolean = false;

  constructor() {
    super({
      key: "MenuScene",
    });
    this.isStarting = false;
  }

  init(): void {
    // Réinitialiser le drapeau de démarrage
    this.isStarting = false;
  }

  create(): void {
    // Créer l'UI DOM (inclut l'arrière-plan)
    this.createDOMUI();

    // Configurer les contrôles d'entrée
    this.setupInputs();

    // Initialiser les sons avec un délai pour s'assurer que les assets sont prêts
    this.time.delayedCall(100, () => {
      this.initializeSounds();
      // Jouer la musique de fond après l'initialisation
      this.playBackgroundMusic();
    });

    // Écouter l'arrêt de la scène pour nettoyer les écouteurs d'événements
    this.events.once('shutdown', () => {
      this.cleanupEventListeners();
    });
  }

  createDOMUI(): void {
    // Vérifier l'état de connexion
    const currentUser = UserManager.getCurrentUser();
    const isLoggedIn = !!currentUser;
    const username = currentUser?.username || '';

    let uiHTML = `
      <div id="title-screen-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] flex flex-col justify-center items-center font-[SupercellMagic] overflow-hidden" style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);">
        
        <!-- Animated Background Elements -->
        <div class="absolute inset-0 overflow-hidden">
          <!-- Gradient Overlay Animation -->
          <div class="absolute inset-0 animate-gradient-shift" style="background: linear-gradient(45deg, rgba(102, 51, 153, 0.3), rgba(0, 150, 136, 0.3), rgba(255, 152, 0, 0.3)); background-size: 400% 400%;"></div>
          
          <!-- Floating Stars & Sparkles (Preserved) -->
          <div class="star" style="top: 10%; left: 15%; animation-delay: 0s;"></div>
          <div class="star" style="top: 20%; left: 80%; animation-delay: 0.5s;"></div>
          <div class="star" style="top: 60%; left: 10%; animation-delay: 1s;"></div>
          <div class="star" style="top: 70%; left: 90%; animation-delay: 1.5s;"></div>
          
          <!-- Floating Circles (Preserved) -->
          <div class="floating-circle" style="width: 100px; height: 100px; top: 10%; left: -5%; animation-duration: 15s;"></div>
          <div class="floating-circle" style="width: 60px; height: 60px; top: 70%; left: 85%; animation-duration: 12s; animation-delay: 2s;"></div>
        </div>
        
        <!-- Auth Button (Top Right) -->
        <div class="absolute top-4 right-4 pointer-events-auto z-50">
          ${isLoggedIn
        ? `<div class="flex items-center space-x-2">
                 <span class="text-white text-shadow-md">👤 ${username}</span>
                 <button id="logout-button" class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-lg text-sm transition-colors border-2 border-red-700 shadow-lg">Déconnexion</button>
               </div>`
        : `<button id="login-open-btn" class="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-lg transition-transform hover:scale-105 border-b-4 border-blue-800 shadow-xl flex items-center">
                 <span>🔑 Connexion</span>
               </button>`
      }
        </div>

        <!-- Main Content Container -->
        <div class="flex flex-col items-center justify-center space-y-8 w-full text-center pointer-events-auto relative z-10 transition-all duration-300" id="main-menu-content">
          
          <!-- Game Title -->
          <div class="flex-shrink-0 flex items-center justify-center mb-4">
            <img id="game-title-image" 
                 src="https://cdn-game-mcp.gambo.ai/dc990184-6482-4dd2-af0d-b56ad443768e/images/skesia_game_title.png" 
                 alt="SKESIA" 
                 class="max-h-[180px] mx-8 object-contain pointer-events-none animate-title-glow"
                 style="filter: drop-shadow(0 0 20px rgba(255, 200, 100, 0.8)) drop-shadow(0 0 40px rgba(255, 150, 50, 0.5));" />
          </div>

          <!-- Fyx Character -->
          <div class="flex-shrink-0 flex items-center justify-center relative">
            <div class="absolute w-52 h-52 rounded-full animate-pulse-ring" style="background: radial-gradient(circle, rgba(255,200,100,0.4) 0%, rgba(255,150,50,0.2) 50%, transparent 70%);"></div>
            <img src="https://cdn-game-mcp.gambo.ai/52f60e30-a5af-4402-b0d1-6b663713d65f/animations/skesia_new_idle_R/frame_1.png" 
                 alt="Skesia Fox" 
                 class="w-40 h-40 object-contain animate-float-character relative z-10" />
          </div>

          <!-- Subtitle -->
          <div class="text-2xl font-bold text-white mb-4 animate-text-shimmer" style="text-shadow: 0 0 10px rgba(255, 200, 100, 0.8), 3px 3px 6px rgba(0,0,0,0.5);">
            Apprends en t'amusant !
          </div>

          <!-- Play Button -->
          <button id="play-button" class="game-btn game-btn-green game-btn-lg text-3xl cursor-pointer animate-button-glow transform transition-transform hover:scale-105 active:scale-95">
            JOUER
          </button>
          
          <div class="text-lg text-white opacity-80 mt-4 animate-fade-pulse">
            Appuie sur ENTRÉE ou clique pour commencer
          </div>
        </div>

        <!-- Auth Modal (Hidden by default) -->
        <div id="auth-modal" class="absolute inset-0 bg-black/80 z-[2000] hidden flex flex-col justify-center items-center pointer-events-auto backdrop-blur-sm">
          <div class="relative bg-gradient-to-b from-[#2c3e50] to-[#34495e] p-8 rounded-2xl border-4 border-[#3498db] shadow-[0_0_50px_rgba(52,152,219,0.5)] w-[400px] max-w-[90%] transform scale-95 opacity-0 transition-all duration-300" id="auth-modal-content">
            
            <!-- Close Button -->
            <button id="auth-close-btn" class="absolute top-2 right-2 text-gray-400 hover:text-white text-xl w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors">✕</button>
            
            <h2 class="text-3xl text-white mb-6 text-center text-shadow-lg font-bold">Mon Compte</h2>
            
            <!-- Tabs -->
            <div class="flex mb-6 bg-[#1a252f] rounded-lg p-1">
              <button id="tab-login" class="flex-1 py-2 rounded-md text-white font-bold transition-all bg-[#3498db] shadow-md">Connexion</button>
              <button id="tab-register" class="flex-1 py-2 rounded-md text-gray-400 font-bold transition-all hover:text-white hover:bg-white/5">Créer</button>
            </div>
            
            <!-- Form Fields -->
            <div class="space-y-4">
              <div class="relative group">
                <span class="absolute left-3 top-3 text-gray-400 group-focus-within:text-[#3498db] transition-colors">👤</span>
                <input type="text" id="auth-username" placeholder="Pseudo" class="w-full bg-[#1a252f] text-white border-2 border-[#1a252f] focus:border-[#3498db] rounded-xl pl-10 pr-4 py-3 outline-none transition-all placeholder-gray-500 font-sans" maxlength="12">
              </div>
              
              <div class="relative group">
                <span class="absolute left-3 top-3 text-gray-400 group-focus-within:text-[#3498db] transition-colors">🔒</span>
                <input type="password" id="auth-password" placeholder="Mot de passe" class="w-full bg-[#1a252f] text-white border-2 border-[#1a252f] focus:border-[#3498db] rounded-xl pl-10 pr-4 py-3 outline-none transition-all placeholder-gray-500 font-sans">
              </div>
            </div>
            
            <!-- Action Button -->
            <button id="auth-action-btn" class="w-full bg-gradient-to-r from-[#2ecc71] to-[#27ae60] text-white font-bold text-xl py-3 rounded-xl mt-6 transform transition-all hover:translate-y-[-2px] hover:shadow-lg active:translate-y-[1px] border-b-4 border-[#219150]">
              SE CONNECTER
            </button>
            
            <div id="auth-message" class="mt-4 text-center text-sm font-sans min-h-[20px]"></div>
          </div>
        </div>

        <!-- Custom Styles appended... -->
        <style>
          /* ... existing animations ... */
          .text-shadow-md { text-shadow: 1px 1px 2px rgba(0,0,0,0.5); }
          .font-sans { font-family: 'Inter', sans-serif; } /* Fallback/Modern font for inputs */
        </style>
      </div>
    `;

    // Ajouter l'élément DOM à la scène
    this.uiContainer = utils.initUIDom(this, uiHTML);
  }

  setupInputs(): void {
    // Ajouter les écouteurs d'événements HTML pour le bouton de jeu
    const handleStart = (event: Event) => {
      event.preventDefault();
      this.startGame();
    };

    // Écouter les événements de touche Entrée et Espace sur le document
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Enter' || event.code === 'Space') {
        event.preventDefault();
        this.startGame();
      }
    };

    // Ajouter les écouteurs d'événements
    document.addEventListener('keydown', handleKeyDown);

    // Ajouter l'événement clic au bouton de jeu
    const playButton = document.getElementById('play-button');
    if (playButton) {
      playButton.addEventListener('click', handleStart);
    }

    // Éléments du modal d'authentification
    const authModal = document.getElementById('auth-modal');
    const authCloseBtn = document.getElementById('auth-close-btn');
    const loginOpenBtn = document.getElementById('login-open-btn');

    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const authActionBtn = document.getElementById('auth-action-btn');
    const authMessage = document.getElementById('auth-message');

    let isLoginMode = true;

    // Ouvrir le modal
    if (loginOpenBtn) {
      loginOpenBtn.addEventListener('click', () => {
        authModal?.classList.remove('hidden');
        authModal?.classList.add('flex');
        // Petit délai pour permettre le changement d'affichage avant la transition d'opacité
        setTimeout(() => {
          document.getElementById('auth-modal-content')?.classList.remove('opacity-0', 'scale-95');
        }, 10);
      });
    }

    // Fermer le modal
    const closeModal = () => {
      document.getElementById('auth-modal-content')?.classList.add('opacity-0', 'scale-95');
      setTimeout(() => {
        authModal?.classList.add('hidden');
        authModal?.classList.remove('flex');
      }, 300);
    };

    if (authCloseBtn) {
      authCloseBtn.addEventListener('click', closeModal);
    }

    // Changer d'onglet
    const setLoginMode = (login: boolean) => {
      isLoginMode = login;
      if (login) {
        tabLogin?.classList.add('bg-[#3498db]', 'text-white', 'shadow-md');
        tabLogin?.classList.remove('text-gray-400', 'hover:bg-white/5');
        tabRegister?.classList.remove('bg-[#3498db]', 'text-white', 'shadow-md');
        tabRegister?.classList.add('text-gray-400', 'hover:bg-white/5');
        if (authActionBtn) {
          authActionBtn.innerText = "SE CONNECTER";
          authActionBtn.className = "w-full bg-gradient-to-r from-[#2ecc71] to-[#27ae60] text-white font-bold text-xl py-3 rounded-xl mt-6 transform transition-all hover:translate-y-[-2px] hover:shadow-lg active:translate-y-[1px] border-b-4 border-[#219150]"; // Vert
        }
      } else {
        tabRegister?.classList.add('bg-[#3498db]', 'text-white', 'shadow-md');
        tabRegister?.classList.remove('text-gray-400', 'hover:bg-white/5');
        tabLogin?.classList.remove('bg-[#3498db]', 'text-white', 'shadow-md');
        tabLogin?.classList.add('text-gray-400', 'hover:bg-white/5');
        if (authActionBtn) {
          authActionBtn.innerText = "CRÉER UN COMPTE";
          authActionBtn.className = "w-full bg-gradient-to-r from-[#3498db] to-[#2980b9] text-white font-bold text-xl py-3 rounded-xl mt-6 transform transition-all hover:translate-y-[-2px] hover:shadow-lg active:translate-y-[1px] border-b-4 border-[#2573a7]"; // Bleu
        }
      }
      if (authMessage) authMessage.innerText = "";
    };

    if (tabLogin) tabLogin.addEventListener('click', () => setLoginMode(true));
    if (tabRegister) tabRegister.addEventListener('click', () => setLoginMode(false));

    // Gérer l'action d'authentification
    if (authActionBtn) {
      authActionBtn.addEventListener('click', () => {
        const usernameInput = document.getElementById('auth-username') as HTMLInputElement;
        const passwordInput = document.getElementById('auth-password') as HTMLInputElement;
        const username = usernameInput?.value?.trim();
        const password = passwordInput?.value?.trim();

        if (!username || !password) {
          if (authMessage) {
            authMessage.style.color = "#e74c3c";
            authMessage.innerText = "Veuillez remplir tous les champs.";
          }
          return;
        }

        if (isLoginMode) {
          // Connexion
          const success = UserManager.login(username, password);
          if (success) {
            if (authMessage) {
              authMessage.style.color = "#2ecc71";
              authMessage.innerText = "Connexion réussie !";
            }
            setTimeout(() => {
              window.location.reload(); // Recharger pour mettre à jour l'IU et charger les données utilisateur
            }, 500);
          } else {
            if (authMessage) {
              authMessage.style.color = "#e74c3c";
              authMessage.innerText = "Nom d'utilisateur ou mot de passe incorrect.";
            }
          }
        } else {
          // Inscription
          const result = UserManager.register(username, password);
          if (result.success) {
            if (authMessage) {
              authMessage.style.color = "#2ecc71";
              authMessage.innerText = "Compte créé avec succès !";
            }
            setTimeout(() => {
              window.location.reload();
            }, 800);
          } else {
            if (authMessage) {
              authMessage.style.color = "#e74c3c";
              authMessage.innerText = result.message;
            }
          }
        }
      });
    }

    // Ajouter l'événement clic au bouton de déconnexion
    const logoutButton = document.getElementById('logout-button');
    if (logoutButton) {
      logoutButton.addEventListener('click', () => {
        UserManager.logout();
      });
    }

    // Stocker les écouteurs d'événements pour le nettoyage
    this.keydownHandler = handleKeyDown;
    this.clickHandler = handleStart;
  }

  initializeSounds(): void {
    // Vérifier si la clé audio existe avant de créer le son
    if (this.cache.audio.exists("main_theme")) {
      this.backgroundMusic = this.sound.add("main_theme", {
        volume: 0.6,
        loop: true
      });
      console.log('Musique de fond initialisée avec succès');
    } else {
      console.warn('Clé audio "main_theme" introuvable dans le cache, musique de fond ignorée');
    }
  }

  playBackgroundMusic(): void {
    // Jouer la musique de fond initialisée
    if (this.backgroundMusic) {
      this.backgroundMusic.play();
      console.log('Lecture de la musique de fond démarrée');
    } else {
      console.log('Musique de fond non disponible, lecture ignorée');
    }
  }

  startGame(): void {
    // Empêcher les déclenchements multiples
    if (this.isStarting) return;
    this.isStarting = true;

    // Nettoyer les écouteurs d'événements
    this.cleanupEventListeners();

    // Arrêter la musique de fond
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Ajouter un effet de transition
    this.cameras.main.fadeOut(500, 0, 0, 0);

    // Démarrer la scène de sélection après un délai
    this.time.delayedCall(500, () => {
      this.scene.start("SelectionScene");
    });
  }

  cleanupEventListeners(): void {
    // Supprimer les écouteurs d'événements HTML
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
    }

    if (this.clickHandler) {
      const playButton = document.getElementById('play-button');
      if (playButton) {
        playButton.removeEventListener('click', this.clickHandler);
      }
    }

    // Nettoyer la déconnexion (bien que la déconnexion recharge la page, c'est une bonne pratique)
    const logoutButton = document.getElementById('logout-button');
    if (logoutButton) {
      // Nous avons utilisé une fonction anonyme pour la déconnexion, donc nous ne pouvons pas l'enlever facilement à moins de la stocker.
      // Mais comme la déconnexion recharge la page, cela importe moins.
      // Cependant, pour être rigoureux, nous devrions être prudents.
      // Pour l'instant, comme TitleScreen est détruit au démarrage du jeu, nous devons accepter que l'écouteur anonyme puisse persister sur l'élément DOM si nous ne détruisions pas l'élément DOM.
      // Mais nous détruisons la scène, et généralement le conteneur DOM est détruit ?
      // Phaser DOM elements dans `add.dom` se nettoient généralement eux-mêmes quand la scène s'arrête.
      // Mais nous avons ajouté des écouteurs réguliers aux éléments À L'INTÉRIEUR du conteneur DOM Phaser ?
      // En fait `createFromHTML` crée des éléments.
      // Si nous avons utilisé `document.getElementById`, nous nous attachons aux éléments dans le DOM.
      // Donc oui, bon de nettoyer si on peut.
      // Mais pour la déconnexion qui rafraîchit la page, c'est bon.
    }
  }

  update(): void {
    // L'écran titre n'a pas besoin de logique de mise à jour spéciale
  }
}
