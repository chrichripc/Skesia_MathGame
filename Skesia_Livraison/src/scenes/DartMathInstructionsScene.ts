import Phaser from 'phaser';
import * as utils from '../utils';
import { GameDataManager } from '../GameDataManager';

export class DartMathInstructionsScene extends Phaser.Scene {
  uiContainer!: Phaser.GameObjects.DOMElement;

  constructor() {
    super({
      key: "DartMathInstructionsScene",
    });
  }

  create(): void {
    // Créer l'arrière-plan
    this.createBackground();

    // Créer l'interface utilisateur
    this.createUI();

    // Jouer la musique de fond
    this.playBackgroundMusic();
  }

  createBackground(): void {
    // Utiliser l'arrière-plan skesia
    const bg = this.add.image(this.cameras.main.centerX, this.cameras.main.centerY, 'skesia_background');
    utils.initScale(bg, { x: 0.5, y: 0.5 }, this.scale.width, this.scale.height);
    bg.setDepth(-1);
  }

  createUI(): void {
    let uiHTML = `
      <div id="dartmath-menu" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-[SupercellMagic] flex flex-col items-center justify-center">
        
        <!-- Logo du jeu -->
        <div class="flex-shrink-0 mb-8 pointer-events-none">
          <img src="https://cdn-game-mcp.gambo.ai/0a4e9621-0d7b-4281-b016-5872ff2db954/images/dart_math_logo.png" 
               alt="Dart Math" 
               class="max-h-[250px] object-contain pointer-events-none"
               style="filter: drop-shadow(4px 4px 8px rgba(0,0,0,0.3));" />
        </div>

        <!-- Animation du personnage (Optionnel, réutilisation de Fyx pour la cohérence ou à supprimer si non souhaité) -->
        <div class="flex-shrink-0 mb-12 pointer-events-none">
          <img src="https://cdn-game-mcp.gambo.ai/52f60e30-a5af-4402-b0d1-6b663713d65f/animations/skesia_new_idle_R/frame_1.png" 
               alt="Fyx Fox" 
               class="w-32 h-40 object-contain pointer-events-none animate-bounce" />
        </div>

        <!-- Bouton Jouer -->
        <div class="pointer-events-auto">
          <button id="play-button" class="game-btn game-btn-red game-btn-lg text-2xl">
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
    const scores = await GameDataManager.getLeaderboard('darts');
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
        this.sound.stopAll();
        this.scene.start('DartMathScene');
      });
    }

    if (backButton) {
      backButton.addEventListener('click', () => {
        this.sound.play('ui_click', { volume: 0.3 });
        this.sound.stopAll();
        this.scene.start('SelectionScene');
      });
    }
  }

  playBackgroundMusic(): void {
    // Arrêter toute musique en cours
    this.sound.stopAll();

    const music = this.sound.add('main_theme', {
      volume: 0.4,
      loop: true
    });
    music.play();
  }
}
