import Phaser from 'phaser';
import { FlyingFox } from './FlyingFox';
import { ColonneMurMath } from './ColonneMurMath';
import * as gameConfig from '../gameConfig.json';
import * as utils from '../utils';
import { GameDataManager } from '../GameDataManager';
import { QuestionManager } from '../QuestionManager';
import { UserManager } from '../UserManager';
import { LeaderboardService } from '../LeaderBoardService';
import type { GameEndData } from './GameEndScene';


interface MathQuestion {
  question: string;
  correctAnswer: number;
  wrongAnswers: number[];
}

export class FlappyGameScene extends Phaser.Scene {
  // Objets du jeu
  fox!: FlyingFox;
  wallColumns: ColonneMurMath[] = [];
  backgrounds!: Phaser.GameObjects.Group;
  clouds!: Phaser.GameObjects.Group;

  // État du jeu
  gameSpeed: number = 120;
  gameOver: boolean = false;
  gameStarted: boolean = false;
  score: number = 0;
  difficulty: number = 1;

  // Système de questions
  currentQuestion?: MathQuestion;

  // Minutage
  lastWallTime: number = 0;
  wallSpawnDelay: number = 4000; // 4 secondes entre les murs

  // Entrée
  spaceKey!: Phaser.Input.Keyboard.Key;

  // Effets sonores
  correctSound?: Phaser.Sound.BaseSound;
  wrongSound?: Phaser.Sound.BaseSound;
  backgroundMusic?: Phaser.Sound.BaseSound;

  // Graphiques de débogage pour visualiser les boîtes de collision
  debugGraphics?: Phaser.GameObjects.Graphics;
  debugMode: boolean = false; // Mettre à true pour activer la visualisation de débogage

  constructor() {
    super({
      key: "FlappyGameScene",
    });
  }

  create(): void {
    console.log('FlappyGameScene create() commencé');

    // Définir le mode pour obtenir des questions courtes en arithmétique
    QuestionManager.getInstance().setMode('flappy');

    // Définir les limites du monde
    this.physics.world.setBounds(0, 0, gameConfig.gameWidth.value, gameConfig.gameHeight.value);

    // Initialiser l'état du jeu
    this.resetGameState();

    // Créer les éléments visuels
    this.createBackground();
    this.createClouds();

    // Créer le renard
    this.createFox();

    // Configurer les entrées
    this.setupInput();

    // Configurer les sons
    this.initializeSounds();

    // Générer la première question
    this.generateNewQuestion();

    // Lancer la scène d'interface utilisateur
    this.scene.launch('FlappyUIScene', { gameSceneKey: this.scene.key });

    // Démarrer la musique de fond
    this.playBackgroundMusic();

    // Créer les graphiques de débogage si le mode débogage est activé
    if (this.debugMode) {
      this.debugGraphics = this.add.graphics();
      this.debugGraphics.setDepth(1000);
    }

    console.log('FlappyGameScene create() terminé');
  }

  resetGameState(): void {
    this.gameSpeed = 120;
    this.gameOver = false;
    this.gameStarted = false;
    this.score = 0;
    this.difficulty = 1;
    this.lastWallTime = 0;
    this.wallColumns = [];

    console.log('État du jeu réinitialisé');
  }

  createBackground(): void {
    this.backgrounds = this.add.group();

    const gameWidth = gameConfig.gameWidth.value;
    const gameHeight = gameConfig.gameHeight.value;

    // Créer plusieurs images d'arrière-plan pour un défilement continu
    for (let i = 0; i < 3; i++) {
      const bg = this.add.image(gameWidth / 2 + gameWidth * i, gameHeight / 2, 'sky_background');
      // Mettre à l'échelle pour couvrir tout l'écran (utiliser la plus grande dimension pour assurer une couverture complète)
      utils.initScale(bg, { x: 0.5, y: 0.5 }, undefined, gameHeight);
      bg.setDepth(-10);
      this.backgrounds.add(bg);
    }

    console.log('Arrière-plan créé');
  }

  createClouds(): void {
    this.clouds = this.add.group();

    const gameWidth = gameConfig.gameWidth.value;
    const gameHeight = gameConfig.gameHeight.value;

    // Créer plusieurs nuages à différentes positions
    for (let i = 0; i < 6; i++) {
      const cloud = this.add.image(
        Phaser.Math.Between(gameWidth, gameWidth * 2),
        Phaser.Math.Between(80, gameHeight - 80),
        'cloud_decoration'
      );
      // Utiliser initScale pour un dimensionnement correct
      utils.initScale(cloud, { x: 0.5, y: 0.5 }, 120, 80);
      cloud.setDepth(-5);
      cloud.setAlpha(0.6);
      this.clouds.add(cloud);
    }

    console.log('Nuages créés');
  }

  createFox(): void {
    const gameWidth = gameConfig.gameWidth.value;
    const gameHeight = gameConfig.gameHeight.value;

    // Créer le renard à 25% de la gauche, centré en hauteur
    const foxX = gameWidth * 0.25;
    const foxY = gameHeight * 0.5;

    this.fox = new FlyingFox(this, foxX, foxY);

    // Définir la collision avec les limites du monde - le renard rebondit en haut/bas
    this.fox.setCollideWorldBounds(true);

    console.log('Renard créé à :', this.fox.x, this.fox.y);
  }

  setupInput(): void {
    // Entrée clavier
    this.spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Entrée souris/toucher
    this.input.on('pointerdown', () => {
      this.handleFlapInput();
    });

    console.log('Configuration des entrées terminée');
  }

  handleFlapInput(): void {
    if (this.gameOver) return;

    if (!this.gameStarted) {
      // Démarrer le jeu à la première entrée
      this.gameStarted = true;
      this.lastWallTime = this.time.now;
      this.events.emit('gameStart');

      // Faire apparaître la première colonne de murs immédiatement
      this.spawnWallColumn();

      // S'assurer que la question est affichée
      if (this.currentQuestion) {
        this.events.emit('questionUpdate', this.currentQuestion.question);
      }

      console.log('Jeu démarré !');
    }

    // Faire battre des ailes au renard
    this.fox.flap();
  }

  initializeSounds(): void {
    this.correctSound = this.sound.add('correct_answer', {
      volume: 0.5
    });

    this.wrongSound = this.sound.add('wrong_collision', {
      volume: 0.4
    });

    console.log('Sons initialisés');
  }

  playBackgroundMusic(): void {
    if (this.sound.get('flappy_theme')) {
      this.backgroundMusic = this.sound.add('flappy_theme', {
        volume: 0.3,
        loop: true
      });
      this.backgroundMusic.play();
      console.log('Musique de fond démarrée');
    }
  }

  generateNewQuestion(): void {
    // Augmenter la difficulté tous les 3 points
    this.difficulty = Math.floor(this.score / 3) + 1;

    // Obtenir une question du Manager
    const q = QuestionManager.getInstance().getQuestion();

    this.currentQuestion = {
      question: q.text,
      correctAnswer: q.answer,
      wrongAnswers: q.wrongChoices
    };

    // Émettre un événement de mise à jour de la question vers l'interface utilisateur
    this.events.emit('questionUpdate', this.currentQuestion.question);

    console.log('Nouvelle question générée :', this.currentQuestion);
  }

  spawnWallColumn(): void {
    if (!this.currentQuestion) {
      console.warn('Pas de question actuelle, impossible de créer une colonne de murs');
      this.lastWallTime = this.time.now; // Mettre à jour le délai quand même pour éviter le spam
      return;
    }

    const gameWidth = gameConfig.gameWidth.value;

    // Créer un tableau de toutes les réponses possibles (forcer 3 options)
    const wrongAnswers = this.currentQuestion.wrongAnswers.slice(0, 2);
    const allAnswers = [this.currentQuestion.correctAnswer, ...wrongAnswers];
    Phaser.Utils.Array.Shuffle(allAnswers);

    // Créer UNE colonne à une position X fixe avec 3 trous verticaux
    const columnX = gameWidth + 200;

    console.log('=== APPARITION COLONNE MUR UNIQUE ===');
    console.log('Question :', this.currentQuestion.question);
    console.log('Réponse correcte :', this.currentQuestion.correctAnswer);
    console.log('Mauvaises réponses :', this.currentQuestion.wrongAnswers);
    console.log('Toutes les réponses (mélangées) :', allAnswers);
    console.log('Position X de la colonne :', columnX);

    // Créer une colonne de murs avec 3 trous verticaux (haut, milieu, bas)
    const wallColumn = new ColonneMurMath(this, columnX, allAnswers, this.currentQuestion.correctAnswer);
    this.wallColumns.push(wallColumn);

    console.log(`\n=== COLONNE CRÉÉE ===`);
    console.log(`ID Colonne : ${wallColumn.columnId}`);
    console.log(`Total options de réponse : ${wallColumn.allGapInfos.length}`);
    wallColumn.allGapInfos.forEach((gapInfo, index) => {
      console.log(`Option ${index + 1} (${gapInfo.position}) : réponse=${gapInfo.answer}, correcte=${gapInfo.isCorrect}`);
    });
    console.log(`Trou correct : ${wallColumn.correctGapInfo.position} avec réponse ${wallColumn.correctGapInfo.answer}`);
    console.log('========================');

    this.lastWallTime = this.time.now;
    // Réinitialiser le déclencheur de fermeture de trou pour la nouvelle colonne
    console.log('Colonne de murs créée avec succès');
  }

  handleCorrectAnswer(): void {
    console.log('Bonne réponse choisie !');

    // Jouer le son correct
    if (this.correctSound) {
      this.correctSound.play();
    }

    // Augmenter le score
    this.score++;
    this.events.emit('scoreUpdate', this.score);

    // Difficulté progressive : Augmenter la vitesse
    const speedIncrease = 10;
    const maxSpeed = 400;

    if (this.gameSpeed < maxSpeed) {
      this.gameSpeed += speedIncrease;
      // Plafonner la vitesse
      if (this.gameSpeed > maxSpeed) this.gameSpeed = maxSpeed;

      console.log(`🚀 Vitesse augmentée ! Nouvelle vitesse : ${this.gameSpeed}`);
    }

    // Une nouvelle colonne sera créée automatiquement par update() quand needsNewColumn() retournera true
  }

  handleWrongAnswer(): void {
    console.log('Mauvaise réponse ou collision - fin de partie');

    if (this.wrongSound) {
      this.wrongSound.play();
    }

    this.endGame();
  }

  update(time: number, delta: number): void {
    if (this.gameOver) return;

    // Gérer les entrées
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      this.handleFlapInput();
    }

    // Mettre à jour le renard
    this.fox.update();

    // Déplacer les arrière-plans
    this.updateScrollingBackgrounds(delta);

    // Déplacer les nuages
    this.updateScrollingClouds(delta);

    // Mettre à jour les colonnes de murs
    this.updateWallColumns(delta);

    // Vérifier les collisions et passages
    this.checkWallInteractions();

    // Faire apparaître une nouvelle colonne de murs si nécessaire
    // Faire apparaître seulement s'il n'y a pas de colonnes OU s'il n'y a pas de colonne en attente (toutes traitées)
    // ET s'assurer que nous n'avons pas trop de colonnes déjà
    if (this.gameStarted && this.needsNewColumn() && this.wallColumns.length < 5) {
      // Petite vérification de délai pour éviter la double exécution dans la même frame
      if (this.time.now - this.lastWallTime > 2000) {
        this.generateNewQuestion();
        this.spawnWallColumn();
      }
    }

    // Dessiner la visualisation de débogage
    if (this.debugMode && this.debugGraphics) {
      this.drawDebugColliders();
    }
  }

  drawDebugColliders(): void {
    if (!this.debugGraphics) return;

    this.debugGraphics.clear();

    // Dessiner le corps du renard (vert)
    const foxBody = this.fox.body as Phaser.Physics.Arcade.Body;
    this.debugGraphics.lineStyle(2, 0x00ff00);
    this.debugGraphics.strokeRect(foxBody.x, foxBody.y, foxBody.width, foxBody.height);

    // Dessiner les hitboxes des colonnes de murs
    for (const column of this.wallColumns) {
      // Dessiner les segments de mur (rouge)
      this.debugGraphics.lineStyle(2, 0xff0000);
      for (const segment of column.wallSegments) {
        this.debugGraphics.strokeRect(column.x, segment.y, column.wallWidth, segment.height);
      }

      // Dessiner les bloqueurs de trous pour les mauvaises réponses (orange)
      this.debugGraphics.lineStyle(2, 0xff8800);
      for (const gapInfo of column.allGapInfos) {
        if (!gapInfo.isCorrect) {
          const gapHeight = column.gapHeights[gapInfo.position];
          this.debugGraphics.strokeRect(column.x, gapInfo.topY, column.wallWidth, gapHeight);
        }
      }

      // Dessiner le trou correct (vert rempli avec transparence)
      this.debugGraphics.lineStyle(2, 0x00ff00);
      for (const gapInfo of column.allGapInfos) {
        if (gapInfo.isCorrect) {
          const gapHeight = column.gapHeights[gapInfo.position];
          this.debugGraphics.strokeRect(column.x, gapInfo.topY, column.wallWidth, gapHeight);
        }
      }
    }
  }

  /**
   * Vérifier si nous devons faire apparaître une nouvelle colonne de murs
   * Retourne true s'il n'y a pas de colonnes ou si toutes les colonnes ont été traitées
   */
  needsNewColumn(): boolean {
    if (this.wallColumns.length === 0) {
      return true;
    }

    // Vérifier si la dernière colonne a été traitée (le renard est passé à travers)
    const lastColumn = this.wallColumns[this.wallColumns.length - 1];
    return lastColumn.hasBeenProcessed;
  }

  updateScrollingBackgrounds(delta: number): void {
    const gameWidth = gameConfig.gameWidth.value;

    this.backgrounds.children.entries.forEach((bg) => {
      const background = bg as Phaser.GameObjects.Image;
      background.x -= (this.gameSpeed * 0.3 * delta) / 1000;

      // Quand l'arrière-plan sort de l'écran à gauche, le replacer à droite
      if (background.x <= -background.displayWidth / 2) {
        background.x += background.displayWidth * 3;
      }
    });
  }

  updateScrollingClouds(delta: number): void {
    this.clouds.children.entries.forEach((cloud) => {
      const cloudSprite = cloud as Phaser.GameObjects.Image;
      cloudSprite.x -= (this.gameSpeed * 0.4 * delta) / 1000;

      if (cloudSprite.x <= -100) {
        cloudSprite.x = gameConfig.gameWidth.value + 100;
        cloudSprite.y = Phaser.Math.Between(80, gameConfig.gameHeight.value - 80);
      }
    });
  }

  updateWallColumns(delta: number): void {
    const speed = (this.gameSpeed * delta) / 1000;
    const columnsToRemove: ColonneMurMath[] = [];

    // Pas besoin de logique de fermeture de trou - les trous sont fixes dès la création
    // Les trous corrects restent ouverts (200px), les trous incorrects restent fermés (0px)

    this.wallColumns.forEach(column => {
      column.moveLeft(speed);

      // Pas besoin d'animation de fermeture de trou - les trous sont statiques

      // Supprimer les colonnes hors écran
      if (column.isOffScreen()) {
        columnsToRemove.push(column);
      }
    });

    // Nettoyer les colonnes de murs hors écran
    columnsToRemove.forEach(column => {
      const index = this.wallColumns.indexOf(column);
      if (index > -1) {
        this.wallColumns.splice(index, 1);
      }
      column.destroy();
    });
  }

  checkWallInteractions(): void {
    const foxBody = this.fox.body as Phaser.Physics.Arcade.Body;

    for (const column of this.wallColumns) {
      // Obtenir les positions du renard et du mur
      const foxRight = foxBody.x + foxBody.width;
      const wallLeft = column.getLeftEdge();
      const wallRight = column.getRightEdge();

      // Vérifier la collision seulement quand le renard est réellement au mur
      // Cela empêche la détection de mort précoce
      if (foxRight >= wallLeft && foxBody.x <= wallRight) {
        // Le renard chevauche horizontalement la colonne de murs - vérifier la collision
        if (column.checkCollision(this.fox)) {
          this.handleWrongAnswer();
          return;
        }
      }

      // Vérifier si le renard a complètement traversé le mur
      if (foxBody.x > wallRight) {
        const passedGap = column.checkGapPassage(this.fox);
        if (passedGap) {
          if (passedGap.isCorrect) {
            console.log(`✅ Renard passé par le trou correct : ${passedGap.answer} (${passedGap.position})`);
            this.handleCorrectAnswer();
          } else {
            // Cela ne devrait pas arriver à cause de la vérification de collision, mais au cas où
            console.log(`❌ Renard passé par le mauvais trou : ${passedGap.answer} (${passedGap.position})`);
            this.handleWrongAnswer();
          }
          return;
        }
      }
    }
  }

  async endGame(): Promise<void> {
    console.log('Fin de partie ! Score final :', this.score);

    this.gameOver = true;

    // Calculer les pièces gagnées
    const coinsEarned = GameDataManager.calculateFlappyCoins(this.score);

    // Ajouter les pièces au total du joueur
    GameDataManager.addCoins(coinsEarned);

    // Mettre à jour les statistiques
    GameDataManager.incrementGamesPlayed();
    GameDataManager.addCorrectAnswers(this.score);
    GameDataManager.updateHighScore('flappy', this.score);

    // Soumettre le score au leaderboard
    const username = UserManager.getCurrentUser()?.username || "guest";
    await LeaderboardService.submitRun({
      username,
      mode: "flappy",
      score: this.score,
      correctAnswers: this.score
    });

    // Tuer le renard
    this.fox.die();

    // Arrêter la musique de fond
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Arrêter FlappyUIScene
    if (this.scene.isActive('FlappyUIScene')) {
      this.scene.stop('FlappyUIScene');
    }
    const flappyUIElement = document.getElementById('flappy-ui-container');
    if (flappyUIElement) {
      flappyUIElement.remove();
    }

    // Afficher l'écran de fin de partie après un délai avec la scène de fin unifiée
    this.time.delayedCall(2000, () => {
      const gameEndData: GameEndData = {
        gameName: 'Flappy Fox',
        isVictory: false,
        score: this.score,
        coinsEarned: coinsEarned,
        correctAnswers: this.score,
        totalQuestions: this.score + 1, // Ils ont échoué sur la suivante
        gameSceneKey: 'FlappyGameScene'
      };

      this.scene.start('GameEndScene', gameEndData);
    });
  }
}