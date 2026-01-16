import Phaser from 'phaser';
import * as utils from '../utils';
import { GameDataManager } from '../GameDataManager';
import { UserManager } from '../UserManager';

// Interface pour les données de fin de jeu
export interface GameEndData {
  // Requis
  gameName: string;
  isVictory: boolean;

  // Stats à afficher (optionnel - s'affichera seulement si fourni)
  score?: number;
  coinsEarned?: number;
  correctAnswers?: number;
  totalQuestions?: number;
  distance?: number;
  level?: number;
  time?: number;
  moves?: number;

  // Navigation entre scènes
  gameSceneKey: string;
  menuSceneKey?: string;
}

export class GameEndScene extends Phaser.Scene {
  // Données de fin de jeu
  gameEndData!: GameEndData;
  uiContainer!: Phaser.GameObjects.DOMElement;

  // Gestionnaires d'entrées
  keydownHandler?: (event: KeyboardEvent) => void;

  // Sons
  victorySound?: Phaser.Sound.BaseSound;
  gameOverSound?: Phaser.Sound.BaseSound;

  constructor() {
    super({
      key: "GameEndScene",
    });
  }

  init(data: GameEndData): void {
    this.gameEndData = {
      menuSceneKey: 'SelectionScene',
      ...data
    };
  }

  create(): void {
    // Arrêter la scène de jeu précédente si elle tourne encore
    if (this.gameEndData.gameSceneKey && this.scene.get(this.gameEndData.gameSceneKey)) {
      this.scene.stop(this.gameEndData.gameSceneKey);

      // Arrêter aussi les scènes UI associées si elles existent
      if (this.gameEndData.gameSceneKey === 'DartMathScene') {
        this.scene.stop('DartMathUIScene');
      } else if (this.gameEndData.gameSceneKey === 'MemoryMathScene') {
        this.scene.stop('MemoryMathUIScene');
      } else if (this.gameEndData.gameSceneKey === 'FlappyGameScene') {
        this.scene.stop('FlappyUIScene');
      }
    }

    // Initialisation des sons
    this.initializeSounds();

    // Jouer le son approprié
    if (this.gameEndData.isVictory && this.victorySound) {
      this.victorySound.play();
    } else if (!this.gameEndData.isVictory && this.gameOverSound) {
      this.gameOverSound.play();
    }

    // Création de l'interface de fin unifiée
    this.createDOMUI();

    // Configuration des entrées
    this.setupInput();
  }

  initializeSounds(): void {
    if (this.sound.get('victory_sound')) {
      this.victorySound = this.sound.add('victory_sound', { volume: 0.5 });
    }
    if (this.sound.get('wrong_answer')) {
      this.gameOverSound = this.sound.add('wrong_answer', { volume: 0.4 });
    }
  }

  createDOMUI(): void {
    const { isVictory, gameName, score, coinsEarned, correctAnswers, totalQuestions, distance, level, time, moves } = this.gameEndData;

    // Construction dynamique du HTML des stats selon les données fournies
    let statsHTML = '';

    if (score !== undefined) {
      statsHTML += `
        <div class="flex justify-between items-center py-2 border-b border-white/20">
          <span class="text-white/80">Score</span>
          <span class="text-yellow-300 font-bold text-xl">${score.toLocaleString()}</span>
        </div>
      `;
    }

    if (correctAnswers !== undefined && totalQuestions !== undefined) {
      const percentage = Math.round((correctAnswers / totalQuestions) * 100);
      statsHTML += `
        <div class="flex justify-between items-center py-2 border-b border-white/20">
          <span class="text-white/80">Bonnes réponses</span>
          <span class="text-green-300 font-bold text-xl">${correctAnswers}/${totalQuestions} (${percentage}%)</span>
        </div>
      `;
    }

    if (distance !== undefined) {
      statsHTML += `
        <div class="flex justify-between items-center py-2 border-b border-white/20">
          <span class="text-white/80">Distance</span>
          <span class="text-blue-300 font-bold text-xl">${Math.floor(distance)}m</span>
        </div>
      `;
    }

    if (level !== undefined) {
      statsHTML += `
        <div class="flex justify-between items-center py-2 border-b border-white/20">
          <span class="text-white/80">Niveau atteint</span>
          <span class="text-purple-300 font-bold text-xl">${level}</span>
        </div>
      `;
    }

    if (time !== undefined) {
      const minutes = Math.floor(time / 60);
      const seconds = time % 60;
      statsHTML += `
        <div class="flex justify-between items-center py-2 border-b border-white/20">
          <span class="text-white/80">Temps</span>
          <span class="text-cyan-300 font-bold text-xl">${minutes}:${seconds.toString().padStart(2, '0')}</span>
        </div>
      `;
    }

    if (moves !== undefined) {
      statsHTML += `
        <div class="flex justify-between items-center py-2 border-b border-white/20">
          <span class="text-white/80">Coups joués</span>
          <span class="text-orange-300 font-bold text-xl">${moves}</span>
        </div>
      `;
    }

    // Section pièces (toujours en bas des stats si présent)
    const coinsHTML = coinsEarned !== undefined ? `
      <div class="flex justify-center items-center py-3 mt-2 bg-gradient-to-r from-yellow-500/20 via-yellow-400/30 to-yellow-500/20 rounded-lg">
        <span class="text-yellow-300 font-bold text-2xl">+${coinsEarned} pièces</span>
      </div>
    ` : '';

    // Titre et couleurs basés sur victoire/défaite
    const titleText = isVictory ? 'BRAVO !' : 'PARTIE TERMINÉE';
    const titleColor = isVictory ? 'text-yellow-400' : 'text-red-400';
    const panelGradient = isVictory
      ? 'from-purple-900 via-purple-800 to-indigo-900'
      : 'from-red-900 via-red-800 to-gray-900';
    const borderColor = isVictory ? 'border-purple-400' : 'border-red-400';

    // Détermine la clé de leaderboard selon la clé de scène
    let leaderboardKey: 'quiz' | 'mathrunner' | 'flappy' | 'darts' | 'memory' | null = null;
    if (this.gameEndData.gameSceneKey === 'QuizScene') leaderboardKey = 'quiz';
    else if (this.gameEndData.gameSceneKey === 'MathRunnerScene') leaderboardKey = 'mathrunner';
    else if (this.gameEndData.gameSceneKey === 'FlappyGameScene') leaderboardKey = 'flappy';
    else if (this.gameEndData.gameSceneKey === 'DartMathScene') leaderboardKey = 'darts';
    else if (this.gameEndData.gameSceneKey === 'MemoryMathScene') leaderboardKey = 'memory';

    const uiHTML = `
      <div id="game-end-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] flex justify-center items-center font-[SupercellMagic]" 
           style="background: radial-gradient(ellipse at center, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.9) 100%);">
        
        <!-- Panneau Principal -->
        <div class="bg-gradient-to-b ${panelGradient} rounded-3xl border-4 ${borderColor} shadow-2xl max-w-sm w-full mx-4 overflow-hidden pointer-events-auto"
             style="box-shadow: 0 0 40px rgba(139, 92, 246, 0.3), inset 0 1px 0 rgba(255,255,255,0.1);">
          
          <!-- En-tête avec nom du jeu -->
          <div class="bg-black/30 px-6 py-3 text-center border-b border-white/10">
            <span class="text-white/60 text-sm uppercase tracking-wider">${gameName}</span>
          </div>
          
          <!-- Titre -->
          <div class="px-6 py-6 text-center">
            <h1 class="${titleColor} text-3xl font-bold" style="text-shadow: 0 0 20px currentColor, 2px 2px 4px rgba(0,0,0,0.8);">
              ${titleText}
            </h1>
          </div>
          
            <!-- Conteneur Stats -->
            <div class="px-6 pb-4">
              <div class="bg-black/30 rounded-xl p-4 space-y-1">
                ${statsHTML}
                ${coinsHTML}
              </div>
            </div>

            <!-- Placeholder Classement (Chargé asynchrone) -->
            <div id="rank-placeholder"></div>
          
          <!-- Boutons -->
          <div class="px-6 pb-6 space-y-3">
            <button id="retry-btn" class="w-full py-4 rounded-xl font-bold text-xl text-white transition-all duration-150 active:scale-95 hover:brightness-110"
                    style="background: linear-gradient(180deg, #22c55e 0%, #16a34a 100%); box-shadow: 0 4px 0 #15803d, 0 6px 10px rgba(0,0,0,0.3);">
              REJOUER
            </button>
            
            <button id="menu-btn" class="w-full py-3 rounded-xl font-bold text-lg text-white transition-all duration-150 active:scale-95 hover:brightness-110"
                    style="background: linear-gradient(180deg, #6b7280 0%, #4b5563 100%); box-shadow: 0 4px 0 #374151, 0 6px 10px rgba(0,0,0,0.3);">
              MENU
            </button>
          </div>
          
          <!-- Indice Footer -->
          <div class="bg-black/20 px-6 py-3 text-center border-t border-white/10">
            <span class="text-white/40 text-xs">ENTRÉE : Rejouer • ÉCHAP : Menu</span>
          </div>
          
        </div>
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);

    // Charger le rang si applicable
    if (leaderboardKey) {
      this.displayUserRank(leaderboardKey);
    }
  }

  async displayUserRank(gameKey: string) {
    const scores = await GameDataManager.getLeaderboard(gameKey as any);
    const currentUser = UserManager.getCurrentUser();
    const container = document.getElementById('rank-placeholder');

    if (currentUser && scores.length > 0 && container) {
      const userRankIndex = scores.findIndex(s => s.username === currentUser.username);

      if (userRankIndex !== -1) {
        const rank = userRankIndex + 1;
        let badgeColor = 'bg-blue-600';
        let border = 'border-blue-400';
        let text = 'text-white';

        if (rank === 1) { badgeColor = 'bg-yellow-500'; border = 'border-yellow-300'; text = 'text-yellow-100'; }
        else if (rank === 2) { badgeColor = 'bg-gray-400'; border = 'border-gray-300'; text = 'text-white'; }
        else if (rank === 3) { badgeColor = 'bg-amber-600'; border = 'border-amber-400'; text = 'text-amber-100'; }

        container.innerHTML = `
            <div class="px-6 pb-4">
              <div class="${badgeColor} rounded-xl p-3 border-2 ${border} shadow-lg transform scale-105 animate-pulse">
                <div class="text-center ${text} font-bold text-lg uppercase tracking-wider flex justify-center items-center gap-2">
                  <span>🏆 CLASSEMENT : #${rank}</span>
                </div>
              </div>
            </div>
          `;
      }
    }
  }

  setupInput(): void {
    const handleRetry = () => {
      this.cleanupAndNavigate(this.gameEndData.gameSceneKey);
    };

    const handleMenu = () => {
      this.cleanupAndNavigate(this.gameEndData.menuSceneKey || 'SelectionScene');
    };

    // Gestion clavier
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Enter') {
        handleRetry();
      } else if (event.code === 'Escape') {
        handleMenu();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    this.keydownHandler = handleKeyDown;

    // Gestion clic boutons
    const retryBtn = document.getElementById('retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', handleRetry);
    }

    const menuBtn = document.getElementById('menu-btn');
    if (menuBtn) {
      menuBtn.addEventListener('click', handleMenu);
    }
  }

  cleanupAndNavigate(targetScene: string): void {
    // Supprime écouteur clavier
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = undefined;
    }

    // Supprime élément DOM
    const container = document.getElementById('game-end-container');
    if (container) {
      container.remove();
    }

    // Navigation vers la scène cible
    this.scene.start(targetScene);
  }

  shutdown(): void {
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
    }

    const container = document.getElementById('game-end-container');
    if (container) {
      container.remove();
    }
  }
}
