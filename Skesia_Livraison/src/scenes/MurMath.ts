import Phaser from 'phaser';

export class MurMath extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  
  // Wall properties
  wallType: 'top' | 'bottom';
  pairId: string;
  wallWidth: number = 80;
  wallHeight: number;
  
  constructor(scene: Phaser.Scene, x: number, y: number, wallType: 'top' | 'bottom', pairId: string, height: number = 400) {
    // Create a simple colored rectangle instead of using a texture
    super(scene, x, y, '');
    
    // Add to scene and physics
    scene.add.existing(this);
    scene.physics.add.existing(this);
    
    // Initialize properties
    this.wallType = wallType;
    this.pairId = pairId;
    this.wallHeight = height;
    
    // Create the visual rectangle
    this.createWallGraphics(scene);
    
    // Make wall static (immovable)
    this.body.setImmovable(true);
    
    // Set physics body size to match visual size
    this.body.setSize(this.wallWidth, this.wallHeight);
    
    console.log(`MurMath created: ${pairId} - ${wallType} at (${x}, ${y}) with height ${height}px`);
  }
  
  createWallGraphics(scene: Phaser.Scene): void {
    // Create a unique texture key
    const textureKey = `wall_${this.pairId}_${this.wallType}_${this.wallHeight}`;
    
    // Check if texture already exists
    if (!scene.textures.exists(textureKey)) {
      // Create a simple colored rectangle using Phaser graphics
      const graphics = scene.add.graphics();
      
      // Draw wall with gradient effect
      graphics.fillStyle(0x4A90E2); // Blue color
      graphics.fillRect(0, 0, this.wallWidth, this.wallHeight);
      
      // Add border
      graphics.lineStyle(3, 0x2E6CB0);
      graphics.strokeRect(0, 0, this.wallWidth, this.wallHeight);
      
      // Generate texture from graphics
      graphics.generateTexture(textureKey, this.wallWidth, this.wallHeight);
      
      // Clean up the temporary graphics
      graphics.destroy();
    }
    
    // Apply the texture to this sprite
    this.setTexture(textureKey);
    
    // Set origin to top-left for easier positioning
    this.setOrigin(0, 0);
  }
  
  moveLeft(speed: number): void {
    this.x -= speed;
  }
  
  isOffScreen(): boolean {
    return this.x + this.wallWidth < 0;
  }
  
  destroy(): void {
    console.log(`Destroying MurMath ${this.pairId} - ${this.wallType}`);
    super.destroy();
  }
}
