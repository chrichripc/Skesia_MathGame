import Phaser from 'phaser';
import * as utils from '../utils';
import { GameDataManager } from '../GameDataManager';
import { QuestionManager } from "../QuestionManager"; // adapte le chemin


export class SelectionScene extends Phaser.Scene {
  // Éléments UI
  uiContainer!: Phaser.GameObjects.DOMElement;

  // Contrôles d'entrée - Gestionnaires d'événements HTML
  clickHandlers: ((event: Event) => void)[] = [];

  // Audio
  backgroundMusic!: Phaser.Sound.BaseSound;
  uiClickSound!: Phaser.Sound.BaseSound;

  constructor() {
    super({
      key: "SelectionScene",
    });
  }
  private setQuestionMode(modeKey: string) {
    const qm = this.registry.get("questionManager");
    if (qm?.setMode) qm.setMode(modeKey);
    else console.warn("QuestionManager introuvable dans registry (key: questionManager)");
  }


  create(): void {
    // Initialisation des sons en premier
    this.initializeSounds();

    // Création de l'interface DOM
    this.createDOMUI();

    // Configuration des contrôles
    this.setupInputs();

    // Mise à jour de l'affichage des pièces
    this.updateCoinsDisplay();

    // Lancement de la musique de fond
    this.playBackgroundMusic();

    // Écoute de l'arrêt de la scène pour nettoyer les écouteurs d'événements
    this.events.once('shutdown', () => {
      this.cleanupEventListeners();
    });

    // Synchronisation automatique des scores locaux vers le cloud
    GameDataManager.syncAllLocalScoresToCloud().catch(err => console.error("Sync error:", err));
  }

  createDOMUI(): void {
    let uiHTML = `
      <div id="selection-screen-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] flex flex-col items-center font-[SupercellMagic]" style="background-image: url('assets/images/skesia_background.png'); background-size: cover; background-position: center; background-repeat: no-repeat;">
        
        <!-- En-tête avec Fyx -->
        <div class="flex flex-col items-center pt-8 pb-4 pointer-events-auto">
          <img src="assets/images/fyx_idle.png" 
               alt="Fyx Fox" 
               class="w-24 h-24 object-contain mb-4"
               style="filter: drop-shadow(2px 2px 4px rgba(0,0,0,0.5));" />
          <h1 class="text-white text-3xl font-bold mb-6" style="text-shadow: 3px 3px 0px #000000;">Choisis ton mini-jeu !</h1>
        </div>

        <!-- Grille des Mini-jeux -->
        <div class="flex flex-col items-center space-y-6 px-8 pointer-events-auto flex-1 justify-center">
          
          <!-- Bouton Math Runner -->
          <button id="math-runner-card" class="game-btn game-btn-green game-btn-lg w-72 flex items-center justify-start px-6 gap-4">
            <img src="assets/images/math_runner_icon.png" 
                 alt="Math Runner" 
                 class="w-14 h-14 object-contain" />
            <span class="text-lg">Math Runner</span>
          </button>

          <!-- Bouton Quiz Éclair -->
          <button id="quiz-card" class="game-btn game-btn-orange game-btn-lg w-72 flex items-center justify-start px-6 gap-4">
            <img src="assets/images/quiz_icon.png" 
                 alt="Quiz Éclair" 
                 class="w-14 h-14 object-contain" />
            <span class="text-lg">Quiz Éclair</span>
          </button>

          <!-- Bouton Flappy Math Fox -->
          <button id="flappy-card" class="game-btn game-btn-purple game-btn-lg w-72 flex items-center justify-start px-6 gap-4">
            <img src="assets/images/flappy_fox_icon.png" 
                 alt="Flappy Math Fox" 
                 class="w-14 h-14 object-contain" />
            <span class="text-lg">Flappy Fox</span>
          </button>

          <!-- Bouton Memory Math -->
          <button id="memory-card" class="game-btn game-btn-pink game-btn-lg w-72 flex items-center justify-start px-6 gap-4">
            <img src="assets/images/memory_math_icon.png" 
                 alt="Memory Math" 
                 class="w-14 h-14 object-contain" />
            <span class="text-lg">Memory Math</span>
          </button>

          <!-- Bouton Dart Math -->
          <button id="dart-card" class="game-btn game-btn-red game-btn-lg w-72 flex items-center justify-start px-6 gap-4">
            <img src="assets/images/dart_math_icon.png" 
                 alt="Dart Math" 
                 class="w-14 h-14 object-contain" />
            <span class="text-lg">Dart Math</span>
          </button>

        </div>

        <!-- Bouton Boutique -->
        <div class="pb-4 pointer-events-auto">
          <button id="shop-button" class="game-btn game-btn-orange game-btn-lg text-lg">
            Boutique (<span id="coins-display">0</span> pièces)
          </button>
        </div>

        <!-- Bouton Retour -->
        <div class="pb-8 pointer-events-auto">
          <button id="back-button" class="game-btn game-btn-gray text-lg">
            Retour
          </button>
        </div>

      </div>
    `;

    // Ajout de l'élément DOM à la scène
    this.uiContainer = utils.initUIDom(this, uiHTML);
  }
  setupInputs(): void {
    const qm = QuestionManager.getInstance();

    // Math Runner
    const handleMathRunner = (event: Event) => {
      event.preventDefault();
      this.uiClickSound.play();

      qm.setMode("MathrunnerScene");
      this.startMiniGame("MathRunnerInstructionsScene");
    };

    // Quiz
    const handleQuiz = (event: Event) => {
      event.preventDefault();
      this.uiClickSound.play();

      qm.setMode("QuizScene");
      this.startMiniGame("QuizInstructionsScene");
    };

    // Flappy Math Fox (LLM non branché -> fallback OK)
    const handleFlappy = (event: Event) => {
      event.preventDefault();
      this.uiClickSound.play();

      qm.setMode("flappy"); // optionnel, safe
      this.startMiniGame("FlappyMenuScene");
    };

    // Memory Math
    const handleMemory = (event: Event) => {
      event.preventDefault();
      this.uiClickSound.play();

      qm.setMode("MemoryMathScene");
      this.startMiniGame("MemoryMathInstructionsScene");
    };

    // Dart Math
    const handleDart = (event: Event) => {
      event.preventDefault();
      this.uiClickSound.play();

      qm.setMode("DarthMathScene");
      this.startMiniGame("DartMathInstructionsScene");
    };


    // Clic bouton Boutique
    const handleShop = (event: Event) => {
      event.preventDefault();
      this.uiClickSound.play();
      this.openShop();
    };

    // Clic bouton Retour
    const handleBack = (event: Event) => {
      event.preventDefault();
      this.uiClickSound.play();
      this.goBack();
    };

    // Ajout des écouteurs d'événements
    const mathRunnerCard = document.getElementById('math-runner-card');
    if (mathRunnerCard) {
      mathRunnerCard.addEventListener('click', handleMathRunner);
      this.clickHandlers.push(handleMathRunner);
    }

    const quizCard = document.getElementById('quiz-card');
    if (quizCard) {
      quizCard.addEventListener('click', handleQuiz);
      this.clickHandlers.push(handleQuiz);
    }

    const flappyCard = document.getElementById('flappy-card');
    if (flappyCard) {
      flappyCard.addEventListener('click', handleFlappy);
      this.clickHandlers.push(handleFlappy);
    }

    const memoryCard = document.getElementById('memory-card');
    if (memoryCard) {
      memoryCard.addEventListener('click', handleMemory);
      this.clickHandlers.push(handleMemory);
    }

    const dartCard = document.getElementById('dart-card');
    if (dartCard) {
      dartCard.addEventListener('click', handleDart);
      this.clickHandlers.push(handleDart);
    }

    const shopButton = document.getElementById('shop-button');
    if (shopButton) {
      shopButton.addEventListener('click', handleShop);
      this.clickHandlers.push(handleShop);
    }

    const backButton = document.getElementById('back-button');
    if (backButton) {
      backButton.addEventListener('click', handleBack);
      this.clickHandlers.push(handleBack);
    }
  }

  initializeSounds(): void {
    // Initialisation musique de fond (même que menu)
    this.backgroundMusic = this.sound.add("main_theme", {
      volume: 0.6,
      loop: true
    });

    // Son clic UI
    this.uiClickSound = this.sound.add("ui_click", {
      volume: 0.3
    });
  }

  playBackgroundMusic(): void {
    // Jouer la musique initialisée
    if (this.backgroundMusic) {
      this.backgroundMusic.play();
    }
  }

  startMiniGame(sceneKey: string): void {
    // Arrêter musique fond
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Nettoyer écouteurs
    this.cleanupEventListeners();

    // OPTION NUCLÉAIRE : Forcer l'arrêt de toutes les scènes de jeu pour éviter les chevauchements
    this.stopAllGameScenes();

    // Ajout effet transition
    this.cameras.main.fadeOut(500, 0, 0, 0);

    // Lancer mini-jeu après délai
    this.time.delayedCall(500, () => {
      this.scene.start(sceneKey);
    });
  }

  stopAllGameScenes(): void {
    // Liste de toutes les scènes de jeu possibles et leurs UIs
    const scenesToStop = [
      'MathRunnerScene', 'MathRunnerInstructionsScene',
      'QuizScene', 'QuizInstructionsScene',
      'FlappyGameScene', 'FlappyMenuScene', 'FlappyUIScene',
      'MemoryMathScene', 'MemoryMathUIScene', 'MemoryMathInstructionsScene',
      'DartMathScene', 'DartMathUIScene', 'DartMathInstructionsScene',
      'ShopScene', 'GameEndScene'
    ];

    scenesToStop.forEach(key => {
      // isActive vérifie si la scène tourne ou est en pause.
      // isVisible vérifie si elle est rendue.
      // On arrête si elle est dans un état actif.
      if (this.scene.get(key) && (this.scene.isActive(key) || this.scene.isPaused(key) || this.scene.isVisible(key))) {
        this.scene.stop(key);
      }
    });
  }

  goBack(): void {
    // Arrêter musique fond
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Nettoyer écouteurs
    this.cleanupEventListeners();

    // Ajout effet transition
    this.cameras.main.fadeOut(500, 0, 0, 0);

    // Retour menu après délai
    this.time.delayedCall(500, () => {
      this.scene.start("MenuScene");
    });
  }

  cleanupEventListeners(): void {
    // Supprimer tous les gestionnaires de clic
    const mathRunnerCard = document.getElementById('math-runner-card');
    const quizCard = document.getElementById('quiz-card');
    const flappyCard = document.getElementById('flappy-card');
    const memoryCard = document.getElementById('memory-card');
    const shopButton = document.getElementById('shop-button');
    const backButton = document.getElementById('back-button');

    if (mathRunnerCard && this.clickHandlers[0]) {
      mathRunnerCard.removeEventListener('click', this.clickHandlers[0]);
    }
    if (quizCard && this.clickHandlers[1]) {
      quizCard.removeEventListener('click', this.clickHandlers[1]);
    }
    if (flappyCard && this.clickHandlers[2]) {
      flappyCard.removeEventListener('click', this.clickHandlers[2]);
    }
    if (memoryCard && this.clickHandlers[3]) {
      memoryCard.removeEventListener('click', this.clickHandlers[3]);
    }
    const dartCard = document.getElementById('dart-card');
    if (dartCard && this.clickHandlers[4]) {
      dartCard.removeEventListener('click', this.clickHandlers[4]);
    }
    if (shopButton && this.clickHandlers[5]) {
      shopButton.removeEventListener('click', this.clickHandlers[5]);
    }
    if (backButton && this.clickHandlers[6]) {
      backButton.removeEventListener('click', this.clickHandlers[6]);
    }

    this.clickHandlers = [];
  }

  openShop(): void {
    // Arrêt musique
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Nettoyage écouteurs
    this.cleanupEventListeners();

    // Transition
    this.cameras.main.fadeOut(500, 0, 0, 0);

    // Lancer boutique après délai
    this.time.delayedCall(500, () => {
      this.scene.start("ShopScene");
    });
  }

  updateCoinsDisplay(): void {
    const coins = GameDataManager.getCoins();
    const coinsDisplay = document.getElementById('coins-display');
    if (coinsDisplay) {
      coinsDisplay.textContent = coins.toString();
    }
  }

  update(): void {
    // Mise à jour de l'affichage des pièces périodiquement
    this.updateCoinsDisplay();
  }
}