import Phaser from "phaser";
import * as utils from "../utils";
import * as gameConfig from "../gameConfig.json";
import { GameDataManager } from "../GameDataManager";

export class FyxCharacter extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  // Attributs du personnage
  walkSpeed: number;
  jumpPower: number;
  facingDirection: "left" | "right";

  // Drapeaux d'état
  isRunning: boolean;
  isJumping: boolean;

  // Clés d'animation du skin
  skinIdleAnim: string;
  skinRunAnim: string;
  hasSpecialEffect: boolean = false;

  // Effets sonores
  jumpSound?: Phaser.Sound.BaseSound;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    // Obtenir la texture initiale basée sur le skin équipé
    const initialTexture = GameDataManager.getSkinInitialTexture();
    super(scene, x, y, initialTexture);

    // Ajouter à la scène et au système physique
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialiser les attributs du personnage
    this.walkSpeed = gameConfig.playerSpeed.value;
    this.jumpPower = gameConfig.jumpPower.value;
    this.facingDirection = "right";

    // Initialiser les drapeaux d'état
    this.isRunning = false;
    this.isJumping = false;

    // Définir les propriétés physiques
    this.body.setGravityY(gameConfig.gravity.value);

    // Utiliser la fonction utilitaire pour initialiser la taille, l'échelle, etc.
    const standardHeight = 96; // Le renard est plus petit qu'une personne
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, standardHeight, 0.8, 0.8);

    // Appliquer le skin équipé (définit skinIdleAnim et skinRunAnim)
    this.applySkin();

    // Initialiser les effets sonores
    this.initializeSounds();

    // Jouer l'animation d'attente initiale avec le skin
    this.playAnimation(this.skinIdleAnim);
  }

  // Appliquer le skin équipé depuis GameDataManager
  applySkin(): void {
    // Obtenir les clés d'animation pour le skin équipé
    this.skinIdleAnim = GameDataManager.getSkinIdleAnimKey();
    this.skinRunAnim = GameDataManager.getSkinRunAnimKey();
    this.hasSpecialEffect = GameDataManager.hasSkinSpecialEffect();

    console.log(`🎨 Skin appliqué : idle=${this.skinIdleAnim}, run=${this.skinRunAnim}`);

    // Créer un effet spécial pour les skins arc-en-ciel/espace
    if (this.hasSpecialEffect) {
      this.createSpecialSkinEffect();
    }
  }

  // Créer des effets visuels spéciaux pour les skins premium
  createSpecialSkinEffect(): void {
    const equippedSkin = GameDataManager.getEquippedSkin();

    if (equippedSkin === 'fyx_rainbow') {
      // Effet de cycle de couleurs arc-en-ciel
      this.scene.time.addEvent({
        delay: 200,
        callback: () => {
          if (!this.active) return;
          const colors = [0xFF0000, 0xFF7F00, 0xFFFF00, 0x00FF00, 0x0000FF, 0x8B00FF];
          const colorIndex = Math.floor(Date.now() / 200) % colors.length;
          this.setTint(colors[colorIndex]);
        },
        loop: true
      });
    } else if (equippedSkin === 'fyx_space') {
      // Effet scintillant pour le skin espace
      this.scene.time.addEvent({
        delay: 300,
        callback: () => {
          if (!this.active) return;
          const sparkle = this.scene.add.circle(
            this.x + Phaser.Math.Between(-20, 20),
            this.y - Phaser.Math.Between(20, 60),
            Phaser.Math.Between(2, 4),
            0xFFFFFF,
            0.8
          );
          sparkle.setDepth(this.depth + 1);

          this.scene.tweens.add({
            targets: sparkle,
            alpha: 0,
            scale: 0,
            duration: 500,
            onComplete: () => sparkle.destroy()
          });
        },
        loop: true
      });
    }
  }

  // Jouer l'animation et réinitialiser l'origine et le décalage
  playAnimation(animKey: string) {
    this.play(animKey, true);
    utils.resetOriginAndOffset(this, this.facingDirection);
  }

  // Commencer l'animation de course et définir l'état de course
  startRunning() {
    if (!this.isRunning) {
      this.isRunning = true;
      this.playAnimation(this.skinRunAnim);
      this.createRunningEffects();
    }
  }

  // Gestionnaires de particules
  dustEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;
  skinEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;

  // Créer des effets visuels pour la course
  createRunningEffects() {
    // Effet de poussière amélioré utilisant ParticleEmitter
    if (!this.dustEmitter) {
      this.dustEmitter = this.scene.add.particles(0, 0, 'flappy_wall_segment', {
        scale: { start: 0.1, end: 0 },
        alpha: { start: 0.6, end: 0 },
        speed: { min: 50, max: 100 },
        angle: { min: 180, max: 270 }, // Haut et arrière
        lifespan: 400,
        blendMode: 'NORMAL',
        frequency: 150,
        tint: 0x8B4513,
        emitting: false
      });
      this.dustEmitter.setDepth(this.depth - 1);
    }
  }

  updateRunningEffects() {
    if (this.dustEmitter) {
      if (this.isRunning && this.body.onFloor()) {
        const footX = this.x + (this.facingDirection === 'left' ? 10 : -10);
        this.dustEmitter.setPosition(footX, this.y + 40);
        if (!this.dustEmitter.emitting) {
          this.dustEmitter.start();
        }
      } else {
        if (this.dustEmitter.emitting) {
          this.dustEmitter.stop();
        }
      }
    }
  }

  // Arrêter l'animation de course et revenir à l'état d'attente
  stopRunning() {
    if (this.isRunning) {
      this.isRunning = false;
      this.playAnimation(this.skinIdleAnim);
    }
  }

  // Méthode de saut
  jump() {
    if (this.body.onFloor() && !this.isJumping) {
      this.body.setVelocityY(-this.jumpPower);
      this.isJumping = true;
      this.jumpSound?.play();
    }
  }

  // Méthode de mise à jour appelée à chaque frame
  update() {
    // Mettre à jour la direction du regard en fonction du flip du sprite
    this.setFlipX(this.facingDirection === "left");

    // Vérifier l'atterrissage (au sol ou sur plateforme)
    if (this.isJumping && this.body.onFloor()) {
      this.isJumping = false;
    }

    this.updateRunningEffects();
  }

  // Initialiser les effets sonores
  initializeSounds() {
    this.jumpSound = this.scene.sound.add("jump_sound", {
      volume: 0.3,
    });
  }
}