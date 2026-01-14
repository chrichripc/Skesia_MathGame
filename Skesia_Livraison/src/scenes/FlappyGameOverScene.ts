import Phaser from 'phaser';
import * as utils from '../utils';

export class FlappyGameOverScene extends Phaser.Scene {
  // Propriétés de la scène
  score: number = 0;
  coinsEarned: number = 0;
  uiContainer!: Phaser.GameObjects.DOMElement;

  // Gestionnaires d'entrée
  keydownHandler?: (event: KeyboardEvent) => void;

  constructor() {
    super({
      key: "FlappyGameOverScene",
    });
  }

  init(data: { score: number, coinsEarned?: number }): void {
    this.score = data.score || 0;
    this.coinsEarned = data.coinsEarned || 0;
    console.log('FlappyGameOverScene initialisé avec score :', this.score, 'pièces :', this.coinsEarned);
  }

  create(): void {
    // Arrêter FlappyUIScene et nettoyer son DOM
    if (this.scene.isActive('FlappyUIScene')) {
      this.scene.stop('FlappyUIScene');
    }
    const flappyUIElement = document.getElementById('flappy-ui-container');
    if (flappyUIElement) {
      flappyUIElement.remove();
    }

    // Créer l'UI DOM
    this.createDOMUI();

    // Configurer l'entrée
    this.setupInput();

    // Jouer le son de game over
    if (this.sound.get('wrong_answer')) {
      this.sound.play('wrong_answer', { volume: 0.3 });
    }

    console.log('FlappyGameOverScene créée');
  }

  createDOMUI(): void {
    const uiHTML = `
      <div id="game-over-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] flex justify-center items-end pb-32 font-[SupercellMagic]" 
           style="background-image: url('https://cdn-game-mcp.gambo.ai/9108dfad-6584-421c-9cdb-55326e512eeb/images/flappy_game_over_screen.png'); 
                  background-size: cover; 
                  background-position: center; 
                  background-repeat: no-repeat;">
        
        <!-- Panneau inférieur Game Over -->
        <div class="game-3d-container-[#2D1B69] px-8 py-8 text-center pointer-events-auto max-w-sm w-full mx-4 border-4 border-purple-900 shadow-2xl backdrop-blur-sm bg-opacity-95" style="background-color: rgba(45, 27, 105, 0.95);">
          
          <!-- Titre Game Over -->
          <div class="text-4xl font-bold text-red-400 mb-4" style="text-shadow: 3px 3px 6px rgba(0,0,0,0.8);">
            GAME OVER
          </div>
          
          <!-- Affichage du score -->
          <div class="game-3d-container-purple-600 px-4 py-3 mb-4">
            <div class="text-2xl font-bold text-white" style="text-shadow: 2px 2px 4px rgba(0,0,0,0.6);">
              Score : ${this.score}
            </div>
          </div>
          
          <!-- Pièces gagnées -->
          <div class="game-3d-container-yellow-500 px-4 py-3 mb-6">
            <div class="text-xl font-bold text-white" style="text-shadow: 2px 2px 4px rgba(0,0,0,0.6);">
              +${this.coinsEarned} pièces
            </div>
          </div>
          
          <!-- Boutons d'action -->
          <div class="flex flex-col space-y-3 items-center mb-4">
            <button id="retry-button" class="game-btn game-btn-green text-xl w-full">
              REJOUER
            </button>
            
            <button id="menu-button" class="game-btn game-btn-gray text-xl w-full">
              MENU
            </button>
          </div>
          
          <!-- Petites instructions -->
          <div class="text-sm text-purple-200 opacity-90" style="text-shadow: 1px 1px 2px rgba(0,0,0,0.8);">
            ENTRÉE : Rejouer • ÉCHAP : Menu
          </div>
          
        </div>
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
  }

  setupInput(): void {
    // Gestionnaires d'événements des boutons
    const handleRetry = () => {
      this.cleanupEventListeners();
      this.scene.start('FlappyGameScene');
    };

    const handleMenu = () => {
      this.cleanupEventListeners();
      this.scene.start('SelectionScene');
    };

    // Gestionnaire clavier
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Enter') {
        handleRetry();
      } else if (event.code === 'Escape') {
        handleMenu();
      }
    };

    // Ajouter les écouteurs d'événements
    document.addEventListener('keydown', handleKeyDown);
    this.keydownHandler = handleKeyDown;

    // Ajouter les événements de clic aux boutons
    const retryButton = document.getElementById('retry-button');
    if (retryButton) {
      retryButton.addEventListener('click', handleRetry);
    }

    const menuButton = document.getElementById('menu-button');
    if (menuButton) {
      menuButton.addEventListener('click', handleMenu);
    }

    console.log('Configuration des entrées terminée');
  }

  cleanupEventListeners(): void {
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
    }

    // Nettoyer le DOM
    const gameOverElement = document.getElementById('game-over-container');
    if (gameOverElement) {
      gameOverElement.remove();
    }
  }

  shutdown(): void {
    this.cleanupEventListeners();
  }

  update(): void {
    // Aucune logique de mise à jour spécifique nécessaire
  }
}