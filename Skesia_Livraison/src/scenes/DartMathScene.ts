import Phaser from 'phaser';
import * as utils from '../utils';
import { GameDataManager } from '../GameDataManager';
import { QuestionManager } from '../QuestionManager';
import { UserManager } from '../UserManager';
import { LeaderboardService } from '../LeaderBoardService';

// Interface de données de cible
interface TargetData {
  sprite: Phaser.GameObjects.Image;
  answerText: Phaser.GameObjects.Text;
  answer: number;
  isCorrect: boolean;
  moveTween?: Phaser.Tweens.Tween;
  moveDirection: number; // 1 ou -1 pour la direction
  moveSpeed: number;
}

export class DartMathScene extends Phaser.Scene {
  // État du jeu
  score: number = 0;
  lives: number = 3;
  currentRound: number = 0;
  totalRounds: number = 10;
  gameOver: boolean = false;
  questionActive: boolean = false;
  correctAnswersCount: number = 0;

  // Problème mathématique actuel
  currentExpression: string = '';
  correctAnswer: number = 0;

  // Cibles
  targets: TargetData[] = [];
  targetSize: number = 100;

  // Minuteur
  roundTimeLimit: number = 10; // secondes par manche
  roundTimer: number = 0;
  timerEvent?: Phaser.Time.TimerEvent;

  // Effets sonores
  dartThrowSound!: Phaser.Sound.BaseSound;
  dartHitCorrectSound!: Phaser.Sound.BaseSound;
  dartHitWrongSound!: Phaser.Sound.BaseSound;
  backgroundMusic!: Phaser.Sound.BaseSound;

  // Paramètres de difficulté
  difficulty: number = 1;

  constructor() {
    super({
      key: "DartMathScene",
    });
  }

  create(): void {
    // Réinitialiser l'état du jeu
    this.resetGameState();

    // Initialiser les sons
    this.initializeSounds();

    // Créer l'arrière-plan
    this.createBackground();

    // Démarrer la première manche
    this.startNewRound();

    // Lancer la scène d'interface utilisateur
    this.scene.launch("DartMathUIScene", {
      gameScene: this,
      totalRounds: this.totalRounds,
      initialExpression: this.currentExpression,
      initialTime: this.roundTimeLimit
    });

    // Jouer la musique de fond
    this.playBackgroundMusic();
  }

  resetGameState(): void {
    this.score = 0;
    this.lives = 3;
    this.currentRound = 0;
    this.gameOver = false;
    this.questionActive = false;
    this.correctAnswersCount = 0;
    this.targets = [];
    this.difficulty = 1;
  }

  initializeSounds(): void {
    this.dartThrowSound = this.sound.add("dart_throw", { volume: 0.4 });
    this.dartHitCorrectSound = this.sound.add("dart_hit_correct", { volume: 0.5 });
    this.dartHitWrongSound = this.sound.add("dart_hit_wrong", { volume: 0.4 });
    this.backgroundMusic = this.sound.add("main_theme", {
      volume: 0.4,
      loop: true
    });
  }

  playBackgroundMusic(): void {
    if (this.backgroundMusic && !this.backgroundMusic.isPlaying) {
      this.backgroundMusic.play();
    }
  }

  createBackground(): void {
    // Ajouter l'arrière-plan ciel
    const bg = this.add.image(
      this.scale.width / 2,
      this.scale.height / 2,
      'skesia_background'
    );
    utils.initScale(bg, { x: 0.5, y: 0.5 }, this.scale.width, this.scale.height);
    bg.setDepth(-10);
  }

  // Démarrer une nouvelle manche avec une nouvelle question mathématique
  startNewRound(): void {
    this.currentRound++;

    // Mettre à jour la difficulté toutes les 3 manches
    this.difficulty = Math.min(5, Math.floor((this.currentRound - 1) / 3) + 1);

    // Effacer les cibles précédentes
    this.clearTargets();

    // Générer un nouveau problème mathématique
    this.generateMathProblem();

    // Créer des cibles avec des réponses (1 correcte, 2 fausses)
    this.createTargets();

    // Démarrer le minuteur de la manche
    this.startRoundTimer();

    this.questionActive = true;

    // Émettre un événement pour mettre à jour l'interface utilisateur
    this.events.emit('roundStarted', {
      round: this.currentRound,
      expression: this.currentExpression,
      timeLimit: this.roundTimeLimit
    });
  }

  generateMathProblem(): void {
    const q = QuestionManager.getInstance().getQuestion();

    // Utiliser le texte exact du LLM mais s'assurer de supprimer tout formatage potentiel
    this.currentExpression = q.text;
    this.correctAnswer = q.answer;

    // Stocker les mauvais choix du LLM pour les utiliser plus tard
    // Nous les stockerons dans une propriété temporaire pour les utiliser dans generateWrongAnswers
    (this as any).currentWrongChoices = q.wrongChoices;

    console.log(`Question DartMath: "${this.currentExpression}", Réponse: ${this.correctAnswer}`);
  }

  createTargets(): void {
    // Générer des mauvaises réponses
    const wrongAnswers = this.generateWrongAnswers(this.correctAnswer);

    // Créer un tableau de toutes les réponses et mélanger
    const answers = [this.correctAnswer, ...wrongAnswers];
    Phaser.Utils.Array.Shuffle(answers);

    // Définir les positions des cibles - réparties sur l'écran
    const positions = this.getTargetPositions();

    // Créer chaque cible
    for (let i = 0; i < 3; i++) {
      this.createTarget(answers[i], positions[i], answers[i] === this.correctAnswer);
    }
  }

  getTargetPositions(): { x: number; y: number }[] {
    const centerY = this.scale.height / 2 + 100;
    const spacing = this.scale.width / 4;

    return [
      { x: spacing, y: centerY - 50 },
      { x: this.scale.width / 2, y: centerY + 50 },
      { x: this.scale.width - spacing, y: centerY - 30 }
    ];
  }

  createTarget(answer: number, position: { x: number; y: number }, isCorrect: boolean): void {
    // Créer le sprite de la cible
    const targetSprite = this.add.image(position.x, position.y, 'dart_target');
    utils.initScale(targetSprite, { x: 0.5, y: 0.5 }, this.targetSize, this.targetSize);
    targetSprite.setInteractive({ useHandCursor: true });

    // Créer le texte de réponse sur la cible
    const answerText = this.add.text(position.x, position.y, answer.toString(), {
      fontFamily: 'SupercellMagic',
      fontSize: '28px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4
    });
    answerText.setOrigin(0.5, 0.5);
    answerText.setDepth(10);

    // Stocker les données de la cible
    const targetData: TargetData = {
      sprite: targetSprite,
      answerText: answerText,
      answer: answer,
      isCorrect: isCorrect,
      moveDirection: Phaser.Math.Between(0, 1) ? 1 : -1,
      moveSpeed: 30 + this.difficulty * 15 // Augmenter la vitesse avec la difficulté
    };

    // Ajouter un gestionnaire de clic
    targetSprite.on('pointerdown', () => {
      if (this.questionActive && !this.gameOver) {
        this.onTargetHit(targetData);
      }
    });

    // Défi Mémoire : Masquer la réponse après un délai
    // Délai de 2,5 secondes (plus rapide comme demandé)
    const hideDelay = 2500;

    this.time.delayedCall(hideDelay, () => {
      // Masquer uniquement si la manche est toujours active et que la cible n'a pas été touchée/détruite
      if (this.questionActive && answerText.active && targetSprite.active) {
        answerText.setVisible(false);

        // Optionnel : Afficher un point d'interrogation ou un effet de fondu au lieu d'une disparition brutale
        // Mais l'utilisateur a demandé "disparaisse", donc setVisible(false) est exact.
      }
    });

    this.targets.push(targetData);
  }

  generateWrongAnswers(correctAnswer: number): number[] {
    // Si nous avons des mauvais choix du LLM, les utiliser
    if ((this as any).currentWrongChoices && Array.isArray((this as any).currentWrongChoices)) {
      const llmWrongChoices = (this as any).currentWrongChoices;
      // Retourner les 2 premiers
      return llmWrongChoices.slice(0, 2);
    }

    // Fallback : Générer de manière procédurale
    const wrongAnswers: number[] = [];
    const usedAnswers: Set<number> = new Set([correctAnswer]);

    while (wrongAnswers.length < 2) {
      let wrong: number;

      // Générer des mauvaises réponses plausibles proches de la correcte
      const offset = Phaser.Math.Between(1, Math.max(5, Math.floor(correctAnswer * 0.3)));
      wrong = Phaser.Math.Between(0, 1) ? correctAnswer + offset : correctAnswer - offset;

      // S'assurer que la réponse est positive et unique
      if (wrong > 0 && !usedAnswers.has(wrong)) {
        wrongAnswers.push(wrong);
        usedAnswers.add(wrong);
      }
    }

    return wrongAnswers;
  }

  onTargetHit(target: TargetData): void {
    this.questionActive = false;
    this.dartThrowSound.play();

    // Arrêter le minuteur
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }

    if (target.isCorrect) {
      // Bonne réponse !
      this.dartHitCorrectSound.play();
      this.score += 10 + Math.floor(this.roundTimer) * 2; // Bonus pour la vitesse

      // Retour visuel
      this.showCorrectFeedback(target);

      this.correctAnswersCount++;

      // Émettre la mise à jour du score
      this.events.emit('scoreUpdated', this.score);
    } else {
      // Mauvaise réponse
      this.dartHitWrongSound.play();
      this.lives--;

      // Retour visuel
      this.showWrongFeedback(target);

      // Émettre la mise à jour des vies
      this.events.emit('livesUpdated', this.lives);

      // Vérifier la fin de la partie
      if (this.lives <= 0) {
        this.onGameOver(false);
        return;
      }
    }

    // Manche suivante après un délai
    this.time.delayedCall(1500, () => {
      if (!this.gameOver) {
        if (this.currentRound >= this.totalRounds) {
          this.onGameOver(true);
        } else {
          this.startNewRound();
        }
      }
    });
  }

  showCorrectFeedback(target: TargetData): void {
    // Effet flash vert
    target.sprite.setTint(0x00ff00);
    target.answerText.setColor('#00ff00');

    // Impulsion d'échelle
    this.tweens.add({
      targets: [target.sprite, target.answerText],
      scaleX: target.sprite.scaleX * 1.3,
      scaleY: target.sprite.scaleY * 1.3,
      duration: 200,
      yoyo: true,
      ease: 'Bounce.easeOut'
    });

    // Ajouter un effet de particules
    const particles = this.add.particles(target.sprite.x, target.sprite.y, 'button_green', {
      speed: { min: 50, max: 150 },
      scale: { start: 0.15, end: 0 },
      lifespan: 600,
      quantity: 15,
      blendMode: 'ADD'
    });

    this.time.delayedCall(600, () => {
      particles.destroy();
    });
  }

  showWrongFeedback(target: TargetData): void {
    // Effet flash rouge
    target.sprite.setTint(0xff0000);
    target.answerText.setColor('#ff0000');

    // Effet de tremblement
    this.tweens.add({
      targets: [target.sprite, target.answerText],
      x: target.sprite.x + 10,
      duration: 50,
      yoyo: true,
      repeat: 5
    });

    // Afficher la bonne réponse
    const correctTarget = this.targets.find(t => t.isCorrect);
    if (correctTarget) {
      correctTarget.sprite.setTint(0x00ff00);
      correctTarget.answerText.setColor('#00ff00');

      // Impulsion sur la bonne réponse
      this.tweens.add({
        targets: [correctTarget.sprite, correctTarget.answerText],
        scaleX: correctTarget.sprite.scaleX * 1.3,
        scaleY: correctTarget.sprite.scaleY * 1.3,
        duration: 300,
        yoyo: true,
        repeat: 2
      });
    }
  }

  startRoundTimer(): void {
    this.roundTimer = this.roundTimeLimit;

    this.timerEvent = this.time.addEvent({
      delay: 100,
      callback: () => {
        this.roundTimer -= 0.1;
        this.events.emit('timerUpdated', Math.ceil(this.roundTimer));

        if (this.roundTimer <= 0) {
          this.onTimeUp();
        }
      },
      loop: true
    });
  }

  onTimeUp(): void {
    if (!this.questionActive) return;

    this.questionActive = false;
    this.dartHitWrongSound.play();
    this.lives--;

    // Arrêter le minuteur
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }

    // Émettre la mise à jour des vies
    this.events.emit('livesUpdated', this.lives);
    this.events.emit('timeUp');

    // Afficher la bonne réponse
    const correctTarget = this.targets.find(t => t.isCorrect);
    if (correctTarget) {
      correctTarget.sprite.setTint(0x00ff00);
      correctTarget.answerText.setColor('#00ff00');
    }

    // Vérifier la fin de la partie
    if (this.lives <= 0) {
      this.time.delayedCall(1000, () => {
        this.onGameOver(false);
      });
      return;
    }

    // Manche suivante après un délai
    this.time.delayedCall(1500, () => {
      if (!this.gameOver) {
        if (this.currentRound >= this.totalRounds) {
          this.onGameOver(true);
        } else {
          this.startNewRound();
        }
      }
    });
  }

  clearTargets(): void {
    for (const target of this.targets) {
      if (target.moveTween) {
        target.moveTween.destroy();
      }
      target.sprite.destroy();
      target.answerText.destroy();
    }
    this.targets = [];
  }

  async onGameOver(completed: boolean): Promise<void> {
    this.gameOver = true;

    // Arrêter le minuteur
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }

    // Calculer les pièces gagnées
    const coinsEarned = GameDataManager.calculateDartMathCoins(this.score, this.currentRound, this.lives);
    GameDataManager.addCoins(coinsEarned);

    const username = UserManager.getCurrentUser()?.username || "guest";

    await LeaderboardService.submitRun({
      username,
      mode: "darts",
      score: this.score,
      correctAnswers: this.correctAnswersCount
    });


    // Émettre l'événement de fin de partie
    this.events.emit('gameOver', {
      completed: completed,
      score: this.score,
      rounds: this.currentRound,
      correctCount: this.correctAnswersCount,
      livesRemaining: this.lives,
      coins: coinsEarned
    });
  }

  restartGame(): void {
    // Arrêter la musique de fond
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Arrêter la scène d'interface utilisateur
    this.scene.stop("DartMathUIScene");

    // Redémarrer cette scène
    this.scene.restart();
  }

  exitToMenu(): void {
    // Arrêter la musique de fond
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Arrêter le minuteur
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }

    // Arrêter la scène d'interface utilisateur
    this.scene.stop("DartMathUIScene");

    // Retourner à la sélection
    this.scene.start("SelectionScene");
  }

  update(time: number, delta: number): void {
    // Déplacer les cibles
    if (this.questionActive && !this.gameOver) {
      for (const target of this.targets) {
        // Déplacer la cible horizontalement avec rebond
        const speed = target.moveSpeed * target.moveDirection * (delta / 1000);
        target.sprite.x += speed;
        target.answerText.x += speed;

        // Rebondir sur les bords
        const halfWidth = this.targetSize / 2;
        if (target.sprite.x <= halfWidth + 20 || target.sprite.x >= this.scale.width - halfWidth - 20) {
          target.moveDirection *= -1;
        }

        // Ajouter aussi un léger mouvement vertical
        const bobAmount = Math.sin(time / 500 + target.sprite.x) * 2;
        target.sprite.y += bobAmount * 0.1;
        target.answerText.y += bobAmount * 0.1;
      }
    }
  }
}
