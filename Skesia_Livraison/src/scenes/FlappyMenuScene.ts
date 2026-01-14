import Phaser from 'phaser';
import * as utils from '../utils';
import { GameDataManager } from '../GameDataManager';

export class FlappyMenuScene extends Phaser.Scene {
  uiContainer!: Phaser.GameObjects.DOMElement;

  constructor() {
    super({
      key: "FlappyMenuScene",
    });
  }

  create(): void {
    // Arrêter FlappyUIScene si elle est en cours (nettoyage de la partie précédente)
    if (this.scene.isActive('FlappyUIScene')) {
      this.scene.stop('FlappyUIScene');
    }

    // Nettoyer également tout élément DOM restant de FlappyUIScene
    const flappyUIElement = document.getElementById('flappy-ui-container');
    if (flappyUIElement) {
      flappyUIElement.remove();
    }

    // Créer l'arrière-plan
    this.createBackground();

    // Créer l'interface utilisateur
    this.createUI();

    // Jouer la musique de fond
    this.playBackgroundMusic();
  }

  createBackground(): void {
    // Utiliser l'arrière-plan du ciel pour la cohérence
    const bg = this.add.image(this.cameras.main.centerX, this.cameras.main.centerY, 'sky_background');
    utils.initScale(bg, { x: 0.5, y: 0.5 }, 768, 1152);
    bg.setDepth(-1);
  }

  createUI(): void {
    let uiHTML = `
      <div id="flappy-menu" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-[SupercellMagic] flex flex-col items-center justify-center">
        
        <!-- Logo du jeu -->
        <div class="flex-shrink-0 mb-8 pointer-events-none">
          <img src="https://cdn-game-mcp.gambo.ai/a71c1c84-b4c8-4560-abb5-08f742c524c0/images/flappy_math_fox_logo.png" 
               alt="Flappy Math Fox" 
               class="max-h-[300px] object-contain pointer-events-none"
               style="filter: drop-shadow(4px 4px 8px rgba(0,0,0,0.3));" />
        </div>

        <!-- Animation du renard volant -->
        <div class="flex-shrink-0 mb-12 pointer-events-none">
          <img src="https://cdn-game-mcp.gambo.ai/0ad44042-33e1-43d9-96d4-6505da7de289/images/flying_fox_idle.png" 
               alt="Flying Fox" 
               class="w-32 h-40 object-contain pointer-events-none animate-bounce" />
        </div>

        <!-- Bouton Jouer -->
        <div class="pointer-events-auto">
          <button id="play-button" class="game-btn game-btn-green game-btn-lg text-2xl">
            JOUER
          </button>
        </div>

        <!-- Bouton Retour -->
        <div class="mt-6 pointer-events-auto">
          <button id="back-button" class="game-btn game-btn-gray text-lg">
            RETOUR
          </button>
        </div>

      </div>

      <!-- Panneau de classement -->
      <div class="fixed right-8 top-1/2 -translate-y-1/2 bg-black/60 p-4 rounded-xl border-2 border-white/20 backdrop-blur-sm pointer-events-none" style="min-width: 250px;">
        <div class="text-white text-center font-bold mb-3 border-b border-white/20 pb-2">CLASSEMENT</div>
        <div id="leaderboard-content" class="space-y-2 text-sm">
          <!-- Les éléments du classement seront injectés ici -->
          <div class="text-white/50 text-center italic">Chargement...</div>
        </div>
      </div>


      <!-- Animation CSS pour l'effet flottant -->
      <style>
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        .animate-float {
          animation: float 2s ease-in-out infinite;
        }
      </style>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
    this.updateLeaderboard();
    this.setupEventListeners();
  }

  async updateLeaderboard(): Promise<void> {
    const scores = await GameDataManager.getLeaderboard('flappy');
    const container = document.getElementById('leaderboard-content');

    if (container) {
      if (scores.length === 0) {
        container.innerHTML = '<div class="text-white/50 text-center italic">Aucun score</div>';
      } else {
        container.innerHTML = scores.map((entry, index) => {
          const color = index === 0 ? 'text-yellow-400' : (index === 1 ? 'text-gray-300' : (index === 2 ? 'text-amber-600' : 'text-white'));
          return `
            <div class="flex justify-between items-center ${color}">
              <span>${index + 1}. ${entry.username}</span>
              <span class="font-bold">${entry.score}</span>
            </div>
          `;
        }).join('');
      }
    }
  }

  setupEventListeners(): void {
    const playButton = document.getElementById('play-button');
    const backButton = document.getElementById('back-button');

    if (playButton) {
      playButton.addEventListener('click', () => {
        this.sound.play('ui_click', { volume: 0.3 });
        this.scene.start('FlappyGameScene');
      });
    }

    if (backButton) {
      backButton.addEventListener('click', () => {
        this.sound.play('ui_click', { volume: 0.3 });
        this.scene.start('SelectionScene');
      });
    }
  }

  playBackgroundMusic(): void {
    // Arrêter toute musique en cours
    this.sound.stopAll();

    const music = this.sound.add('flappy_theme', {
      volume: 0.4,
      loop: true
    });
    music.play();
  }
}