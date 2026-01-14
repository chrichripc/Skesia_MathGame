import Phaser from 'phaser';
import * as utils from '../utils';

export class FlappyUIScene extends Phaser.Scene {
  gameSceneKey!: string;
  gameScene!: Phaser.Scene;
  uiContainer!: Phaser.GameObjects.DOMElement;

  constructor() {
    super({
      key: "FlappyUIScene",
    });
  }

  init(data: { gameSceneKey: string }): void {
    this.gameSceneKey = data.gameSceneKey;
    this.gameScene = this.scene.get(this.gameSceneKey);
  }

  create(): void {
    this.createUIDom();

    // Écouter les événements de la scène de jeu principale
    this.gameScene.events.on('scoreUpdate', this.updateScore, this);
    this.gameScene.events.on('questionUpdate', this.updateQuestion, this);
    this.gameScene.events.on('gameStart', this.hideInstructions, this);

    // Demander l'affichage initial de la question
    setTimeout(() => {
      const gameScene = this.gameScene as any;
      if (gameScene.currentQuestion) {
        this.updateQuestion(gameScene.currentQuestion.question);
      }
    }, 100);
  }

  createUIDom(): void {
    const uiHTML = `
      <div id="flappy-ui-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-retro">
        
        <!-- Score Display -->
        <div id="score-container" class="absolute top-12 left-12 pointer-events-auto">
          <div class="game-3d-container-blue-500 px-4 py-2">
            <span id="score-text" class="text-white font-bold text-xl">Score: 0</span>
          </div>
        </div>

        <!-- Question Display - Wooden Panel Style -->
        <div id="question-container" class="absolute top-4 left-1/2 transform -translate-x-1/2 pointer-events-none z-[2000]">
          <div class="relative px-10 py-5 text-center rounded-2xl" 
               style="background: linear-gradient(180deg, #8B5A2B 0%, #6B4423 50%, #5D3A1A 100%); 
                      border: 4px solid #4A2C17; 
                      box-shadow: 0 6px 0 #3D2314, 0 8px 12px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.2);">
            <!-- Wood grain effect -->
            <div class="absolute inset-0 rounded-xl opacity-20" 
                 style="background: repeating-linear-gradient(90deg, transparent, transparent 10px, rgba(0,0,0,0.1) 10px, rgba(0,0,0,0.1) 12px);"></div>
            <!-- Question text -->
            <span id="question-text" class="relative text-yellow-100 font-bold text-3xl" 
                  style="text-shadow: 2px 2px 0 #4A2C17, -1px -1px 0 #4A2C17, 1px -1px 0 #4A2C17, -1px 1px 0 #4A2C17;">
              2 + 3 = ?
            </span>
          </div>
        </div>

        <!-- Instructions -->
        <div id="instructions-container" class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-auto text-center">
          <div class="game-3d-container-yellow-400 px-8 py-4">
            <div class="text-black font-bold text-xl mb-2">Appuie ou presse ESPACE pour voler !</div>
            <div class="text-black font-bold text-lg">Passe par le trou avec la bonne réponse !</div>
          </div>
        </div>

      </div>

      <style>
        .font-retro {
          font-family: 'SupercellMagic', Arial, sans-serif;
        }
        
        #instructions-container {
          animation: instructionPulse 2s ease-in-out infinite alternate;
        }
        
        @keyframes instructionPulse {
          from { opacity: 0.8; }
          to { opacity: 1; }
        }
      </style>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
  }

  updateScore(score: number): void {
    const scoreElement = document.getElementById('score-text');
    if (scoreElement) {
      scoreElement.textContent = `Score: ${score}`;
    }
  }

  updateQuestion(questionText: string): void {
    console.log('Mise à jour de l\'affichage de la question avec :', questionText);
    const questionElement = document.getElementById('question-text');
    if (questionElement) {
      questionElement.textContent = questionText;
      console.log('Affichage de la question mis à jour avec succès');
    } else {
      console.warn('Élément de question introuvable dans le DOM');
    }
  }

  hideInstructions(): void {
    const instructionsContainer = document.getElementById('instructions-container');
    if (instructionsContainer) {
      instructionsContainer.style.display = 'none';
    }
  }

  shutdown(): void {
    // Nettoyer les écouteurs d'événements
    if (this.gameScene && this.gameScene.events) {
      this.gameScene.events.off('scoreUpdate', this.updateScore, this);
      this.gameScene.events.off('questionUpdate', this.updateQuestion, this);
      this.gameScene.events.off('gameStart', this.hideInstructions, this);
    }

    // Nettoyer les éléments DOM
    const uiElement = document.getElementById('flappy-ui-container');
    if (uiElement) {
      uiElement.remove();
    }

    // Détruire le conteneur DOM
    if (this.uiContainer) {
      this.uiContainer.destroy();
    }
  }
}