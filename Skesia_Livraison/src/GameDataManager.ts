/**
 * GameDataManager - Gestion Centralisée des Données du Jeu
 * Gère les pièces, les achats, les objets équipés et les bonus (power-ups).
 */

import { UserManager } from "./UserManager";

export interface GameStats {
  totalCoinsEarned: number;
  gamesPlayed: number;
  highScoreQuiz: number;
  highScoreMathRunner: number;
  highScoreFlappy: number;
  highScoreDart: number;
  highScoreMemory: number;
  totalCorrectAnswers: number;
}

export interface PowerUpState {
  extraLife: boolean;
  doubleCoins: boolean;
  coinMagnet: boolean;
  shield: boolean;
  timeBonus: boolean;
}

class GameDataManagerClass {
  private static instance: GameDataManagerClass;

  // Clés de stockage (préfixes)
  private readonly COINS_KEY = 'coins';
  private readonly PURCHASES_KEY = 'purchases';
  private readonly EQUIPPED_SKIN_KEY = 'equippedSkin';
  private readonly ACTIVE_POWERUPS_KEY = 'activePowerups';
  private readonly STATS_KEY = 'stats';

  private constructor() { }

  static getInstance(): GameDataManagerClass {
    if (!GameDataManagerClass.instance) {
      GameDataManagerClass.instance = new GameDataManagerClass();
    }
    return GameDataManagerClass.instance;
  }

  /**
   * Utilitaire pour obtenir une clé de stockage spécifique à l'utilisateur
   */
  private getKey(baseKey: string): string {
    const user = UserManager.getCurrentUser();
    if (user) {
      return `fyx_user_${user.id}_${baseKey}`;
    }
    // Fallback en cas d'absence d'utilisateur (ou migration) - bien que la connexion soit requise
    return `fyx_${baseKey}`;
  }

  // ==================== PIECES (COINS) ====================

  getCoins(): number {
    return parseInt(localStorage.getItem(this.getKey(this.COINS_KEY)) || '0');
  }

  setCoins(amount: number): void {
    localStorage.setItem(this.getKey(this.COINS_KEY), Math.max(0, Math.floor(amount)).toString());
  }

  addCoins(amount: number): number {
    const currentCoins = this.getCoins();
    const newTotal = currentCoins + amount;
    this.setCoins(newTotal);

    // Mise à jour des statistiques
    const stats = this.getStats();
    stats.totalCoinsEarned += amount;
    this.setStats(stats);

    console.log(`💰 Ajout de ${amount} pièces. Total : ${newTotal}`);
    return newTotal;
  }

  spendCoins(amount: number): boolean {
    const currentCoins = this.getCoins();
    if (currentCoins >= amount) {
      this.setCoins(currentCoins - amount);
      return true;
    }
    return false;
  }

  // ==================== ACHATS (PURCHASES) ====================

  getPurchases(): string[] {
    return JSON.parse(localStorage.getItem(this.getKey(this.PURCHASES_KEY)) || '[]');
  }

  hasPurchased(itemId: string): boolean {
    return this.getPurchases().includes(itemId);
  }

  addPurchase(itemId: string): void {
    const purchases = this.getPurchases();
    if (!purchases.includes(itemId)) {
      purchases.push(itemId);
      localStorage.setItem(this.getKey(this.PURCHASES_KEY), JSON.stringify(purchases));
    }
  }

  // ==================== SKIN EQUIPE ====================

  getEquippedSkin(): string {
    return localStorage.getItem(this.getKey(this.EQUIPPED_SKIN_KEY)) || 'default';
  }

  setEquippedSkin(skinId: string): void {
    // Ne peut équiper que les skins achetés ou le skin par défaut
    if (skinId === 'default' || this.hasPurchased(skinId)) {
      localStorage.setItem(this.getKey(this.EQUIPPED_SKIN_KEY), skinId);
    }
  }

  // ==================== BONUS (POWER-UPS) ====================

  getActivePowerups(): string[] {
    return JSON.parse(localStorage.getItem(this.getKey(this.ACTIVE_POWERUPS_KEY)) || '[]');
  }

  activatePowerup(powerupId: string): void {
    const powerups = this.getActivePowerups();
    if (!powerups.includes(powerupId)) {
      powerups.push(powerupId);
      localStorage.setItem(this.getKey(this.ACTIVE_POWERUPS_KEY), JSON.stringify(powerups));
    }
  }

  consumePowerup(powerupId: string): boolean {
    const powerups = this.getActivePowerups();
    const index = powerups.indexOf(powerupId);
    if (index > -1) {
      powerups.splice(index, 1);
      localStorage.setItem(this.getKey(this.ACTIVE_POWERUPS_KEY), JSON.stringify(powerups));
      return true;
    }
    return false;
  }

  hasPowerup(powerupId: string): boolean {
    return this.getActivePowerups().includes(powerupId);
  }

  clearAllPowerups(): void {
    localStorage.setItem(this.getKey(this.ACTIVE_POWERUPS_KEY), '[]');
  }

  // ==================== STATISTIQUES ====================

  getStats(): GameStats {
    const defaultStats: GameStats = {
      totalCoinsEarned: 0,
      gamesPlayed: 0,
      highScoreQuiz: 0,
      highScoreMathRunner: 0,
      highScoreFlappy: 0,
      highScoreDart: 0,
      highScoreMemory: 0,
      totalCorrectAnswers: 0
    };

    try {
      const stored = localStorage.getItem(this.getKey(this.STATS_KEY));
      if (stored) {
        return { ...defaultStats, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.error('Erreur lors du chargement des stats :', e);
    }

    return defaultStats;
  }

  setStats(stats: GameStats): void {
    localStorage.setItem(this.getKey(this.STATS_KEY), JSON.stringify(stats));
  }

  /**
   * Récupère le classement depuis l'API Vercel KV
   */
  async getLeaderboard(game: 'quiz' | 'mathrunner' | 'flappy' | 'dart' | 'memory'): Promise<{ username: string; score: number }[]> {
    try {
      const response = await fetch(`/api/leaderboard?game=${game}`);
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.warn("Erreur leaderboard API, fallback local...");
    }

    // Fallback: retourne vide ou un cache local si besoin
    return [];
  }

  /**
   * Sauvegarde le score localement ET l'envoie au cloud
   */
  updateHighScore(game: 'quiz' | 'mathrunner' | 'flappy' | 'dart' | 'memory', score: number): boolean {
    const stats = this.getStats();
    let isNewHighScore = false;

    switch (game) {
      case 'quiz':
        if (score > stats.highScoreQuiz) {
          stats.highScoreQuiz = score;
          isNewHighScore = true;
        }
        break;
      case 'mathrunner':
        if (score > stats.highScoreMathRunner) {
          stats.highScoreMathRunner = score;
          isNewHighScore = true;
        }
        break;
      case 'flappy':
        if (score > stats.highScoreFlappy) {
          stats.highScoreFlappy = score;
          isNewHighScore = true;
        }
        break;
      case 'dart':
        if (score > stats.highScoreDart) {
          stats.highScoreDart = score;
          isNewHighScore = true;
        }
        break;
      case 'memory':
        if (score > stats.highScoreMemory) {
          stats.highScoreMemory = score;
          isNewHighScore = true;
        }
        break;
    }

    if (isNewHighScore) {
      this.setStats(stats);
    }

    // On synchronise TOUJOURS le meilleur score vers le cloud
    // (Le serveur Redis gère le 'GT' - Greater Than - donc pas de risque d'écraser avec un score plus bas)
    // Cela permet de peupler la base de données avec les records locaux existants.
    let scoreToSend = score;
    switch (game) {
      case 'quiz': scoreToSend = stats.highScoreQuiz; break;
      case 'mathrunner': scoreToSend = stats.highScoreMathRunner; break;
      case 'flappy': scoreToSend = stats.highScoreFlappy; break;
      case 'dart': scoreToSend = stats.highScoreDart; break;
      case 'memory': scoreToSend = stats.highScoreMemory; break;
    }
    this.syncScoreToCloud(game, scoreToSend);

    return isNewHighScore;
  }

  async syncScoreToCloud(game: string, score: number) {
    const user = UserManager.getCurrentUser();
    if (!user) return;

    try {
      await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game,
          username: user.username,
          score
        })
      });
      console.log(`☁️ Score synchronisé : ${score} pour ${user.username}`);
    } catch (e) {
      console.error("Erreur sync cloud", e);
    }
  }

  /**
   * Synchronise tous les scores locaux existants vers le cloud.
   * Utile pour la migration ou l'initialisation.
   */
  async syncAllLocalScoresToCloud() {
    const stats = this.getStats();
    const games = ['quiz', 'mathrunner', 'flappy', 'dart', 'memory'];

    for (const game of games) {
      let score = 0;
      switch (game) {
        case 'quiz': score = stats.highScoreQuiz; break;
        case 'mathrunner': score = stats.highScoreMathRunner; break;
        case 'flappy': score = stats.highScoreFlappy; break;
        case 'dart': score = stats.highScoreDart; break;
        case 'memory': score = stats.highScoreMemory; break;
      }

      if (score > 0) {
        await this.syncScoreToCloud(game, score);
      }
    }
  }

  incrementGamesPlayed(): void {
    const stats = this.getStats();
    stats.gamesPlayed++;
    this.setStats(stats);
  }

  addCorrectAnswers(count: number): void {
    const stats = this.getStats();
    stats.totalCorrectAnswers += count;
    this.setStats(stats);
  }

  // ==================== CALCUL DES PIECES ====================

  /**
   * Calcul des pièces gagnées pour le Quiz Éclair
   * Base : 5 pièces par réponse correcte
   * Bonus : Bonus de vitesse (plus rapide = plus de pièces)
   * Bonus : Bonus de série
   * Bonus : Jeu parfait = x2
   */
  calculateQuizCoins(correctAnswers: number, totalQuestions: number, averageResponseTime: number): number {
    let coins = 0;

    // Base : 5 pièces par réponse correcte
    coins += correctAnswers * 5;

    // Bonus de vitesse : jusqu'à 3 pièces supplémentaires par question si rapide (< 3 secondes)
    const speedBonus = Math.max(0, (3 - averageResponseTime)) * correctAnswers;
    coins += Math.floor(speedBonus);

    // Bonus jeu parfait : coins doublés si tout est correct
    if (correctAnswers === totalQuestions) {
      coins *= 2;
    }
    // Bonus bonne performance : +50% coins si >= 80% de bonnes réponses
    else if (correctAnswers / totalQuestions >= 0.8) {
      coins = Math.floor(coins * 1.5);
    }

    // Appliquer le power-up double pièces si actif
    if (this.hasPowerup('double_coins')) {
      coins *= 2;
      this.consumePowerup('double_coins');
    }

    return Math.floor(coins);
  }

  /**
   * Calcul des pièces gagnées pour Math Runner
   * Base : 1 pièce par 50m de distance
   * Bonus : Pièces collectées en jeu
   * Bonus : Multiplicateur de niveau atteint
   * Bonus : Les réponses correctes rapportent des pièces
   */
  calculateMathRunnerCoins(distance: number, coinsCollected: number, levelReached: number, correctAnswers: number): number {
    let coins = 0;

    // Bonus de distance : 1 pièce tous les 50m
    coins += Math.floor(distance / 50);

    // Pièces collectées en jeu
    coins += coinsCollected;

    // Bonus réponse correcte : 3 pièces par bonne réponse
    coins += correctAnswers * 3;

    // Multiplicateur de niveau : 10% de bonus par niveau au-dessus du niveau 1
    const levelMultiplier = 1 + (levelReached - 1) * 0.1;
    coins = Math.floor(coins * levelMultiplier);

    // Appliquer le power-up double pièces
    if (this.hasPowerup('double_coins')) {
      coins *= 2;
      this.consumePowerup('double_coins');
    }

    return Math.floor(coins);
  }

  /**
   * Calcul des pièces gagnées pour Flappy Math Fox
   * Base : 10 pièces par réponse correcte (jeu difficile)
   * Bonus : Multiplicateur de score
   */
  calculateFlappyCoins(score: number): number {
    let coins = 0;

    // Base : 10 pièces par point (chaque réponse correcte = 1 point)
    coins = score * 10;

    // Bonus de série pour les scores élevés
    if (score >= 10) {
      coins += 20; // Bonus pour 10
    }
    if (score >= 20) {
      coins += 50; // Bonus pour 20
    }
    if (score >= 30) {
      coins += 100; // Bonus pour 30
    }

    // Appliquer le power-up double pièces
    if (this.hasPowerup('double_coins')) {
      coins *= 2;
      this.consumePowerup('double_coins');
    }

    return Math.floor(coins);
  }

  /**
   * Calcul des pièces gagnées pour Dart Math
   * Base : Pièces basées sur le score
   * Bonus : Vies restantes
   * Bonus : Manches complétées
   */
  calculateDartMathCoins(score: number, roundsCompleted: number, livesRemaining: number): number {
    let coins = 0;

    // Base : 1 pièce par point de score/2
    coins = Math.floor(score / 2);

    // Bonus manches complétées
    coins += roundsCompleted * 3;

    // Bonus vies restantes
    coins += livesRemaining * 10;

    // Bonus jeu parfait (toutes manches, toutes vies)
    if (roundsCompleted >= 10 && livesRemaining === 3) {
      coins += 50;
    }

    // Appliquer le power-up double pièces
    if (this.hasPowerup('double_coins')) {
      coins *= 2;
      this.consumePowerup('double_coins');
    }

    return Math.floor(coins);
  }

  /**
   * Calcul des pièces gagnées pour Memory Math
   * Base : Pièces basées sur le score
   * Bonus : Vitesse
   * Bonus : Efficacité (nombre de coups)
   */
  calculateMemoryMathCoins(score: number, timeSeconds: number, moves: number): number {
    let coins = 0;

    // Base : 1 pièce par point de score
    coins = score;

    // Bonus de vitesse
    if (timeSeconds <= 30) {
      coins += 50; // Super rapide
    } else if (timeSeconds <= 60) {
      coins += 30; // Rapide
    } else if (timeSeconds <= 90) {
      coins += 15; // Bon temps
    }

    // Bonus efficacité (Mémoire) : Moins de coups = plus de pièces
    if (moves <= 8) {
      coins += 40; // Mémoire parfaite
    } else if (moves <= 12) {
      coins += 20; // Excellente mémoire
    } else if (moves <= 16) {
      coins += 10; // Bonne mémoire
    }

    // Appliquer le power-up double pièces
    if (this.hasPowerup('double_coins')) {
      coins *= 2;
      this.consumePowerup('double_coins');
    }

    return Math.floor(coins);
  }

  // ==================== EFFETS DE SKIN ====================

  /**
   * Récupère le préfixe d'animation basé sur le skin équipé
   * Retourne le préfixe à utiliser pour les animations (ex: 'fyx_golden' -> 'fyx_golden_idle_anim')
   */
  getSkinAnimationPrefix(): string {
    const skin = this.getEquippedSkin();

    const skinPrefixes: { [key: string]: string } = {
      'default': 'fyx',
      'fyx_golden': 'fyx_golden',
      'fyx_ice': 'fyx_ice',
      'fyx_fire': 'fyx_fire',
      'fyx_rainbow': 'fyx_rainbow',
      'fyx_space': 'fyx_space'
    };

    return skinPrefixes[skin] || 'fyx';
  }

  /**
   * Récupère la clé d'animation "idle" (repos) pour le skin actuel
   */
  getSkinIdleAnimKey(): string {
    return `${this.getSkinAnimationPrefix()}_idle_anim`;
  }

  /**
   * Récupère la clé d'animation "run" (course) pour le skin actuel
   */
  getSkinRunAnimKey(): string {
    return `${this.getSkinAnimationPrefix()}_run_anim`;
  }

  /**
   * Récupère la clé d'animation "fly" (vol) pour le skin actuel (Flappy Fox)
   */
  getSkinFlyAnimKey(): string {
    return `${this.getSkinAnimationPrefix()}_fly_anim`;
  }

  /**
   * Récupère la texture initiale pour le skin actuel
   */
  getSkinInitialTexture(): string {
    return `${this.getSkinAnimationPrefix()}_idle_frame1`;
  }

  /**
   * Récupère la texture de vol initiale pour le skin actuel
   */
  getSkinFlyInitialTexture(): string {
    return `${this.getSkinAnimationPrefix()}_fly_frame1`;
  }

  /**
   * Récupère la couleur de teinte (tint) pour le skin équipé
   * Retourne null pour le skin par défaut
   */
  getSkinTint(): number | null {
    // Plus de teinte nécessaire car nous avons de vrais assets pour les skins
    return null;
  }

  /**
   * Vérifie si le skin a un effet spécial
   */
  hasSkinSpecialEffect(): boolean {
    const skin = this.getEquippedSkin();
    return skin === 'fyx_rainbow' || skin === 'fyx_space';
  }

  /**
   * Récupère l'URL de prévisualisation du skin pour l'affichage en boutique
   */
  getSkinPreviewUrl(skinId: string): string {
    const previews: { [key: string]: string } = {
      'fyx_golden': 'https://cdn-game-mcp.gambo.ai/9cfbfbc4-b8fa-4213-8484-e8dca62141a6/animations/fyx_golden_idle_R/frame_1.png',
      'fyx_ice': 'https://cdn-game-mcp.gambo.ai/943138f1-a227-4925-9370-01083f6b66d2/animations/fyx_ice_idle_R/frame_1.png',
      'fyx_fire': 'https://cdn-game-mcp.gambo.ai/4fd00da8-eb1a-451a-bd03-870d9a9ad9cd/animations/fyx_fire_idle_R/frame_1.png',
      'fyx_rainbow': 'https://cdn-game-mcp.gambo.ai/5b44c706-e57f-4929-a200-bf300cacca4a/animations/fyx_rainbow_idle_R/frame_1.png',
      'fyx_space': 'https://cdn-game-mcp.gambo.ai/f58379c3-8f39-4722-babd-0403fd662f5b/animations/fyx_space_idle_R/frame_1.png'
    };

    return previews[skinId] || 'https://cdn-game-mcp.gambo.ai/52f60e30-a5af-4402-b0d1-6b663713d65f/animations/skesia_new_idle_R/frame_1.png';
  }
}

// Export de l'instance Singleton
export const GameDataManager = GameDataManagerClass.getInstance();

// Debug : Ajout de 5000 pièces pour les tests (à retirer en prod)
// Note : Fonctionne uniquement si l'utilisateur est connecté
if (UserManager.isLoggedIn() && GameDataManager.getCoins() < 2000) {
  GameDataManager.addCoins(5000);
  console.log('🎁 DEBUG : Ajout de 5000 pièces pour tests !');
}
