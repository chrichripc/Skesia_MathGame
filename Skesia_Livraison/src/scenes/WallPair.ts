import Phaser from 'phaser';
import * as utils from '../utils';

export class WallPair {
  scene: Phaser.Scene;
  topWall: Phaser.Physics.Arcade.Sprite;
  bottomWall: Phaser.Physics.Arcade.Sprite;
  answerText: Phaser.GameObjects.Text;
  answer: number;
  isCorrect: boolean;
  x: number;
  gapY: number;
  gapHeight: number;
  hasBeenPassed: boolean = false;

  constructor(scene: Phaser.Scene, x: number, answer: number, isCorrect: boolean) {
    this.scene = scene;
    this.x = x;
    this.answer = answer;
    this.isCorrect = isCorrect;
    
    // Gap configuration
    const gameHeight = 768; // Fixed game height
    this.gapHeight = 180; // Size of the gap for the fox to pass through
    this.gapY = Phaser.Math.Between(150, gameHeight - 150); // Random gap position
    
    this.createWalls();
    this.createAnswerText();
  }

  createWalls(): void {
    const wallWidth = 80;
    const gameHeight = 768;
    
    // Top wall - from top of screen to gap start
    const topWallHeight = this.gapY - this.gapHeight / 2;
    this.topWall = this.scene.add.sprite(this.x, 0, 'math_wall_base') as Phaser.Physics.Arcade.Sprite;
    this.scene.physics.add.existing(this.topWall, true); // Static body
    
    // Set top wall size and position
    utils.initScale(this.topWall, { x: 0.5, y: 0 }, wallWidth, topWallHeight);
    this.topWall.y = 0;
    
    // Bottom wall - from gap end to bottom of screen
    const bottomWallHeight = gameHeight - (this.gapY + this.gapHeight / 2);
    this.bottomWall = this.scene.add.sprite(this.x, 0, 'math_wall_base') as Phaser.Physics.Arcade.Sprite;
    this.scene.physics.add.existing(this.bottomWall, true); // Static body
    
    // Set bottom wall size and position
    utils.initScale(this.bottomWall, { x: 0.5, y: 0 }, wallWidth, bottomWallHeight);
    this.bottomWall.y = gameHeight - bottomWallHeight;
    
    // Set wall colors
    const wallColor = this.isCorrect ? 0x90EE90 : 0xFFB6C1; // Green for correct, pink for wrong
    this.topWall.setTint(wallColor);
    this.bottomWall.setTint(wallColor);
    
    console.log(`Wall pair created at ${this.x}: gap at ${this.gapY}, answer: ${this.answer}, correct: ${this.isCorrect}`);
  }

  createAnswerText(): void {
    // Place text in the center of the gap
    this.answerText = this.scene.add.text(this.x, this.gapY, this.answer.toString(), {
      fontFamily: 'SupercellMagic',
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 3
    });
    
    this.answerText.setOrigin(0.5, 0.5);
    this.answerText.setDepth(100);
  }

  moveLeft(speed: number): void {
    // Move walls
    this.topWall.x -= speed;
    this.bottomWall.x -= speed;
    
    // Move text
    this.answerText.x -= speed;
    
    // Update x position for reference
    this.x -= speed;
  }

  isOffScreen(gameWidth: number): boolean {
    return this.x < -100;
  }

  checkCollision(fox: Phaser.Physics.Arcade.Sprite): boolean {
    // Check collision with top or bottom wall
    return this.scene.physics.overlap(fox, this.topWall) || 
           this.scene.physics.overlap(fox, this.bottomWall);
  }

  checkPassage(fox: Phaser.Physics.Arcade.Sprite): boolean {
    // Check if fox is passing through the gap
    if (this.hasBeenPassed) return false;
    
    const foxLeft = fox.x - fox.displayWidth / 2;
    const foxRight = fox.x + fox.displayWidth / 2;
    const wallLeft = this.x - 40; // Half wall width
    const wallRight = this.x + 40; // Half wall width
    
    // Fox is in the gap horizontally and vertically
    const inGapHorizontally = foxRight > wallLeft && foxLeft < wallRight;
    const inGapVertically = fox.y > (this.gapY - this.gapHeight / 2) && 
                           fox.y < (this.gapY + this.gapHeight / 2);
    
    if (inGapHorizontally && inGapVertically) {
      this.hasBeenPassed = true;
      return true;
    }
    
    return false;
  }

  makePassable(): void {
    // Visual feedback for correct answer
    this.topWall.setTint(0x00FF00); // Bright green
    this.bottomWall.setTint(0x00FF00);
    this.answerText.setStyle({ color: '#00FF00' });
    
    // Add sparkle effect
    this.addSparkleEffect();
  }

  addSparkleEffect(): void {
    // Create sparkle particles in the gap
    const particles = this.scene.add.particles(this.x, this.gapY, 'cloud_decoration', {
      scale: { start: 0.1, end: 0 },
      speed: { min: 30, max: 60 },
      lifespan: 800,
      quantity: 2,
      tint: 0xFFD700 // Golden sparkles
    });
    
    // Remove particles after effect
    this.scene.time.delayedCall(1500, () => {
      if (particles && particles.scene) {
        particles.destroy();
      }
    });
  }

  destroy(): void {
    // Clean up all elements
    if (this.topWall) this.topWall.destroy();
    if (this.bottomWall) this.bottomWall.destroy();
    if (this.answerText) this.answerText.destroy();
  }
}