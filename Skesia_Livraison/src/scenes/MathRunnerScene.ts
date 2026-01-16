import Phaser from 'phaser';
import * as utils from '../utils';
import { FyxCharacter } from './FyxCharacter';
import * as gameConfig from '../gameConfig.json';
import { GameDataManager } from '../GameDataManager';
import { QuestionManager } from '../QuestionManager';
import { UserManager } from '../UserManager';
import { LeaderboardService } from '../LeaderBoardService';
import type { GameEndData } from './GameEndScene';

interface MathQuestion {
  question: string;
  answer: number;
  choices: number[];
  correctIndex: number;
}

/**
 * MathRunnerScene - Scène du jeu de course mathématique
 * Le joueur doit éviter des obstacles et répondre à des questions de calcul mental.
 */
export class MathRunnerScene extends Phaser.Scene {
  // Objets du jeu
  player!: FyxCharacter;
  ground!: Phaser.Physics.Arcade.StaticGroup;
  obstacles!: Phaser.Physics.Arcade.Group;
  backgroundDecorations!: Phaser.GameObjects.Group;

  // Contrôles
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  spaceKey!: Phaser.Input.Keyboard.Key;

  // État du jeu
  baseGameSpeed: number = 200;
  gameSpeed: number = 200;
  distance: number = 0;
  coins: number = 0;
  lives: number = 3;
  gameOver: boolean = false;
  gamePaused: boolean = false;
  currentLevel: number = 1;
  maxLevel: number = 5;
  lastLevelTime: number = 0;
  baseObstacleSpawnRate: number = 4000;
  obstacleSpawnRate: number = 4000; // Démarrage avec espacement plus large
  correctAnswersCount: number = 0;
  coinsCollectedInGame: number = 0;

  // Difficulté progressive par niveau
  levelDifficultySettings: { [key: number]: { speed: number, obstacleRate: number } } = {
    1: { speed: 180, obstacleRate: 2800 },  // Niveau 1: Simple - Lent avec obstacles espacés
    2: { speed: 220, obstacleRate: 2400 },  // Niveau 2: Facile - Un peu plus rapide
    3: { speed: 260, obstacleRate: 2000 },  // Niveau 3: Moyen - Vitesse normale
    4: { speed: 300, obstacleRate: 1600 },  // Niveau 4: Difficile - Rapide avec plus d'obstacles
    5: { speed: 350, obstacleRate: 1200 }   // Niveau 5: Expert - Très rapide et dense
  };

  // Système de questions
  currentQuestion: MathQuestion | null = null;
  questionActive: boolean = false;
  collidedObstacle: Phaser.GameObjects.Image | null = null;
  questionTimer?: Phaser.Time.TimerEvent;
  timeLeft: number = 10;

  // Éléments UI
  uiContainer!: Phaser.GameObjects.DOMElement;

  // Timers
  obstacleTimer?: Phaser.Time.TimerEvent;

  // Audio
  backgroundMusic!: Phaser.Sound.BaseSound;
  victorySound!: Phaser.Sound.BaseSound;
  wrongSound!: Phaser.Sound.BaseSound;

  constructor() {
    super({
      key: "MathRunnerScene",
    });
  }

  create(): void {
    // Réinitialisation de l'état du jeu
    this.resetGameState();

    // Initialisation des sons
    this.initializeSounds();

    // Création du monde
    this.createWorld();

    // Création du joueur
    this.createPlayer();

    // Création des groupes
    this.createGroups();

    // Configuration des entrées
    this.setupInput();

    // Configuration des collisions
    this.setupCollisions();

    // Création de l'interface utilisateur
    this.createUI();

    // Démarrage de l'apparition des obstacles
    this.startObstacleSpawning();

    // Lancement de la musique de fond
    this.playBackgroundMusic();

    // Démarrage de la course du joueur
    this.player.startRunning();
  }

  resetGameState(): void {
    this.currentLevel = 1;
    this.distance = 0;
    this.coins = 0;
    this.lives = 3;
    this.gameOver = false;
    this.gamePaused = false;
    this.questionActive = false;
    this.currentQuestion = null;
    this.collidedObstacle = null;
    this.timeLeft = 10;
    this.lastLevelTime = 0;
    this.correctAnswersCount = 0;
    this.coinsCollectedInGame = 0;

    // Vérification du power-up vie supplémentaire
    if (GameDataManager.hasPowerup('extra_life')) {
      this.lives = 4; // Commence avec 4 vies au lieu de 3
      GameDataManager.consumePowerup('extra_life');
      console.log('🛡️ Power-up vie supplémentaire activé !');
    }

    // Configuration de la difficulté initiale (Niveau 1)
    const levelSettings = this.levelDifficultySettings[1];
    this.baseGameSpeed = levelSettings.speed;
    this.gameSpeed = levelSettings.speed;
    this.baseObstacleSpawnRate = levelSettings.obstacleRate;
    this.obstacleSpawnRate = levelSettings.obstacleRate;

    // Nettoyage des timers existants
    if (this.obstacleTimer) {
      this.obstacleTimer.destroy();
      this.obstacleTimer = undefined;
    }
    if (this.questionTimer) {
      this.questionTimer.destroy();
      this.questionTimer = undefined;
    }
  }

  createWorld(): void {
    // Création des groupes - sol statique uniquement
    this.ground = this.physics.add.staticGroup() as any;
    this.backgroundDecorations = this.add.group();

    const gameWidth = gameConfig.gameWidth.value;
    const gameHeight = gameConfig.gameHeight.value;

    // Création de l'arrière-plan pour le niveau actuel
    this.createLevelBackground();

    // Création des tuiles du sol avec les textures appropriées
    this.createLevelGround();

    // Pas de plateformes nécessaires - gameplay simplifié

    // Définition des limites du monde
    this.physics.world.setBounds(0, 0, gameWidth, gameHeight);
  }

  createPlayer(): void {
    const gameWidth = gameConfig.gameWidth.value;
    const gameHeight = gameConfig.gameHeight.value;

    // Positionnement du joueur au-dessus du sol (sol à gameHeight - 32, joueur à gameHeight - 64 - playerHeight/2)
    this.player = new FyxCharacter(this, 150, gameHeight - 120);
    this.player.setCollideWorldBounds(true);

    // Le joueur reste sur place - la caméra ne suit pas
    // C'est le monde qui bouge autour du joueur
  }

  createGroups(): void {
    this.obstacles = this.physics.add.group();
  }

  setupInput(): void {
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Ajout des contrôles tactiles/clic pour mobile
    this.input.on('pointerdown', () => {
      if (!this.gameOver && !this.gamePaused) {
        this.player.jump();
      }
    });
  }

  setupCollisions(): void {
    // Collision joueur/sol - doit pouvoir se tenir sur le sol
    utils.addCollider(this, this.player, this.ground);

    // Collision joueur/obstacles - déclenche la question
    utils.addOverlap(this, this.player, this.obstacles, (player, obstacle) => {
      this.hitObstacle(obstacle as Phaser.GameObjects.Image);
    });
  }

  createUI(): void {
    let uiHTML = `
      <div id="mathrunner-ui" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-[SupercellMagic]">
        
        <!-- HUD -->
        <div class="flex justify-between items-start p-4 pointer-events-none">
          <div class="flex flex-col space-y-2">
            <div class="game-3d-container-blue-500 px-4 py-2">
              <span class="text-white font-bold text-lg">Distance : <span id="distance-display">0</span>m</span>
            </div>
            <div class="game-3d-container-orange-500 px-4 py-2">
              <span class="text-white font-bold text-sm">Vitesse : <span id="speed-display">200</span></span>
            </div>
          </div>
          <div class="game-3d-container-yellow-500 px-4 py-2">
            <span class="text-white font-bold text-lg"><span id="coins-display">0</span> pièces</span>
          </div>
          <div class="game-3d-container-red-500 px-4 py-2">
            <span class="text-white font-bold text-lg">Vies : <span id="lives-display">3</span></span>
          </div>
        </div>

        <!-- Indicateurs de Niveau et Difficulté -->
        <div class="flex justify-center items-center space-x-4 mt-2 pointer-events-none">
          <div id="level-indicator" class="game-3d-container-purple-500 px-4 py-2">
            <span class="text-white font-bold">Niveau <span id="level-display">1</span></span>
          </div>
          <div id="difficulty-indicator" class="game-3d-container-red-500 px-4 py-2">
            <span class="text-white font-bold text-sm"><span id="difficulty-display">SIMPLE</span></span>
          </div>
        </div>

        <!-- Modale Question Mathématique -->
        <div id="question-modal" class="fixed inset-0 bg-black bg-opacity-50 hidden items-center justify-center pointer-events-auto">
          <div class="game-3d-container-white p-8 max-w-sm mx-4">
            <div class="flex justify-between items-center mb-4">
              <h2 class="text-2xl font-bold text-gray-800">Question Mathématique</h2>
              <div class="game-3d-container-red-500 px-3 py-1">
                <span id="timer-display" class="text-white font-bold text-lg">10</span>
              </div>
            </div>
            <p id="question-text" class="text-xl mb-6 text-center text-gray-700">2 + 3 = ?</p>
            <div class="space-y-3">
              <button id="choice-0" class="game-3d-container-clickable-blue-500 w-full py-3 text-white font-bold">5</button>
              <button id="choice-1" class="game-3d-container-clickable-blue-500 w-full py-3 text-white font-bold">6</button>
              <button id="choice-2" class="game-3d-container-clickable-blue-500 w-full py-3 text-white font-bold">7</button>
            </div>
          </div>
        </div>

      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
    this.setupUIEventListeners();
  }

  setupUIEventListeners(): void {
    // Boutons de choix de réponse
    for (let i = 0; i < 3; i++) {
      const choiceButton = document.getElementById(`choice-${i}`);
      if (choiceButton) {
        choiceButton.addEventListener('click', () => this.answerQuestion(i));
      }
    }

  }

  startObstacleSpawning(): void {
    this.obstacleTimer = this.time.addEvent({
      delay: this.obstacleSpawnRate,
      callback: this.spawnObstacle,
      callbackScope: this,
      loop: true
    });
  }

  spawnObstacle(): void {
    if (this.gameOver || this.gamePaused) return;

    const gameWidth = gameConfig.gameWidth.value;
    const gameHeight = gameConfig.gameHeight.value;

    // Détermine le nombre d'obstacles à générer selon le niveau
    let obstacleCount = 1;
    if (this.currentLevel >= 3) obstacleCount = Math.random() < 0.3 ? 2 : 1; // 30% de chance d'avoir 2 obstacles à partir du niveau 3
    if (this.currentLevel >= 5) obstacleCount = Math.random() < 0.4 ? 2 : 1; // 40% de chance d'avoir 2 obstacles à partir du niveau 5

    // Génération des obstacles
    for (let i = 0; i < obstacleCount; i++) {
      // Choix aléatoire du type d'obstacle (thème mathématique)
      const obstacleTypes = ['obstacle_book', 'obstacle_calculator', 'obstacle_plus', 'obstacle_minus', 'obstacle_multiply'];
      const obstacleType = Phaser.Utils.Array.GetRandom(obstacleTypes);

      // Calcul de l'espacement pour les obstacles multiples
      const xOffset = i * 150; // Espacement de 150px
      const yVariation = i * 30; // Légère variation de hauteur

      const obstacle = this.add.image(gameWidth + 50 + xOffset, gameHeight - 100 - yVariation, obstacleType);
      utils.initScale(obstacle, { x: 0.5, y: 1.0 }, undefined, 80);

      this.physics.add.existing(obstacle);
      const obstacleBody = obstacle.body as Phaser.Physics.Arcade.Body;
      obstacleBody.setVelocityX(-this.gameSpeed);

      this.obstacles.add(obstacle);
    }


  }

  hitObstacle(obstacle: Phaser.GameObjects.Image): void {
    if (this.questionActive || this.gameOver) return;

    // Sauvegarde de l'obstacle collisionné
    this.collidedObstacle = obstacle;

    // Génération et affichage de la question
    this.currentQuestion = this.generateMathQuestion();
    this.questionActive = true;
    this.gamePaused = true;
    this.timeLeft = 10;

    // Pause du jeu
    this.physics.pause();

    // Affichage de la modale question
    this.showQuestionModal();

    // Démarrage du timer question
    this.startQuestionTimer();
  }

  generateMathQuestion(): MathQuestion {
    const q = QuestionManager.getInstance().getQuestion();

    // Conversion du format QuestionManager vers MathRunner
    // QuestionManager: { id, text, answer, wrongChoices, difficulty }
    // MathRunner: { question, answer, choices, correctIndex }

    // S'assurer qu'il y a exactement 3 choix
    const wrongChoices = q.wrongChoices.slice(0, 2);
    const choices = [q.answer, ...wrongChoices];
    Phaser.Utils.Array.Shuffle(choices);
    const correctIndex = choices.indexOf(q.answer);

    return {
      question: q.text,
      answer: q.answer,
      choices: choices,
      correctIndex: correctIndex
    };
  }

  showQuestionModal(): void {
    if (!this.currentQuestion) return;

    const modal = document.getElementById('question-modal');
    const questionText = document.getElementById('question-text');

    if (modal && questionText) {
      questionText.textContent = this.currentQuestion.question;

      // Mise à jour des boutons de choix
      for (let i = 0; i < 3; i++) {
        const choiceButton = document.getElementById(`choice-${i}`);
        if (choiceButton) {
          choiceButton.textContent = this.currentQuestion.choices[i].toString();
        }
      }

      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  }

  answerQuestion(choiceIndex: number): void {
    if (!this.currentQuestion) return;

    // Arrêt du timer question
    if (this.questionTimer) {
      this.questionTimer.destroy();
      this.questionTimer = undefined;
    }

    const isCorrect = choiceIndex === this.currentQuestion.correctIndex;

    if (isCorrect) {
      this.victorySound.play();
      this.correctAnswersCount++;

      // Récompense en pièces (petite récompense immédiate)
      const coinsEarned = Math.floor(this.currentLevel * 3 + Math.random() * 5);
      this.coins += coinsEarned;
      this.coinsCollectedInGame += coinsEarned;

      // Destruction de l'obstacle
      if (this.collidedObstacle) {
        this.collidedObstacle.destroy();
        this.collidedObstacle = null;
      }

      this.hideQuestionModal();

      // Reprise du jeu
      this.physics.resume();
      this.questionActive = false;
      this.gamePaused = false;
      this.currentQuestion = null;
    } else {
      // Mauvaise réponse = perte d'une vie
      this.wrongSound.play();
      this.lives--;

      if (this.lives <= 0) {
        // Game Over
        this.hideQuestionModal();
        this.endGame();
      } else {
        // Continuer avec vies réduites
        // Destruction de l'obstacle quand même
        if (this.collidedObstacle) {
          this.collidedObstacle.destroy();
          this.collidedObstacle = null;
        }

        this.hideQuestionModal();

        // Reprise du jeu
        this.physics.resume();
        this.questionActive = false;
        this.gamePaused = false;
        this.currentQuestion = null;
      }
    }
  }

  hideQuestionModal(): void {
    const modal = document.getElementById('question-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }



  updateUI(): void {
    const distanceDisplay = document.getElementById('distance-display');
    const coinsDisplay = document.getElementById('coins-display');
    const livesDisplay = document.getElementById('lives-display');
    const levelDisplay = document.getElementById('level-display');
    const speedDisplay = document.getElementById('speed-display');
    const difficultyDisplay = document.getElementById('difficulty-display');

    // Noms des difficultés
    const difficultyNames = {
      1: 'SIMPLE',
      2: 'FACILE',
      3: 'MOYEN',
      4: 'DIFFICILE',
      5: 'EXPERT'
    };

    if (distanceDisplay) distanceDisplay.textContent = Math.floor(this.distance).toString();
    if (coinsDisplay) coinsDisplay.textContent = this.coins.toString();
    if (livesDisplay) livesDisplay.textContent = this.lives.toString();
    if (levelDisplay) levelDisplay.textContent = this.currentLevel.toString();
    if (speedDisplay) speedDisplay.textContent = Math.floor(this.gameSpeed).toString();
    if (difficultyDisplay) difficultyDisplay.textContent = difficultyNames[this.currentLevel] || 'EXPERT';
  }

  endGame(): void {
    this.gameOver = true;
    this.gamePaused = true;
    this.physics.pause();

    if (this.obstacleTimer) {
      this.obstacleTimer.destroy();
      this.obstacleTimer = undefined;
    }

    if (this.questionTimer) {
      this.questionTimer.destroy();
      this.questionTimer = undefined;
    }

    this.showGameOverModal();
  }

  async showGameOverModal(): Promise<void> {
    // Calcul du total des pièces gagnées via GameDataManager
    const totalCoinsEarned = GameDataManager.calculateMathRunnerCoins(
      this.distance,
      this.coinsCollectedInGame,
      this.currentLevel,
      this.correctAnswersCount
    );

    // Ajout des pièces au total du joueur
    GameDataManager.addCoins(totalCoinsEarned);

    // Mise à jour des stats
    GameDataManager.incrementGamesPlayed();
    GameDataManager.addCorrectAnswers(this.correctAnswersCount);
    GameDataManager.updateHighScore('mathrunner', Math.floor(this.distance));

    const username = UserManager.getCurrentUser()?.username || "guest";

    await LeaderboardService.submitRun({
      username,
      mode: "mathrunner",
      score: Math.floor(this.distance),
      correctAnswers: this.correctAnswersCount
    });

    // Arrêt de la musique de fond
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Nettoyage de l'UI
    const mathRunnerUI = document.getElementById('mathrunner-ui');
    if (mathRunnerUI) {
      mathRunnerUI.remove();
    }

    // Lancement de la scène de fin de jeu unifiée
    const gameEndData: GameEndData = {
      gameName: 'Math Runner',
      isVictory: false,
      score: Math.floor(this.distance),
      coinsEarned: totalCoinsEarned,
      correctAnswers: this.correctAnswersCount,
      totalQuestions: this.correctAnswersCount + (3 - this.lives), // Approximation
      distance: this.distance,
      level: this.currentLevel,
      gameSceneKey: 'MathRunnerScene'
    };

    this.scene.start('GameEndScene', gameEndData);
  }

  startQuestionTimer(): void {
    this.questionTimer = this.time.addEvent({
      delay: 1000,
      callback: this.updateQuestionTimer,
      callbackScope: this,
      repeat: 9 // S'exécutera 10 fois au total (0-9)
    });

    // Mise à jour de l'affichage du timer immédiatement
    this.updateTimerDisplay();
  }

  updateQuestionTimer(): void {
    this.timeLeft--;
    this.updateTimerDisplay();

    if (this.timeLeft <= 0) {
      // Temps écoulé - Game Over
      this.wrongSound.play();
      this.hideQuestionModal();
      this.endGame();
    }
  }

  updateTimerDisplay(): void {
    const timerDisplay = document.getElementById('timer-display');
    if (timerDisplay) {
      timerDisplay.textContent = this.timeLeft.toString();
    }
  }

  restartGame(): void {
    // Arrêt de la musique
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Effacer tous les obstacles
    this.obstacles.clear(true, true);

    // Redémarrer la scène complètement
    this.scene.restart();
  }

  goToMenu(): void {
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }
    this.scene.start('SelectionScene');
  }

  initializeSounds(): void {
    this.backgroundMusic = this.sound.add("main_theme", {
      volume: 0.4,
      loop: true
    });

    this.victorySound = this.sound.add("victory_sound", {
      volume: 0.3
    });

    this.wrongSound = this.sound.add("wrong_answer", {
      volume: 0.3
    });
  }

  playBackgroundMusic(): void {
    if (this.backgroundMusic) {
      this.backgroundMusic.play();
    }
  }

  update(time: number, delta: number): void {
    if (this.gameOver || this.gamePaused) return;

    // Mise à jour du joueur
    if (this.player) {
      this.player.update();
      // Le joueur reste à une position fixe - pas de mouvement horizontal
    }

    // Gestion du saut - touche espace
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      this.player.jump();
    }

    // Augmentation de la distance parcourue
    this.distance += (this.gameSpeed * delta) / 1000;

    // Vérification de la progression du niveau (chaque minute)
    this.checkLevelProgression(time);

    // Application de la difficulté du niveau
    this.applyLevelDifficulty();

    // Mise à jour de la vélocité des obstacles et suppression de ceux hors écran
    const obstaclesToRemove: Phaser.GameObjects.Image[] = [];
    this.obstacles.children.entries.forEach((obstacle) => {
      const obstacleSprite = obstacle as Phaser.GameObjects.Image;
      const body = obstacleSprite.body as Phaser.Physics.Arcade.Body;
      if (body) {
        body.setVelocityX(-this.gameSpeed);

        // Marquage pour suppression si hors écran à gauche
        if (obstacleSprite.x < -100) {
          obstaclesToRemove.push(obstacleSprite);
        }
      }
    });

    // Destruction des obstacles hors écran
    obstaclesToRemove.forEach((obstacle) => {
      obstacle.destroy();
    });

    // Pas de plateformes à mettre à jour - gameplay simplifié

    // Déplacement des décorations d'arrière-plan (effet parallaxe visuel uniquement)
    this.backgroundDecorations.children.entries.forEach((decoration) => {
      const decorationSprite = decoration as Phaser.GameObjects.Image;

      // Mouvement visuel simple - pas de physique
      decorationSprite.x -= (this.gameSpeed * 0.3 * delta) / 1000;

      // Boucle fluide de l'arrière-plan quand il sort de l'écran
      if (decorationSprite.x < -gameConfig.gameWidth.value) {
        decorationSprite.x += gameConfig.gameWidth.value * 3;
      }
    });

    // Le sol boucle automatiquement

    // Mise à jour continue de l'UI
    this.updateUI();
  }

  applyLevelDifficulty(): void {
    // Récupération des paramètres du niveau actuel
    const levelSettings = this.levelDifficultySettings[this.currentLevel];
    if (levelSettings) {
      // Ajustement fluide de la vitesse vers la cible
      const targetSpeed = levelSettings.speed;
      if (Math.abs(this.gameSpeed - targetSpeed) > 1) {
        this.gameSpeed += (targetSpeed - this.gameSpeed) * 0.02; // Transition douce
      } else {
        this.gameSpeed = targetSpeed;
      }
    }
  }

  checkLevelProgression(currentTime: number): void {
    // Montée de niveau toutes les 60 secondes
    if (this.lastLevelTime === 0) {
      this.lastLevelTime = currentTime;
    }

    const timeSinceLastLevel = currentTime - this.lastLevelTime;
    const levelDuration = 60000; // 60 secondes

    if (timeSinceLastLevel >= levelDuration && this.currentLevel < this.maxLevel) {
      this.levelUp();
      this.lastLevelTime = currentTime;
    }
  }

  levelUp(): void {
    this.currentLevel++;

    // Application des nouveaux paramètres de difficulté
    const levelSettings = this.levelDifficultySettings[this.currentLevel];
    if (levelSettings) {
      this.baseGameSpeed = levelSettings.speed;
      this.baseObstacleSpawnRate = levelSettings.obstacleRate;
      this.obstacleSpawnRate = levelSettings.obstacleRate;

      // Mise à jour du timer d'apparition d'obstacles
      if (this.obstacleTimer) {
        this.obstacleTimer.destroy();
        this.startObstacleSpawning();
      }
    }

    // Récompense : pièces bonus et vie pour la montée de niveau
    this.coins += this.currentLevel * 25;
    this.lives = Math.min(5, this.lives + 1); // Max 5 vies

    // Changement de l'apparence du monde
    this.updateWorldAppearance();

    // Affichage de la notification de montée de niveau
    this.showLevelUpNotification();
  }

  updateWorldAppearance(): void {
    // Recréation du monde avec les assets du nouveau niveau
    this.ground.clear(true, true);
    this.createLevelBackground();
    this.createLevelGround();
  }

  showLevelUpNotification(): void {
    // Création d'une notification textuelle temporaire
    const centerX = this.cameras.main.centerX;
    const centerY = this.cameras.main.centerY;

    // Noms des difficultés
    const difficultyNames = {
      1: 'SIMPLE',
      2: 'FACILE',
      3: 'MOYEN',
      4: 'DIFFICILE',
      5: 'EXPERT'
    };

    const difficultyName = difficultyNames[this.currentLevel] || 'EXPERT';

    const levelText = this.add.text(centerX, centerY - 20, `NIVEAU ${this.currentLevel}`, {
      fontFamily: 'SupercellMagic',
      fontSize: '48px',
      fontStyle: 'bold',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 6
    }).setOrigin(0.5).setScrollFactor(0);

    const difficultyText = this.add.text(centerX, centerY + 30, `${difficultyName}`, {
      fontFamily: 'SupercellMagic',
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#FF6B6B',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setScrollFactor(0);

    // Animation et suppression des textes
    this.tweens.add({
      targets: [levelText, difficultyText],
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0,
      duration: 2500,
      ease: 'Power2',
      onComplete: () => {
        levelText.destroy();
        difficultyText.destroy();
      }
    });
  }

  openShop(): void {
    // Arrêt de la musique
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    this.scene.start('ShopScene');
  }

  createLevelBackground(): void {
    const gameWidth = gameConfig.gameWidth.value;
    const gameHeight = gameConfig.gameHeight.value;

    // Choix de la clé de background selon le niveau
    const backgroundKeys = [
      'forest_background',    // Niveau 1
      'mountain_background',  // Niveau 2
      'desert_background',    // Niveau 3
      'night_background',     // Niveau 4
      'magic_background'      // Niveau 5
    ];

    const backgroundKey = backgroundKeys[Math.min(this.currentLevel - 1, backgroundKeys.length - 1)];

    // Création de multiples arrière-plans défilants pour une boucle fluide - SANS PHYSIQUE
    for (let i = 0; i < 3; i++) {
      const bg = this.add.image(gameWidth * i, gameHeight / 2, backgroundKey);
      utils.initScale(bg, { x: 0.5, y: 0.5 }, gameWidth, gameHeight);
      bg.setDepth(-2);
      this.backgroundDecorations.add(bg);
      // Pas de corps physique - défilement purement visuel
    }
  }

  createLevelGround(): void {
    const gameWidth = gameConfig.gameWidth.value;
    const gameHeight = gameConfig.gameHeight.value;

    // Choix de la tuile de sol selon le niveau
    const groundKeys = [
      'forest_ground_tile',    // Niveau 1
      'mountain_ground_tile',  // Niveau 2
      'desert_ground_tile',    // Niveau 3
      'night_ground_tile',     // Niveau 4
      'magic_ground_tile'      // Niveau 5
    ];

    const groundKey = groundKeys[Math.min(this.currentLevel - 1, groundKeys.length - 1)];

    // Création de tuiles de sol continues
    const tileWidth = 64;
    const groundY = gameHeight - 32;

    for (let x = 0; x < gameWidth + tileWidth; x += tileWidth) {
      const groundTile = this.add.image(x + tileWidth / 2, groundY, groundKey);
      utils.initScale(groundTile, { x: 0.5, y: 0.5 }, tileWidth, tileWidth);
      this.physics.add.existing(groundTile, true); // Corps statique - complètement immobile
      this.ground.add(groundTile);
    }
  }

  // Plateformes retirées pour simplifier le gameplay

  // Spawning de plateformes retiré pour simplifier le gameplay

}