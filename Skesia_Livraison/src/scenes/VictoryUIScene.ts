import Phaser from 'phaser';
import * as utils from '../utils';
import { LevelManager } from '../LevelManager.js';

export class VictoryUIScene extends Phaser.Scene {
  private currentLevelKey: string | null;
  private uiContainer: Phaser.GameObjects.DOMElement | null;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({
      key: "VictoryUIScene",
    });
    this.currentLevelKey = null;
    this.uiContainer = null;
  }

  init(data: { currentLevelKey?: string }) {
    // Recevoir les données de la scène de niveau
    this.currentLevelKey = data.currentLevelKey || null;
  }

  create(): void {
    // Créer l'UI DOM
    this.createDOMUI();
    // Configurer les contrôles d'entrée
    this.setupInputs();
  }

  createDOMUI(): void {
    const uiHTML = `
      <div id="victory-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-retro flex flex-col justify-center items-center bg-black bg-opacity-70">
        <!-- Conteneur de contenu principal -->
        <div class="flex flex-col items-center justify-center gap-16 p-8 text-center pointer-events-auto">
          
          <!-- Titre Victoire -->
          <div id="victory-title" class="text-yellow-400 font-bold pointer-events-none" style="
            font-size: clamp(42px, 5rem, 64px);
            text-shadow: 3px 3px 0px #000000;
            animation: victoryPulse 1s ease-in-out infinite alternate;
          ">NIVEAU TERMINÉ !</div>

          <!-- Sous-titre -->
          <div id="subtitle" class="text-white font-bold pointer-events-none" style="
            font-size: clamp(24px, 3rem, 36px);
            text-shadow: 2px 2px 0px #000000;
            line-height: 1.4;
          ">Tous les ennemis vaincus !</div>

          <!-- Texte appuyer sur Entrée -->
          <div id="press-enter-text" class="text-green-400 font-bold pointer-events-none animate-pulse" style="
            font-size: clamp(24px, 3rem, 36px);
            text-shadow: 3px 3px 0px #000000;
            animation: blink 0.8s ease-in-out infinite alternate;
          ">APPUYEZ SUR ENTRÉE POUR LE NIVEAU SUIVANT</div>

        </div>

        <!-- Custom Animations -->
        <style>
          @keyframes victoryPulse {
            from { 
              transform: scale(1);
              filter: brightness(1);
            }
            to { 
              transform: scale(1.1);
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
    this.input.on('pointerdown', () => this.goToNextLevel());

    // Écouter les événements clavier
    this.enterKey.on('down', () => this.goToNextLevel());
    this.spaceKey.on('down', () => this.goToNextLevel());
  }

  goToNextLevel(): void {
    console.log(`Vers le niveau suivant depuis : ${this.currentLevelKey}`);

    // Utiliser LevelManager pour obtenir les infos du niveau suivant
    const nextLevelKey = LevelManager.getNextLevel(this.currentLevelKey!);
    if (!nextLevelKey) {
      console.error(`Aucun niveau suivant trouvé pour : ${this.currentLevelKey}`);
      return;
    }

    console.log(`Niveau suivant : ${nextLevelKey}`);

    // Obtenir la scène du niveau actuel pour arrêter la musique de fond
    const currentScene = this.scene.get(this.currentLevelKey!) as any;

    // Arrêter la musique de fond du niveau actuel
    if (currentScene.backgroundMusic) {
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

    // Démarrer le niveau suivant
    this.scene.start(nextLevelKey);
  }

  update(): void {
    // La scène d'interface de victoire n'a pas besoin de logique de mise à jour spéciale
  }
}
