import Phaser from 'phaser';
import * as utils from '../utils';

export class GameCompleteUIScene extends Phaser.Scene {
  private currentLevelKey: string | null;
  private isTransitioning: boolean;
  private uiContainer: Phaser.GameObjects.DOMElement | null;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({
      key: "GameCompleteUIScene",
    });
    this.currentLevelKey = null;
    this.isTransitioning = false;
    this.uiContainer = null;
  }

  init(data: { currentLevelKey?: string }) {
    // Recevoir les données de la scène de niveau
    this.currentLevelKey = data.currentLevelKey || "Level2Scene";
    // Réinitialiser le drapeau de transition
    this.isTransitioning = false;
  }

  create(): void {
    // Créer l'UI DOM
    this.createDOMUI();
    // Configurer les contrôles d'entrée
    this.setupInputs();
  }

  createDOMUI(): void {
    const uiHTML = `
      <div id="game-complete-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-retro flex flex-col justify-center items-center bg-black bg-opacity-70">
        <!-- Conteneur de contenu principal -->
        <div class="flex flex-col items-center justify-center gap-16 p-8 text-center pointer-events-auto">
          
          <!-- Titre Game Complete -->
          <div id="game-complete-title" class="text-yellow-400 font-bold pointer-events-none animate-pulse" style="
            font-size: clamp(48px, 6rem, 72px);
            text-shadow: 4px 4px 0px #000000;
            animation: glow 1.2s ease-in-out infinite alternate;
          ">JEU COMPLET !</div>

          <!-- Texte de félicitations -->
          <div id="congratulations-text" class="text-white font-bold pointer-events-none" style="
            font-size: clamp(24px, 3rem, 36px);
            text-shadow: 2px 2px 0px #000000;
            line-height: 1.4;
          ">
            Félicitations !<br>
            Vous avez terminé tous les niveaux !
          </div>

          <!-- Texte appuyer sur Entrée -->
          <div id="press-enter-text" class="text-green-400 font-bold pointer-events-none animate-pulse" style="
            font-size: clamp(20px, 2.5rem, 32px);
            text-shadow: 3px 3px 0px #000000;
            animation: blink 0.8s ease-in-out infinite alternate;
          ">APPUYEZ SUR ENTRÉE POUR LE MENU</div>

        </div>

        <!-- Custom Animations -->
        <style>
          @keyframes glow {
            from { transform: scale(1); }
            to { transform: scale(1.15); }
          }
          
          @keyframes blink {
            from { opacity: 0.3; }
            to { opacity: 1; }
          }
          
          @keyframes rainbow {
            0% { color: #ff0000; }
            16% { color: #ff8000; }
            33% { color: #ffff00; }
            50% { color: #00ff00; }
            66% { color: #00ffff; }
            83% { color: #8000ff; }
            100% { color: #ff0000; }
          }
          
          #congratulations-text {
            animation: rainbow 3s linear infinite;
          }
          
          /* Responsive Mobile */
          @media (max-width: 768px) {
            #game-complete-container > div {
              gap: 1.5rem !important;
              padding: 1.5rem !important;
            }
          }
          
          @media (max-height: 600px) {
            #game-complete-container > div {
              gap: 1rem !important;
              padding: 1rem !important;
            }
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
    this.input.on('pointerdown', () => this.returnToMenu());

    // Écouter les événements clavier
    this.enterKey.on('down', () => this.returnToMenu());
    this.spaceKey.on('down', () => this.returnToMenu());
  }

  returnToMenu(): void {
    // Empêcher les déclenchements multiples
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    console.log("Retour à l'écran titre");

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

    // Démarrer l'écran titre
    this.scene.start("TitleScreen");
  }

  update(): void {
    // La scène d'interface de fin de jeu n'a pas besoin de logique de mise à jour spéciale
  }
}