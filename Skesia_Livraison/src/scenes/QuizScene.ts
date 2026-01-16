import Phaser from 'phaser';
import * as utils from '../utils';
import * as gameConfig from '../gameConfig.json';
import { GameDataManager } from '../GameDataManager';
import { QuestionManager } from '../QuestionManager';
import { UserManager } from '../UserManager';
import type { GameEndData } from './GameEndScene';
import { LeaderboardService } from "../LeaderBoardService.ts";


interface QuizQuestion {
  question: string;
  answer: number;
  choices: number[];
  correctIndex: number;
}

/**
 * QuizScene - Scène du Quiz Éclair
 * Jeu de rapidité où le joueur doit répondre correctement le plus vite possible.
 */
export class QuizScene extends Phaser.Scene {
  // État du jeu
  currentQuestionIndex: number = 0;
  score: number = 0;
  correctAnswers: number = 0;
  questions: QuizQuestion[] = [];
  questionStartTime: number = 0;
  timeLeft: number = 0;
  gameOver: boolean = false;
  totalResponseTime: number = 0;
  coinsEarned: number = 0;

  // Éléments UI
  uiContainer!: Phaser.GameObjects.DOMElement;

  // Timer
  questionTimer?: Phaser.Time.TimerEvent;

  // Audio
  backgroundMusic!: Phaser.Sound.BaseSound;
  victorySound!: Phaser.Sound.BaseSound;
  wrongSound!: Phaser.Sound.BaseSound;
  uiClickSound!: Phaser.Sound.BaseSound;

  constructor() {
    super({
      key: "QuizScene",
    });
  }

  create(): void {
    // Réinitialisation de l'état du jeu en premier
    this.resetGameState();

    // Initialisation des sons
    this.initializeSounds();

    // Génération de toutes les questions
    this.generateAllQuestions();

    // Création de l'interface utilisateur
    this.createUI();

    // Configuration des écouteurs d'événements UI
    this.setupUIEventListeners();

    // Lancement de la musique de fond
    this.playBackgroundMusic();

    // Affichage de la première question
    this.showCurrentQuestion();

    // Démarrage du timer question
    this.startQuestionTimer();
  }

  resetGameState(): void {
    this.currentQuestionIndex = 0;
    this.score = 0;
    this.correctAnswers = 0;
    this.questions = [];
    this.questionStartTime = 0;
    this.timeLeft = 0;
    this.gameOver = false;
    this.totalResponseTime = 0;
    this.coinsEarned = 0;

    // Nettoyage du timer existant
    if (this.questionTimer) {
      this.questionTimer.destroy();
      this.questionTimer = undefined;
    }
  }

  generateAllQuestions(): void {
    this.questions = [];

    for (let i = 0; i < gameConfig.totalQuestions.value; i++) {
      this.questions.push(this.generateMathQuestion());
    }
  }

  generateMathQuestion(): QuizQuestion {
    const q = QuestionManager.getInstance().getQuestion();

    // Conversion du format QuestionManager vers QuizScene
    // QuestionManager: { id, text, answer, wrongChoices, difficulty }
    // QuizScene: { question, answer, choices, correctIndex }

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

  createUI(): void {
    let uiHTML = `
      <div id="quiz-ui" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-[SupercellMagic] flex flex-col" style="background-image: url('https://cdn-game-mcp.gambo.ai/c159b5f4-66e3-4a3f-9a0d-be6eb8618aa9/images/skesia_background.png'); background-size: cover; background-position: center;">
        
        <!-- En-tête -->
        <div class="flex justify-between items-start p-4 pointer-events-none">
          <div class="game-3d-container-blue-500 px-4 py-2">
            <span class="text-white font-bold">Question <span id="question-counter">1</span>/${gameConfig.totalQuestions.value}</span>
          </div>
          <div class="game-3d-container-green-500 px-4 py-2">
            <span class="text-white font-bold">Score : <span id="score-display">0</span></span>
          </div>
        </div>

        <!-- Personnage Fyx -->
        <div class="flex justify-center mt-4">
          <img src="https://cdn-game-mcp.gambo.ai/52f60e30-a5af-4402-b0d1-6b663713d65f/animations/skesia_new_idle_R/frame_1.png" 
               alt="Fyx Fox" 
               class="w-20 h-20 object-contain"
               style="filter: drop-shadow(2px 2px 4px rgba(0,0,0,0.5));" />
        </div>

        <!-- Barre de temps -->
        <div class="px-8 mt-6">
          <div class="game-3d-container-slot-gray-700 p-1 relative">
            <div id="timer-fill" class="game-3d-container-progress-fill-yellow-500 h-6 transition-all duration-1000" style="width: 100%;">
              <span class="text-white font-bold text-sm flex items-center justify-center h-full">
                Temps : <span id="time-display">10</span>s
              </span>
            </div>
          </div>
        </div>

        <!-- Zone de Question -->
        <div class="flex-1 flex flex-col justify-center px-8 pointer-events-auto">
          
          <!-- Question -->
          <div class="game-3d-container-white p-6 mb-8 text-center">
            <h2 id="question-text" class="text-3xl font-bold text-gray-800">2 + 3 = ?</h2>
          </div>

          <!-- Choix de réponse -->
          <div class="space-y-4">
            <button id="choice-0" class="game-3d-container-clickable-blue-500 w-full py-4 text-white font-bold text-xl transition-transform hover:scale-105 active:scale-95">5</button>
            <button id="choice-1" class="game-3d-container-clickable-blue-500 w-full py-4 text-white font-bold text-xl transition-transform hover:scale-105 active:scale-95">6</button>
            <button id="choice-2" class="game-3d-container-clickable-blue-500 w-full py-4 text-white font-bold text-xl transition-transform hover:scale-105 active:scale-95">7</button>
          </div>

        </div>

      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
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

  showCurrentQuestion(): void {
    if (this.currentQuestionIndex >= this.questions.length) {
      this.endQuiz();
      return;
    }

    const question = this.questions[this.currentQuestionIndex];

    // Mise à jour du compteur de questions
    const questionCounter = document.getElementById('question-counter');
    if (questionCounter) {
      questionCounter.textContent = (this.currentQuestionIndex + 1).toString();
    }

    // Mise à jour du texte de la question
    const questionText = document.getElementById('question-text');
    if (questionText) {
      questionText.textContent = question.question;
    }

    // Mise à jour des boutons de choix
    for (let i = 0; i < 3; i++) {
      const choiceButton = document.getElementById(`choice-${i}`);
      if (choiceButton) {
        choiceButton.textContent = question.choices[i].toString();
        choiceButton.classList.remove('opacity-50', 'pointer-events-none');
      }
    }

    // Réinitialisation du timer
    this.timeLeft = gameConfig.quizTimeLimit.value;
    this.questionStartTime = this.time.now;
    this.updateTimer();
  }

  startQuestionTimer(): void {
    this.questionTimer = this.time.addEvent({
      delay: 100, // Mise à jour toutes les 100ms pour un timer fluide
      callback: this.updateTimer,
      callbackScope: this,
      loop: true
    });
  }

  updateTimer(): void {
    if (this.gameOver) return;

    const elapsed = (this.time.now - this.questionStartTime) / 1000;
    this.timeLeft = Math.max(0, gameConfig.quizTimeLimit.value - elapsed);

    const timeDisplay = document.getElementById('time-display');
    if (timeDisplay) {
      timeDisplay.textContent = Math.ceil(this.timeLeft).toString();
    }

    const timerFill = document.getElementById('timer-fill');
    if (timerFill) {
      const percentage = (this.timeLeft / gameConfig.quizTimeLimit.value) * 100;
      timerFill.style.width = `${percentage}%`;

      // Changement de couleur selon le temps restant
      if (percentage < 30) {
        timerFill.className = 'game-3d-container-progress-fill-red-500 h-6 transition-all duration-100';
      } else if (percentage < 60) {
        timerFill.className = 'game-3d-container-progress-fill-orange-500 h-6 transition-all duration-100';
      } else {
        timerFill.className = 'game-3d-container-progress-fill-yellow-500 h-6 transition-all duration-100';
      }
    }

    // Temps écoulé !
    if (this.timeLeft <= 0) {
      this.timeUp();
    }
  }

  timeUp(): void {
    this.wrongSound.play();
    this.nextQuestion();
  }

  answerQuestion(choiceIndex: number): void {
    if (this.gameOver) return;

    const question = this.questions[this.currentQuestionIndex];
    const isCorrect = choiceIndex === question.correctIndex;
    const responseTime = (this.time.now - this.questionStartTime) / 1000;

    // Calcul du temps de réponse total pour les pièces
    this.totalResponseTime += responseTime;

    // Désactivation de tous les boutons temporairement
    for (let i = 0; i < 3; i++) {
      const choiceButton = document.getElementById(`choice-${i}`);
      if (choiceButton) {
        choiceButton.classList.add('opacity-50', 'pointer-events-none');
      }
    }

    if (isCorrect) {
      this.correctAnswers++;
      // Score basé sur la vitesse : plus vite = plus de points
      const speedBonus = Math.max(0, gameConfig.quizTimeLimit.value - responseTime);
      this.score += Math.round(100 + speedBonus * 10);
      this.victorySound.play();
    } else {
      this.wrongSound.play();
    }

    this.updateUI();

    // Passage à la question suivante après un court délai
    this.time.delayedCall(1000, () => {
      this.nextQuestion();
    });
  }

  nextQuestion(): void {
    this.currentQuestionIndex++;

    if (this.currentQuestionIndex >= this.questions.length) {
      this.endQuiz();
    } else {
      this.showCurrentQuestion();
    }
  }

  updateUI(): void {
    const scoreDisplay = document.getElementById('score-display');
    if (scoreDisplay) {
      scoreDisplay.textContent = this.score.toString();
    }
  }

  endQuiz(): void {
    this.gameOver = true;

    if (this.questionTimer) {
      this.questionTimer.destroy();
    }

    // Affichage de la modale de résultats
    this.showResultsModal();
  }

  async showResultsModal(): Promise<void> {
    // Calcul des pièces gagnées
    const avgResponseTime = this.correctAnswers > 0
      ? this.totalResponseTime / this.correctAnswers
      : gameConfig.quizTimeLimit.value;
    this.coinsEarned = GameDataManager.calculateQuizCoins(
      this.correctAnswers,
      gameConfig.totalQuestions.value,
      avgResponseTime
    );

    // Ajout des pièces au total du joueur
    GameDataManager.addCoins(this.coinsEarned);

    // Mise à jour des stats
    GameDataManager.addCorrectAnswers(this.correctAnswers);
    GameDataManager.incrementGamesPlayed();
    GameDataManager.updateHighScore('quiz', this.score);

    const username = UserManager.getCurrentUser()?.username || "guest";

    await LeaderboardService.submitRun({
      username,
      mode: "quiz",
      score: this.score,
      correctAnswers: this.correctAnswers
    });
  
    // Arrêt de la musique de fond
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Nettoyage de l'UI
    const quizUI = document.getElementById('quiz-ui');
    if (quizUI) {
      quizUI.remove();
    }

    // Détermine si victoire (50%+ de bonnes réponses)
    const isVictory = this.correctAnswers >= gameConfig.totalQuestions.value / 2;

    // Lancement de la scène de fin de jeu unifiée
    const gameEndData: GameEndData = {
      gameName: 'Quiz Éclair',
      isVictory: isVictory,
      score: this.score,
      coinsEarned: this.coinsEarned,
      correctAnswers: this.correctAnswers,
      totalQuestions: gameConfig.totalQuestions.value,
      gameSceneKey: 'QuizScene'
    };

    this.scene.start('GameEndScene', gameEndData);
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

    this.uiClickSound = this.sound.add("ui_click", {
      volume: 0.3
    });
  }

  playBackgroundMusic(): void {
    if (this.backgroundMusic) {
      this.backgroundMusic.play();
    }
  }

  update(): void {
    // La logique de mise à jour du Quiz est gérée par des timers et événements
  }
}