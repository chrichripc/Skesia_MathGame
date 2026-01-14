import Phaser from 'phaser';
import { MurMath } from './MurMath';

export class PaireMurMath {
  scene: Phaser.Scene;
  topWall: MurMath;
  bottomWall: MurMath;
  answerText: Phaser.GameObjects.Text;
  answer: number;
  isCorrect: boolean;
  pairId: string;
  hasBeenPassed: boolean = false;
  
  // Gap closing properties
  isClosing: boolean = false;
  isClosed: boolean = false;
  originalGapHeight: number = 180;
  originalTopY: number;
  originalBottomY: number;
  closingSpeed: number = 300; // pixels per second
  
  constructor(scene: Phaser.Scene, x: number, answer: number, isCorrect: boolean, pairId: string) {
    this.scene = scene;
    this.answer = answer;
    this.isCorrect = isCorrect;
    this.pairId = pairId;
    
    // Screen dimensions for positioning
    const screenHeight = 1152; // Portrait mode height
    const gapHeight = 180; // Gap size for fox to pass through
    const wallHeight = 400; // Height of each wall segment
    
    // Calculate positions for top and bottom walls with gap in center
    const gapCenterY = screenHeight / 2;
    const topWallY = gapCenterY - (gapHeight / 2) - wallHeight;
    const bottomWallY = gapCenterY + (gapHeight / 2);
    
    // Save original positions for gap closing animation
    this.originalTopY = topWallY;
    this.originalBottomY = bottomWallY;
    
    // Create the walls
    this.topWall = new MurMath(scene, x, topWallY, 'top', pairId);
    this.bottomWall = new MurMath(scene, x, bottomWallY, 'bottom', pairId);
    
    // Create answer text in the gap center
    this.createAnswerText(x + 40, gapCenterY); // x + 40 to center in wall width
    
    console.log(`PaireMurMath created: ${pairId}, answer: ${answer}, correct: ${isCorrect}, x: ${x}`);
  }
  
  createAnswerText(x: number, y: number): void {
    this.answerText = this.scene.add.text(x, y, this.answer.toString(), {
      fontSize: '36px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4,
      fontFamily: 'SupercellMagic'
    });
    
    this.answerText.setOrigin(0.5, 0.5);
    this.answerText.setDepth(100); // Higher depth to appear over walls
    
    console.log(`Answer text "${this.answer}" created at (${x}, ${y})`);
  }
  
  moveLeft(speed: number): void {
    // Move both walls
    this.topWall.moveLeft(speed);
    this.bottomWall.moveLeft(speed);
    
    // Move answer text
    this.answerText.x -= speed;
  }
  
  // Start closing this gap (for wrong answers)
  closeGap(): void {
    if (!this.isCorrect && !this.isClosing && !this.isClosed) {
      console.log(`Closing gap for wrong answer: ${this.answer}`);
      this.isClosing = true;
      
      // Hide the answer text since this gap is closing
      this.answerText.setVisible(false);
    }
  }
  
  // Update gap closing animation
  updateClosing(delta: number): void {
    if (!this.isClosing || this.isClosed) return;
    
    const moveDistance = (this.closingSpeed * delta) / 1000;
    
    // Move top wall down and bottom wall up
    this.topWall.y += moveDistance;
    this.bottomWall.y -= moveDistance;
    
    // Check if gap is fully closed
    const currentGapHeight = this.bottomWall.y - (this.topWall.y + 400);
    if (currentGapHeight <= 0) {
      // Gap is fully closed
      this.isClosed = true;
      this.isClosing = false;
      
      // Ensure walls are touching
      this.bottomWall.y = this.topWall.y + 400;
      
      console.log(`Gap fully closed for answer: ${this.answer}`);
    }
  }
  
  isOffScreen(): boolean {
    return this.topWall.isOffScreen();
  }
  
  // Check if fox position is in the gap (for collision detection)
  isInGap(foxX: number, foxY: number, foxWidth: number, foxHeight: number): boolean {
    // If gap is closed, fox cannot be in gap
    if (this.isClosed) {
      return false;
    }
    
    const wallX = this.topWall.x;
    const wallWidth = 80;
    
    // Check if fox is horizontally aligned with the gap
    if (foxX + foxWidth < wallX || foxX > wallX + wallWidth) {
      return false;
    }
    
    // Check if fox is vertically in the gap area (current positions, not original)
    const gapTopY = this.topWall.y + 400; // Bottom of top wall
    const gapBottomY = this.bottomWall.y; // Top of bottom wall
    
    // If gap is closing and there's no space, fox cannot be in gap
    if (gapBottomY <= gapTopY) {
      return false;
    }
    
    return (foxY >= gapTopY && foxY + foxHeight <= gapBottomY);
  }
  
  // Get walls for collision detection
  getWalls(): MurMath[] {
    return [this.topWall, this.bottomWall];
  }
  
  destroy(): void {
    console.log(`Destroying PaireMurMath ${this.pairId}`);
    
    // Destroy walls
    this.topWall.destroy();
    this.bottomWall.destroy();
    
    // Destroy answer text
    this.answerText.destroy();
  }
}