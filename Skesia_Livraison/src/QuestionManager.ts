
import { GameDataManager } from './GameDataManager';

export interface Question {
  id: string;
  text: string;
  answer: number;
  wrongChoices: number[];
  difficulty: number;
}

/**
 * QuestionManager - Gestionnaire de Questions
 * Singleton responsable de la récupération, du stockage et de la distribution des questions.
 * Gère le mode (MathRunner, Quiz, etc.) et le mécanisme de fallback.
 */
export class QuestionManager {
  private static instance: QuestionManager;
  private questionPool: Question[] = [];
  private isFetching: boolean = false;
  private mode: string = "mathrunner";
  private category: string = "mix";
  private format: string = "normal";

  // Clé API Gemini (stockée en variable d'environnement en production)
  private readonly API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';
  private readonly API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${this.API_KEY}`;

  private constructor() { }

  /**
   * Retourne l'instance unique du Manager (Pattern Singleton)
   */
  static getInstance(): QuestionManager {
    if (!QuestionManager.instance) {
      QuestionManager.instance = new QuestionManager();
    }
    return QuestionManager.instance;
  }

  async init() {
    if (this.questionPool.length === 0) {
      await this.fetchQuestions();
    }
  }

  /**
   * Récupère une question du pool.
   * Si le pool est bas, lance une récupération en arrière-plan.
   * Si le pool est vide, génère une question de secours.
   */
  getQuestion(): Question {
    if (this.questionPool.length < 5 && !this.isFetching) {
      this.fetchQuestions(); // Remplissage en arrière-plan
    }

    if (this.questionPool.length > 0) {
      return this.questionPool.shift()!;
    }

    // Fallback si pool vide ou erreur API
    return this.generateFallbackQuestion();
  }

  /**
   * Définit le mode de jeu actuel et adapte les paramètres de génération
   */
  public setMode(mode: string) {
    this.mode = mode;

    const params = this.getParamsForMode(mode);
    this.category = params.category;
    this.format = params.format;

    // Optionnel mais recommandé : vider le pool quand on change de mode
    this.questionPool.length = 0;

    console.log("[QM] Mode défini :", this.mode, this.category, this.format);
  }

  private getParamsForMode(mode: string) {
    switch (mode) {
      case "MathrunnerScene":
      case "mathrunner":
        return { category: "mix", format: "normal" };

      case "QuizScene":
      case "quiz":
        return { category: "mix", format: "normal" };

      case "DarthMathScene":
      case "darts":
        return { category: "arith", format: "normal" };

      case "FlappyGameScene":
      case "flappy":
        return { category: "arith", format: "short" }; 

      case "MemoryMathScene":
      case "memory":
        return { category: "arith", format: "short" };

      default:
        return { category: "mix", format: "normal" };
    }
  }


  private async fetchQuestions() {
    if (this.isFetching) return;
    this.isFetching = true;
    console.log("🤖 Récupération de nouvelles questions depuis le serveur Gemini...");


    try {
      const response = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count: 10,
          difficulty: 2,
          mode: this.mode,
          category: this.category,
          format: this.format
        })
      });

     if (!response.ok) {
  const errText = await response.text();
  throw new Error(`LLM server error ${response.status}: ${errText}`);
}


      const data = await response.json();
      const newQuestions = data.questions || [];

      const validatedQuestions = newQuestions
        .filter((q: any) => q.text && typeof q.answer === "number" && Array.isArray(q.wrongChoices))
        .map((q: any) => ({
          ...q,
          id: Math.random().toString(36).substr(2, 9)
        }));

      this.questionPool.push(...validatedQuestions);
      console.log(`✅ ${validatedQuestions.length} questions chargées depuis le serveur.`);
    } catch (error) {
      console.error("❌ Erreur récupération questions (fallback utilisé) :", error);
    } finally {
      this.isFetching = false;
    }
  }


  /**
   * Génère une question mathématique simple localement (Secours)
   */
  private generateFallbackQuestion(): Question {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    const answer = num1 + num2;
    return {
      id: 'fallback_' + Date.now(),
      text: `${num1} + ${num2} = ?`,
      answer: answer,
      wrongChoices: [answer + 1, answer - 1, answer + 2],
      difficulty: 1
    };
  }
}
