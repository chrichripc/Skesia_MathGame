import Phaser from 'phaser';
import * as utils from '../utils';
import type { GameEndData } from './GameEndScene';
import { GameDataManager } from '../GameDataManager';

export class DartMathUIScene extends Phaser.Scene {
  // Éléments d'interface utilisateur
  uiContainer!: Phaser.GameObjects.DOMElement;

  // Référence au jeu
  gameScene!: Phaser.Scene;
  totalRounds: number = 10;

  // Gestionnaires d'entrée
  clickHandlers: ((event: Event) => void)[] = [];

  // Son
  uiClickSound!: Phaser.Sound.BaseSound;

  // État initial
  initialExpression: string = '';
  initialTime: number = 10;

  constructor() {
    super({
      key: "DartMathUIScene",
    });
  }

  init(data: { gameScene: Phaser.Scene; totalRounds: number; initialExpression?: string; initialTime?: number }): void {
    this.gameScene = data.gameScene;
    this.totalRounds = data.totalRounds;
    this.initialExpression = data.initialExpression || '';
    this.initialTime = data.initialTime || 10;
  }

  create(): void {
    // Initialiser les sons
    this.initializeSounds();

    // Créer l'interface utilisateur DOM
    this.createDOMUI();

    // Définir les valeurs initiales
    if (this.initialExpression) {
      this.updateQuestionDisplay(this.initialExpression);
    }
    this.updateTimerDisplay(this.initialTime);

    // Configurer les gestionnaires d'entrée
    this.setupInputs();

    // Écouter les événements du jeu
    this.setupGameEventListeners();

    // Écouter l'arrêt de la scène
    this.events.once('shutdown', () => {
      this.cleanupEventListeners();
    });
  }

  initializeSounds(): void {
    this.uiClickSound = this.sound.add("ui_click", { volume: 0.3 });
  }

  createDOMUI(): void {
    const uiHTML = `
      <div id="dart-math-ui" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-[SupercellMagic]">
        
        <!-- En-tête -->
        <div class="flex flex-col items-center p-3 pointer-events-auto">
          
          <!-- Rangée supérieure : Bouton Retour et Logo -->
          <div class="relative flex justify-between items-center w-full mb-4 min-h-[6rem]">
            <button id="back-btn" class="game-btn game-btn-gray px-3 py-1 text-xs">
              ← Retour
            </button>
            
            <img src="https://cdn-game-mcp.gambo.ai/0a4e9621-0d7b-4281-b016-5872ff2db954/images/dart_math_logo.png" 
                 alt="Dart Math" 
                 class="h-24 object-contain absolute left-1/2 -translate-x-1/2"
                 style="filter: drop-shadow(2px 2px 4px rgba(0,0,0,0.5));" />
            
            <!-- Score -->
            <div class="game-3d-container-[#f59e0b] px-3 py-1 text-white text-sm">
              ⭐ <span id="score-display">0</span>
            </div>
          </div>
          
          <!-- Rangée de statistiques -->
          <div class="grid grid-cols-3 items-center w-full max-w-md mb-4 gap-4">
            
            <!-- Vies (Aligné à droite dans la colonne de gauche) -->
            <div class="justify-self-end game-3d-container-[#dc2626] px-3 py-1 text-white text-sm flex items-center gap-1">
              <span id="lives-display">❤️❤️❤️</span>
            </div>
            
            <!-- Minuteur (Centré) -->
            <div class="justify-self-center game-3d-container-[#7c3aed] px-4 py-2 text-yellow-300 flex items-center gap-2" style="font-size: 20px; min-width: 80px; justify-content: center;">
              <span>⏱️</span>
              <span id="timer-display">10</span>
            </div>
            
            <!-- Manche (Aligné à gauche dans la colonne de droite) -->
            <div class="justify-self-start game-3d-container-[#2563eb] px-3 py-1 text-white text-sm flex items-center gap-1">
              <span>📍</span>
              <span id="round-display">1</span>/<span>${this.totalRounds}</span>
            </div>
            
          </div>
          
          <!-- Affichage de la question -->
          <div id="question-container" class="game-3d-container-[#1e3a5f] px-6 py-3 mb-4">
            <span id="question-display" class="text-yellow-300 text-2xl" style="text-shadow: 2px 2px 0px #000;">
              
            </span>
          </div>
          
        </div>
        
        <!-- Message Temps Écoulé (Masqué initialement) -->
        <div id="time-up-message" class="hidden fixed inset-0 flex items-center justify-center pointer-events-none z-[1500]">
          <div class="text-red-500 text-4xl font-bold animate-bounce" style="text-shadow: 3px 3px 0px #000;">
            ⏰ Temps écoulé !
          </div>
        </div>
        
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
  }

  setupInputs(): void {
    // Bouton retour
    const handleBack = (event: Event) => {
      event.preventDefault();
      this.uiClickSound.play();
      (this.gameScene as any).exitToMenu();
    };

    const backBtn = document.getElementById('back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', handleBack);
      this.clickHandlers.push(handleBack);
    }

  }

  setupGameEventListeners(): void {
    // Écouter le début de la manche
    this.gameScene.events.on('roundStarted', (data: {
      round: number;
      expression: string;
      timeLimit: number
    }) => {
      this.updateRoundDisplay(data.round);
      this.updateQuestionDisplay(data.expression);
      this.updateTimerDisplay(data.timeLimit);
    });

    // Écouter les mises à jour du minuteur
    this.gameScene.events.on('timerUpdated', (time: number) => {
      this.updateTimerDisplay(time);
    });

    // Écouter les mises à jour du score
    this.gameScene.events.on('scoreUpdated', (score: number) => {
      this.updateScoreDisplay(score);
    });

    // Écouter les mises à jour des vies
    this.gameScene.events.on('livesUpdated', (lives: number) => {
      this.updateLivesDisplay(lives);
    });

    // Écouter le temps écoulé
    this.gameScene.events.on('timeUp', () => {
      this.showTimeUpMessage();
    });

    // Écouter la fin de la partie
    this.gameScene.events.on('gameOver', (data: {
      completed: boolean;
      score: number;
      rounds: number;
      correctCount: number;
      livesRemaining: number;
      coins: number;
    }) => {
      this.showGameOverScreen(data);
    });
  }

  updateRoundDisplay(round: number): void {
    const roundDisplay = document.getElementById('round-display');
    if (roundDisplay) {
      roundDisplay.textContent = round.toString();
    }
  }

  updateQuestionDisplay(expression: string): void {
    const questionDisplay = document.getElementById('question-display');
    if (questionDisplay) {
      questionDisplay.textContent = expression;
    }
  }

  updateTimerDisplay(time: number): void {
    const timerDisplay = document.getElementById('timer-display');
    if (timerDisplay) {
      timerDisplay.textContent = Math.ceil(time).toString();

      // Change la couleur quand le temps est bas
      if (time <= 3) {
        timerDisplay.style.color = '#ef4444';
        timerDisplay.style.animation = 'pulse 0.5s ease-in-out infinite';
      } else {
        timerDisplay.style.color = '#fde047';
        timerDisplay.style.animation = '';
      }
    }
  }

  updateScoreDisplay(score: number): void {
    const scoreDisplay = document.getElementById('score-display');
    if (scoreDisplay) {
      scoreDisplay.textContent = score.toString();
    }
  }

  updateLivesDisplay(lives: number): void {
    const livesDisplay = document.getElementById('lives-display');
    if (livesDisplay) {
      let heartsHTML = '';
      for (let i = 0; i < 3; i++) {
        if (i < lives) {
          heartsHTML += '❤️';
        } else {
          heartsHTML += '🖤';
        }
      }
      livesDisplay.innerHTML = heartsHTML;
    }
  }

  showTimeUpMessage(): void {
    const message = document.getElementById('time-up-message');
    if (message) {
      message.classList.remove('hidden');

      // Masquer après 1 seconde
      setTimeout(() => {
        message.classList.add('hidden');
      }, 1000);
    }
  }

  showGameOverScreen(data: {
    completed: boolean;
    score: number;
    rounds: number;
    correctCount: number;
    livesRemaining: number;
    coins: number;
  }): void {
    // Arrêter la musique de fond
    const gameScene = this.gameScene as any;
    if (gameScene.backgroundMusic) {
      gameScene.backgroundMusic.stop();
    }

    // Nettoyer l'interface utilisateur
    const dartUI = document.getElementById('dart-math-ui');
    if (dartUI) {
      dartUI.remove();
    }

    // Lancer la scène de fin de jeu unifiée
    // Mettre à jour les statistiques et le meilleur score
    GameDataManager.incrementGamesPlayed();
    GameDataManager.addCorrectAnswers(data.correctCount);
    if (data.score > 0) {
      GameDataManager.updateHighScore('darts', data.score);
    }

    const gameEndData: GameEndData = {
      gameName: 'Dart Math',
      isVictory: data.completed,
      score: data.score,
      coinsEarned: data.coins,
      correctAnswers: data.correctCount,
      totalQuestions: this.totalRounds,
      gameSceneKey: 'DartMathScene'
    };

    this.scene.start('GameEndScene', gameEndData);
  }

  cleanupEventListeners(): void {
    // Supprimer les gestionnaires de clic
    const backBtn = document.getElementById('back-btn');

    if (backBtn && this.clickHandlers[0]) {
      backBtn.removeEventListener('click', this.clickHandlers[0]);
    }

    this.clickHandlers = [];

    // Supprimer les écouteurs d'événements du jeu
    if (this.gameScene) {
      this.gameScene.events.off('roundStarted');
      this.gameScene.events.off('timerUpdated');
      this.gameScene.events.off('scoreUpdated');
      this.gameScene.events.off('livesUpdated');
      this.gameScene.events.off('timeUp');
      this.gameScene.events.off('gameOver');
    }
  }

  update(): void {
    // Mises à jour de l'interface utilisateur si nécessaire
  }
}
