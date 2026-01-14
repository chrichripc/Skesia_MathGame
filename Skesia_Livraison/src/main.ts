import Phaser from "phaser";
import * as gameConfig from "./gameConfig.json";
import "./styles/tailwind.css";
import { Preloader } from "./scenes/Preloader";
import { AuthScene } from "./scenes/AuthScene";
import { TitleScreen } from "./scenes/TitleScreen";
import { SelectionScene } from "./scenes/SelectionScene";
import { MathRunnerScene } from "./scenes/MathRunnerScene";
import { MathRunnerInstructionsScene } from "./scenes/MathRunnerInstructionsScene";
import { QuizScene } from "./scenes/QuizScene";
import { QuizInstructionsScene } from "./scenes/QuizInstructionsScene";
import { DartMathInstructionsScene } from "./scenes/DartMathInstructionsScene";
import { MemoryMathInstructionsScene } from "./scenes/MemoryMathInstructionsScene";
import { ShopScene } from "./scenes/ShopScene";
import { FlappyMenuScene } from "./scenes/FlappyMenuScene";
import { FlappyGameScene } from "./scenes/FlappyGameScene";
import { FlappyUIScene } from "./scenes/FlappyUIScene";
import { FlappyGameOverScene } from "./scenes/FlappyGameOverScene";
import { MemoryMathScene } from "./scenes/MemoryMathScene";
import { MemoryMathUIScene } from "./scenes/MemoryMathUIScene";
import { DartMathScene } from "./scenes/DartMathScene";
import { DartMathUIScene } from "./scenes/DartMathUIScene";
import { GameEndScene } from "./scenes/GameEndScene";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: gameConfig.gameWidth.value,
  height: gameConfig.gameHeight.value,
  backgroundColor: "#87CEEB", // Couleur bleu ciel
  parent: 'game-container',
  dom: {
    createContainer: true
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      fps: 120,
      debug: false,
      debugShowBody: false,
      debugShowStaticBody: false,
      debugShowVelocity: false,
    },
  },
  pixelArt: false, // Style cartoon, pas de pixel art
};

const game = new Phaser.Game(config);
// Ordre d'ajout strict des scènes : Preloader, Écran Titre, Niveaux, UI

// Preloader : Chargement de toutes les ressources du jeu
game.scene.add("Preloader", Preloader, true);

// Scène d'authentification
game.scene.add("AuthScene", AuthScene);

// Scènes de Menu et Sélection
game.scene.add("MenuScene", TitleScreen);
game.scene.add("SelectionScene", SelectionScene);

// Scènes d'instructions des mini-jeux
game.scene.add("MathRunnerInstructionsScene", MathRunnerInstructionsScene);
game.scene.add("QuizInstructionsScene", QuizInstructionsScene);
game.scene.add("DartMathInstructionsScene", DartMathInstructionsScene);
game.scene.add("MemoryMathInstructionsScene", MemoryMathInstructionsScene);

// Scènes des mini-jeux
game.scene.add("MathRunnerScene", MathRunnerScene);
game.scene.add("QuizScene", QuizScene);
game.scene.add("FlappyMenuScene", FlappyMenuScene);
game.scene.add("FlappyGameScene", FlappyGameScene);
game.scene.add("MemoryMathScene", MemoryMathScene);
game.scene.add("DartMathScene", DartMathScene);

// Scènes liées à l'UI
game.scene.add("FlappyUIScene", FlappyUIScene);
game.scene.add("FlappyGameOverScene", FlappyGameOverScene);
game.scene.add("MemoryMathUIScene", MemoryMathUIScene);
game.scene.add("DartMathUIScene", DartMathUIScene);
game.scene.add("GameEndScene", GameEndScene);

// Scène de la boutique
game.scene.add("ShopScene", ShopScene);
