import Phaser from 'phaser';
import * as utils from '../utils';

export class GameOverUIScene extends Phaser.Scene {
  private currentLevelKey: string | null;
  private isRestarting: boolean;
  private uiContainer: Phaser.GameObjects.DOMElement | null;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({
      key: "GameOverUIScene",
    });
    this.currentLevelKey = null;
    this.isRestarting = false;
    this.uiContainer = null;
  }

  init(data: { currentLevelKey?: string }) {
    // Recevoir les données de la scène de niveau
    this.currentLevelKey = data.currentLevelKey || "Level1Scene";
    // Réinitialiser le drapeau de redémarrage
    this.isRestarting = false;
  }

  create(): void {
    // Créer l'UI DOM
    this.createDOMUI();
    // Configurer les contrôles d'entrée
    this.setupInputs();
  }

  createDOMUI(): void {
    const uiHTML = `
      <div id="game-over-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-retro flex flex-col justify-center items-center" style="background-color: rgba(51, 0, 0, 0.8);">
        <!-- Conteneur de contenu principal -->
        <div class="flex flex-col items-center justify-center gap-16 p-8 text-center pointer-events-auto">
          
          <!-- Titre Game Over -->
          <div id="game-over-title" class="text-red-500 font-bold pointer-events-none" style="
            font-size: clamp(56px, 8rem, 80px);
            text-shadow: 4px 4px 0px #000000;
            animation: dangerBlink 0.5s ease-in-out infinite alternate;
          ">GAME OVER</div>

          <!-- Texte d'échec -->
          <div id="failure-text" class="text-white font-bold pointer-events-none" style="
            font-size: clamp(24px, 3rem, 36px);
            text-shadow: 2px 2px 0px #000000;
            line-height: 1.4;
          ">Plus de chance la prochaine fois !</div>

          <!-- Texte appuyer sur Entrée -->
          <div id="press-enter-text" class="text-yellow-400 font-bold pointer-events-none animate-pulse" style="
            font-size: clamp(24px, 3rem, 36px);
            text-shadow: 3px 3px 0px #000000;
            animation: blink 0.8s ease-in-out infinite alternate;
          ">APPUYEZ SUR ENTRÉE POUR RECOMMENCER</div>

        </div>

        <!-- Custom Animations -->
        <style>
          @keyframes dangerBlink {
            from { 
              opacity: 0.5; 
              filter: brightness(1);
            }
            to { 
              opacity: 1; 
              filter: brightness(1.2);
            }
          }
          
          @keyframes blink {
            from { opacity: 0.3; }
            to { opacity: 1; }
          }
        </style>
      </div>
    `;

    // Ajouter l'élément DOM à la scène
    this.uiContainer = utils.initUIDom(this, uiHTML);
  }

  setupInputs(): void {
    // Effacer les écouteurs d'événements précédents
    this.input.off('pointerdown');

    // Créer l'entrée clavier
    this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Écouter les événements de clic de souris
    this.input.on('pointerdown', () => this.restartGame());

    // Écouter les événements clavier
    this.enterKey.on('down', () => this.restartGame());
    this.spaceKey.on('down', () => this.restartGame());
  }

  restartGame(): void {
    // Empêcher les déclenchements multiples
    if (this.isRestarting) return;
    this.isRestarting = true;

    console.log(`Redémarrage du niveau actuel : ${this.currentLevelKey}`);

    // Arrêter la musique de fond du niveau actuel
    const currentScene = this.scene.get(this.currentLevelKey!) as any;
    if (currentScene && currentScene.backgroundMusic) {
      currentScene.backgroundMusic.stop();
    }

    // Effacer les écouteurs d'événements
    this.input.off('pointerdown');
    if (this.enterKey) {
      this.enterKey.off('down');
    }
    if (this.spaceKey) {
      this.spaceKey.off('down');
    }

    // Arrêter toutes les scènes liées au jeu
    this.scene.stop("UIScene");
    this.scene.stop(this.currentLevelKey!);

    // Redémarrer le niveau actuel
    this.scene.start(this.currentLevelKey!);
  }

  update(): void {
    // La scène d'interface de Game Over n'a pas besoin de logique de mise à jour spéciale
  }
}