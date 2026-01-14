export class LevelManager {
  public static readonly LEVEL_ORDER: string[] = [
    "MenuScene",
    "SelectionScene", 
    "MathRunnerScene",
    "QuizScene"
  ];

  public static getNextLevel(currentLevelKey: string): string | null {
    const currentIndex = this.LEVEL_ORDER.indexOf(currentLevelKey);
    if (currentIndex === -1 || currentIndex === this.LEVEL_ORDER.length - 1) {
      return null;
    }
    return this.LEVEL_ORDER[currentIndex + 1];
  }

  public static isLastLevel(currentLevelKey: string): boolean {
    const currentIndex = this.LEVEL_ORDER.indexOf(currentLevelKey);
    return currentIndex === this.LEVEL_ORDER.length - 1;
  }

  public static getFirstLevel(): string {
    return this.LEVEL_ORDER[0];
  }
}