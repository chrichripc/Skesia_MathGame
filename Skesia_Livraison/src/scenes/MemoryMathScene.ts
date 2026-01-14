import Phaser from 'phaser';
import * as utils from '../utils';
import { GameDataManager } from '../GameDataManager';
import { QuestionManager } from '../QuestionManager';

// Interface de données de carte
interface CardData {
  id: number;
  expression: string;
  result: number;
  isFlipped: boolean;
  isMatched: boolean;
}

export class MemoryMathScene extends Phaser.Scene {
  // État du jeu
  cards: CardData[] = [];
  cardSprites: Phaser.GameObjects.Container[] = [];
  selectedCards: number[] = [];
  isProcessing: boolean = false;
  matchesFound: number = 0;
  totalPairs: number = 6;
  moves: number = 0;
  startTime: number = 0;
  elapsedTime: number = 0;
  gameOver: boolean = false;
  difficulty: number = 1;

  // Dimensions des cartes - cartes plus grandes pour une jouabilité plus facile
  cardWidth: number = 130;
  cardHeight: number = 170;
  cardSpacing: number = 12;

  // Effets sonores
  cardFlipSound!: Phaser.Sound.BaseSound;
  matchSuccessSound!: Phaser.Sound.BaseSound;
  matchFailSound!: Phaser.Sound.BaseSound;
  backgroundMusic!: Phaser.Sound.BaseSound;

  // Minuteur
  timerEvent?: Phaser.Time.TimerEvent;

  constructor() {
    super({
      key: "MemoryMathScene",
    });
  }

  create(): void {
    // Réinitialiser l'état du jeu
    this.resetGameState();

    // Initialiser les sons
    this.initializeSounds();

    // Créer l'arrière-plan
    this.createBackground();

    // Générer des paires de cartes avec des expressions mathématiques
    this.generateCardPairs();

    // Créer la grille de cartes
    this.createCardGrid();

    // Démarrer le minuteur
    this.startTimer();

    // Lancer la scène d'interface utilisateur
    this.scene.launch("MemoryMathUIScene", {
      gameScene: this,
      totalPairs: this.totalPairs
    });

    // Jouer la musique de fond
    this.playBackgroundMusic();
  }

  resetGameState(): void {
    this.cards = [];
    this.cardSprites = [];
    this.selectedCards = [];
    this.isProcessing = false;
    this.matchesFound = 0;
    this.moves = 0;
    this.startTime = 0;
    this.elapsedTime = 0;
    this.gameOver = false;

    // Nettoyer le minuteur précédent s'il existe
    if (this.timerEvent) {
      this.timerEvent.destroy();
      this.timerEvent = undefined;
    }
  }

  initializeSounds(): void {
    this.cardFlipSound = this.sound.add("card_flip", { volume: 0.4 });
    this.matchSuccessSound = this.sound.add("match_success", { volume: 0.5 });
    this.matchFailSound = this.sound.add("match_fail", { volume: 0.3 });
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

  // Générer des paires d'expressions mathématiques avec le même résultat
  generateCardPairs(): void {
    const pairs: { expr1: string; expr2: string; result: number }[] = [];

    // Générer des paires uniques basées sur la difficulté
    const usedResults: Set<number> = new Set();

    while (pairs.length < this.totalPairs) {
      const pair = this.generateMathPair(usedResults);
      if (pair) {
        pairs.push(pair);
        usedResults.add(pair.result);
      }
    }

    // Créer les données des cartes à partir des paires
    let cardId = 0;
    for (const pair of pairs) {
      // Première carte de la paire
      this.cards.push({
        id: cardId++,
        expression: pair.expr1,
        result: pair.result,
        isFlipped: false,
        isMatched: false
      });

      // Deuxième carte de la paire (expression différente, même résultat)
      this.cards.push({
        id: cardId++,
        expression: pair.expr2,
        result: pair.result,
        isFlipped: false,
        isMatched: false
      });
    }

    // Mélanger les cartes
    this.shuffleCards();
  }

  // Générer une paire d'expressions différentes avec le même résultat
  generateMathPair(usedResults: Set<number>): { expr1: string; expr2: string; result: number } | null {
    let attempts = 0;
    const maxAttempts = 10; // Moins de tentatives nécessaires car nous récupérons directement

    while (attempts < maxAttempts) {
      attempts++;

      // Obtenir une question du LLM
      const q = QuestionManager.getInstance().getQuestion();
      const result = q.answer;

      if (usedResults.has(result)) continue;

      // Utiliser le texte de la question LLM comme première expression
      const expr1 = q.text;

      // Générer une expression DIFFÉRENTE pour le même résultat
      const alternateExpressions = this.generateExpressionsForResult(result);

      // Filtrer les expressions qui sont identiques au texte du LLM
      const validAlternates = alternateExpressions.filter(e => e !== expr1 && e.replace(/\s/g, '') !== expr1.replace(/\s/g, ''));

      if (validAlternates.length > 0) {
        return {
          expr1: expr1,
          expr2: validAlternates[0],
          result: result
        };
      }
    }

    return null; // Devrait rarement arriver si le QuestionManager fonctionne
  }

  // Générer différentes expressions qui égalent un résultat cible
  generateExpressionsForResult(target: number): string[] {
    const expressions: string[] = [];

    // Addition : a + b = cible
    for (let a = 1; a < target; a++) {
      const b = target - a;
      if (b > 0 && b !== a) {
        expressions.push(`${a} + ${b}`);
        if (expressions.length >= 4) break;
      }
    }

    // Soustraction : a - b = cible (où a > cible)
    for (let b = 1; b <= 10; b++) {
      const a = target + b;
      // Permettre de plus grands nombres (jusqu'à 100) pour accommoder les questions du LLM
      if (a <= 100) {
        expressions.push(`${a} - ${b}`);
        if (expressions.length >= 6) break;
      }
    }

    // Multiplication (pour les petits résultats)
    if (target <= 20) {
      for (let a = 2; a <= 5; a++) {
        if (target % a === 0) {
          const b = target / a;
          if (b >= 2 && b <= 10 && b !== a) {
            expressions.push(`${a} × ${b}`);
          }
        }
      }
    }

    // Mélanger et retourner les 2 premiers
    Phaser.Utils.Array.Shuffle(expressions);
    return expressions.slice(0, 2);
  }

  shuffleCards(): void {
    Phaser.Utils.Array.Shuffle(this.cards);
  }

  createCardGrid(): void {
    const totalCards = this.cards.length;
    const cols = 3; // 3 colonnes pour des cartes plus grandes
    const rows = Math.ceil(totalCards / cols);

    // Calculer la position de la grille pour la centrer
    const gridWidth = cols * this.cardWidth + (cols - 1) * this.cardSpacing;
    const gridHeight = rows * this.cardHeight + (rows - 1) * this.cardSpacing;

    const startX = (this.scale.width - gridWidth) / 2 + this.cardWidth / 2;
    const startY = 230 + this.cardHeight / 2; // Augmenté à 230 pour faire de la place pour un en-tête plus grand

    for (let i = 0; i < totalCards; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);

      const x = startX + col * (this.cardWidth + this.cardSpacing);
      const y = startY + row * (this.cardHeight + this.cardSpacing);

      this.createCard(i, x, y);
    }
  }

  createCard(index: number, x: number, y: number): void {
    const card = this.cards[index];

    // Créer le conteneur pour la carte
    const container = this.add.container(x, y);

    // Dos de la carte (visible initialement)
    const cardBack = this.add.image(0, 0, 'memory_card_back');
    utils.initScale(cardBack, { x: 0.5, y: 0.5 }, this.cardWidth, this.cardHeight);
    cardBack.setName('back');

    // Face de la carte (masquée initialement) - utiliser un objet graphique
    const cardFront = this.add.graphics();
    cardFront.fillStyle(0xffffff, 1);
    cardFront.fillRoundedRect(-this.cardWidth / 2, -this.cardHeight / 2, this.cardWidth, this.cardHeight, 10);
    cardFront.lineStyle(3, 0x7c3aed, 1);
    cardFront.strokeRoundedRect(-this.cardWidth / 2, -this.cardHeight / 2, this.cardWidth, this.cardHeight, 10);
    cardFront.setName('front');
    cardFront.setVisible(false);

    // Texte de l'expression (masqué initialement)
    const expressionText = this.add.text(0, 0, card.expression, {
      fontFamily: 'SupercellMagic',
      fontSize: '22px',
      color: '#7c3aed',
      align: 'center'
    });
    expressionText.setOrigin(0.5, 0.5);
    expressionText.setName('expression');
    expressionText.setVisible(false);

    // Ajouter au conteneur
    container.add([cardFront, cardBack, expressionText]);

    // Rendre interactif
    container.setSize(this.cardWidth, this.cardHeight);
    container.setInteractive({ useHandCursor: true });

    // Stocker l'index de la carte dans le conteneur
    container.setData('cardIndex', index);

    // Gestionnaire de clic
    container.on('pointerdown', () => {
      this.onCardClick(index);
    });

    // Effets de survol
    container.on('pointerover', () => {
      if (!card.isFlipped && !card.isMatched && !this.isProcessing) {
        this.tweens.add({
          targets: container,
          scaleX: 1.05,
          scaleY: 1.05,
          duration: 100
        });
      }
    });

    container.on('pointerout', () => {
      if (!card.isFlipped && !card.isMatched) {
        this.tweens.add({
          targets: container,
          scaleX: 1,
          scaleY: 1,
          duration: 100
        });
      }
    });

    this.cardSprites.push(container);
  }

  onCardClick(index: number): void {
    const card = this.cards[index];

    // Ignorer si en traitement, déjà retournée ou matchée
    if (this.isProcessing || card.isFlipped || card.isMatched || this.gameOver) {
      return;
    }

    // Ignorer si la même carte est cliquée deux fois
    if (this.selectedCards.includes(index)) {
      return;
    }

    // Jouer le son de retournement
    this.cardFlipSound.play();

    // Retourner la carte
    this.flipCard(index, true);
    this.selectedCards.push(index);

    // Vérifier si deux cartes sont sélectionnées
    if (this.selectedCards.length === 2) {
      this.moves++;
      this.isProcessing = true;

      // Émettre un événement pour mettre à jour l'interface utilisateur
      this.events.emit('movesUpdated', this.moves);

      // Vérifier la correspondance après un court délai
      this.time.delayedCall(800, () => {
        this.checkMatch();
      });
    }
  }

  flipCard(index: number, faceUp: boolean): void {
    const card = this.cards[index];
    const container = this.cardSprites[index];

    const cardBack = container.getByName('back') as Phaser.GameObjects.Image;
    const cardFront = container.getByName('front') as Phaser.GameObjects.Graphics;
    const expressionText = container.getByName('expression') as Phaser.GameObjects.Text;

    // Animation de retournement
    this.tweens.add({
      targets: container,
      scaleX: 0,
      duration: 150,
      onComplete: () => {
        card.isFlipped = faceUp;
        cardBack.setVisible(!faceUp);
        cardFront.setVisible(faceUp);
        expressionText.setVisible(faceUp);

        this.tweens.add({
          targets: container,
          scaleX: 1,
          duration: 150
        });
      }
    });
  }

  checkMatch(): void {
    const [index1, index2] = this.selectedCards;
    const card1 = this.cards[index1];
    const card2 = this.cards[index2];

    if (card1.result === card2.result) {
      // Correspondance trouvée !
      this.matchSuccessSound.play();

      card1.isMatched = true;
      card2.isMatched = true;
      this.matchesFound++;

      // Émettre un événement pour mettre à jour l'interface utilisateur
      this.events.emit('matchFound', this.matchesFound);

      // Ajouter un effet de correspondance
      this.addMatchEffect(index1);
      this.addMatchEffect(index2);

      // Vérifier la fin de la partie
      if (this.matchesFound === this.totalPairs) {
        this.onGameComplete();
      }
    } else {
      // Pas de correspondance - retourner les cartes
      this.matchFailSound.play();

      this.time.delayedCall(300, () => {
        this.flipCard(index1, false);
        this.flipCard(index2, false);
      });
    }

    // Réinitialiser la sélection
    this.selectedCards = [];
    this.isProcessing = false;
  }

  addMatchEffect(index: number): void {
    const container = this.cardSprites[index];

    // Effet de lueur verte
    this.tweens.add({
      targets: container,
      scaleX: 1.1,
      scaleY: 1.1,
      duration: 200,
      yoyo: true,
      ease: 'Bounce.easeOut'
    });

    // Ajouter des particules scintillantes
    const particles = this.add.particles(container.x, container.y, 'button_green', {
      speed: { min: 50, max: 150 },
      scale: { start: 0.1, end: 0 },
      lifespan: 600,
      quantity: 10,
      blendMode: 'ADD'
    });

    this.time.delayedCall(600, () => {
      particles.destroy();
    });
  }

  startTimer(): void {
    // Réinitialiser le temps écoulé et définir l'heure de début
    this.elapsedTime = 0;
    this.startTime = this.time.now;

    // Émettre la valeur initiale du minuteur
    this.events.emit('timerUpdated', 0);

    this.timerEvent = this.time.addEvent({
      delay: 1000, // Mettre à jour chaque seconde pour un affichage plus propre
      callback: this.updateTimer,
      callbackScope: this,
      loop: true
    });
  }

  updateTimer(): void {
    if (!this.gameOver) {
      this.elapsedTime++;
      this.events.emit('timerUpdated', this.elapsedTime);
    }
  }

  onGameComplete(): void {
    this.gameOver = true;

    // Arrêter le minuteur
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }

    // Calculer le score basé sur le temps et les coups
    const baseScore = 100;
    const timeBonus = Math.max(0, 60 - this.elapsedTime) * 2;
    const movePenalty = Math.max(0, this.moves - this.totalPairs) * 5;
    const finalScore = Math.max(10, baseScore + timeBonus - movePenalty);

    // Calculer les pièces gagnées
    const coinsEarned = GameDataManager.calculateMemoryMathCoins(finalScore, this.elapsedTime, this.moves);
    GameDataManager.addCoins(coinsEarned);

    // Émettre l'événement de fin de partie
    this.events.emit('gameComplete', {
      score: finalScore,
      time: this.elapsedTime,
      moves: this.moves,
      coins: coinsEarned
    });
  }

  restartGame(): void {
    // Arrêter la musique de fond
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Arrêter la scène d'interface utilisateur
    this.scene.stop("MemoryMathUIScene");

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
    this.scene.stop("MemoryMathUIScene");

    // Retourner à la sélection
    this.scene.start("SelectionScene");
  }

  update(): void {
    // Boucle de jeu si nécessaire
  }
}
