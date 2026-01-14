import Phaser from 'phaser';
import * as utils from '../utils';

export class MathWall extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;
  
  // Wall properties
  answer: number;
  isCorrect: boolean;
  answerText?: Phaser.GameObjects.Text;
  
  // Visual properties
  originalColor: number;
  
  constructor(scene: Phaser.Scene, x: number, y: number, answer: number, isCorrect: boolean = false) {
    super(scene, x, y, "math_wall_base");

    // Set properties
    this.answer = answer;
    this.isCorrect = isCorrect;
    
    // Add to scene and physics
    scene.add.existing(this);
    scene.physics.add.existing(this, true); // Static body
    
    // Initialize wall
    this.initializeWall();
    
    // Create answer text
    this.createAnswerText();
  }

  initializeWall(): void {
    // Set appropriate scale and size
    this.setScale(2, 3); // More balanced proportions
    this.setOrigin(0.5, 0.5);
    
    // Set color based on whether it's correct or not
    if (this.isCorrect) {
      this.setTint(0x90EE90); // Light green for correct answer
      this.originalColor = 0x90EE90;
    } else {
      this.setTint(0xFFB6C1); // Light pink for wrong answers
      this.originalColor = 0xFFB6C1;
    }
    
    // Set body size for collision
    if (this.body) {
      this.body.setSize(this.width * 0.7, this.height * 0.8);
    }
    
    console.log('MathWall created:', this.x, this.y, 'Answer:', this.answer, 'Correct:', this.isCorrect);
  }

  createAnswerText(): void {
    // Create text showing the answer
    this.answerText = this.scene.add.text(this.x, this.y, this.answer.toString(), {
      fontFamily: 'SupercellMagic',
      fontSize: '36px',
      fontStyle: 'bold',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 4
    });
    
    this.answerText.setOrigin(0.5, 0.5);
    this.answerText.setDepth(10); // Ensure text is on top
  }

  // Method called when fox passes through correct wall
  makePassable(): void {
    if (!this.isCorrect) return;
    
    // Disable physics body to allow passage
    this.body.enable = false;
    
    // Visual feedback - make transparent and add sparkle effect
    this.setAlpha(0.3);
    this.setTint(0x00FF00); // Bright green
    
    // Make text more visible
    if (this.answerText) {
      this.answerText.setStyle({ color: '#00FF00' });
    }
    
    // Add sparkle effect
    this.addSparkleEffect();
  }

  addSparkleEffect(): void {
    // Create sparkle particles
    const particles = this.scene.add.particles(this.x, this.y, 'cloud_decoration', {
      scale: { start: 0.1, end: 0 },
      speed: { min: 50, max: 100 },
      lifespan: 500,
      quantity: 3,
      tint: 0xFFD700 // Golden sparkles
    });
    
    // Remove particles after a short time
    this.scene.time.delayedCall(1000, () => {
      particles.destroy();
    });
  }

  // Highlight effect when wall is about to be reached
  highlight(): void {
    this.scene.tweens.add({
      targets: this,
      scaleX: 1.1,
      scaleY: 1.1,
      duration: 300,
      yoyo: true,
      ease: 'Power2'
    });
  }

  // Move the wall (and its text) to the left
  moveLeft(speed: number): void {
    this.x -= speed;
    
    if (this.answerText) {
      this.answerText.x -= speed;
    }
  }

  // Check if wall is off screen
  isOffScreen(gameWidth: number): boolean {
    return this.x < -this.width;
  }

  // Cleanup method
  destroy(fromScene?: boolean): void {
    // Destroy answer text first
    if (this.answerText) {
      this.answerText.destroy();
    }
    
    // Destroy the wall sprite
    super.destroy(fromScene);
  }
}