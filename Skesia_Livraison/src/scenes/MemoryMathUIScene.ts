import Phaser from 'phaser';
import * as utils from '../utils';
import type { GameEndData } from './GameEndScene';
import { GameDataManager } from '../GameDataManager';
import { UserManager } from '../UserManager';
import { LeaderboardService } from '../LeaderBoardService';

export class MemoryMathUIScene extends Phaser.Scene {
  // Éléments d'interface utilisateur
  uiContainer!: Phaser.GameObjects.DOMElement;

  // Référence au jeu
  gameScene!: Phaser.Scene;
  totalPairs: number = 6;

  // Gestionnaires d'entrée
  clickHandlers: ((event: Event) => void)[] = [];

  // Son
  uiClickSound!: Phaser.Sound.BaseSound;

  constructor() {
    super({
      key: "MemoryMathUIScene",
    });
  }

  init(data: { gameScene: Phaser.Scene; totalPairs: number; initialTime?: number }): void {
    this.gameScene = data.gameScene;
    this.totalPairs = data.totalPairs;
    // Mise à jour initiale si fournie
    if (data.initialTime !== undefined) {
      // Besoin d'attendre que createDOMUI se produise dans create()
      this.events.once('create', () => {
        this.updateTimerDisplay(data.initialTime!);
      });
    }
  }

  create(): void {
    // Initialiser les sons
    this.initializeSounds();

    // Créer l'interface utilisateur DOM
    this.createDOMUI();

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
      <div id="memory-math-ui" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-[SupercellMagic]">
        
        <!-- En-tête -->
        <div class="flex flex-col items-center p-3 pointer-events-auto">
          
          <!-- Rangée supérieure : Bouton Retour et Titre -->
          <div class="relative flex justify-between items-center w-full mb-2 min-h-[6rem]">
            <button id="back-btn" class="game-btn game-btn-gray px-3 py-1 text-xs">
              ← Retour
            </button>
            
            <img src="https://cdn-game-mcp.gambo.ai/85fbdb58-62e8-4121-ba75-2a9ba53a12c8/images/memory_math_logo.png" 
                 alt="Memory Math" 
                 class="h-24 object-contain absolute left-1/2 -translate-x-1/2"
                 style="filter: drop-shadow(2px 2px 4px rgba(0,0,0,0.5));" />
          </div>
          
          <!-- Rangée de statistiques avec GROS Minuteur -->
          <div class="flex justify-center items-center gap-3 w-full">
            
            <!-- Paires -->
            <div class="game-3d-container-[#16a34a] px-3 py-1 text-white text-sm flex items-center gap-1">
              <span>✓</span>
              <span id="memory-matches-display">0</span>/<span id="memory-total-pairs">${this.totalPairs}</span>
            </div>
            
            <!-- GROS MINUTEUR - Chrono central -->
            <div class="game-3d-container-[#dc2626] px-5 py-2 text-yellow-300 flex items-center gap-2" style="font-size: 24px; min-width: 120px; justify-content: center;">
              <span>⏱️</span>
              <span id="memory-timer-display" style="font-variant-numeric: tabular-nums;">0:00</span>
            </div>
            
            <!-- Coups -->
            <div class="game-3d-container-[#2563eb] px-3 py-1 text-white text-sm flex items-center gap-1">
              <span>🔄</span>
              <span id="memory-moves-display">0</span>
            </div>
            
          </div>
          
        </div>
        
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
  }

  setupInputs(): void {
    // Bouton Retour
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
    // Écouter les mises à jour du minuteur
    this.gameScene.events.on('timerUpdated', (time: number) => {
      this.updateTimerDisplay(time);
    });

    // Écouter les mises à jour des coups
    this.gameScene.events.on('movesUpdated', (moves: number) => {
      this.updateMovesDisplay(moves);
    });

    // Écouter les paires trouvées
    this.gameScene.events.on('matchFound', (matches: number) => {
      this.updateMatchesDisplay(matches);
    });

    // Écouter la fin de la partie
    this.gameScene.events.on('gameComplete', async (data: {
      score: number;
      time: number;
      moves: number;
      coins: number;
    }) => {
      await this.showVictoryScreen(data);
    });
  }

  updateTimerDisplay(time: number): void {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    const timerDisplay = document.getElementById('memory-timer-display');
    if (timerDisplay) {
      timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
  }

  updateMovesDisplay(moves: number): void {
    const movesDisplay = document.getElementById('memory-moves-display');
    if (movesDisplay) {
      movesDisplay.textContent = moves.toString();
    }
  }

  updateMatchesDisplay(matches: number): void {
    const matchesDisplay = document.getElementById('memory-matches-display');
    if (matchesDisplay) {
      matchesDisplay.textContent = matches.toString();
    }
  }

  async showVictoryScreen(data: { score: number; time: number; moves: number; coins: number }): Promise<void> {
    // Arrêter la musique de fond
    const gameScene = this.gameScene as any;
    if (gameScene.backgroundMusic) {
      gameScene.backgroundMusic.stop();
    }

    // Nettoyer l'interface utilisateur
    const memoryUI = document.getElementById('memory-math-ui');
    if (memoryUI) {
      memoryUI.remove();
    }

    // Mettre à jour les statistiques et le meilleur score
    GameDataManager.incrementGamesPlayed();
    if (data.score > 0) {
      GameDataManager.updateHighScore('memory', data.score);
    }

    // Soumettre le score au leaderboard
    const username = UserManager.getCurrentUser()?.username || "guest";
    await LeaderboardService.submitRun({
      username,
      mode: "memory",
      score: data.score,
      correctAnswers: 0
    });

    // Lancer la scène de fin de jeu unifiée

    const gameEndData: GameEndData = {
      gameName: 'Memory Math',
      isVictory: true,
      score: data.score,
      coinsEarned: data.coins,
      time: data.time,
      moves: data.moves,
      gameSceneKey: 'MemoryMathScene'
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
      this.gameScene.events.off('timerUpdated');
      this.gameScene.events.off('movesUpdated');
      this.gameScene.events.off('matchFound');
      this.gameScene.events.off('gameComplete');
    }
  }

  update(): void {
    // Mises à jour de l'interface utilisateur si nécessaire
  }
}
