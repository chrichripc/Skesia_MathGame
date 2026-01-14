import Phaser from 'phaser';
import * as utils from '../utils';
import * as gameConfig from '../gameConfig.json';
import { GameDataManager } from '../GameDataManager';

export class FlyingFox extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  // Propriétés de mouvement
  flapPower: number;
  gravityValue: number;
  isDead: boolean;

  // Clés d'animation de skin
  flyAnimKey: string = 'fyx_fly_anim';
  initialTextureKey: string = 'fyx_fly_frame1';
  hasSpecialEffect: boolean = false;

  // Effets sonores
  flapSound?: Phaser.Sound.BaseSound;

  // Émetteur de particules
  private particleEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    // Obtenir la texture initiale basée sur le skin équipé (en utilisant les animations de vol avec des ailes)
    const skinPrefix = GameDataManager.getSkinAnimationPrefix();
    const initialTexture = `${skinPrefix}_fly_frame1`;

    super(scene, x, y, initialTexture);

    // Stocker les clés d'animation basées sur le skin (les animations de vol ont des ailes !)
    this.flyAnimKey = `${skinPrefix}_fly_anim`;
    this.initialTextureKey = initialTexture;

    // Ajouter à la scène et à la physique
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialiser les propriétés
    this.flapPower = 400;
    this.gravityValue = 1200;
    this.isDead = false;

    // Définir les propriétés physiques
    this.body.setGravityY(this.gravityValue);

    // Utiliser la fonction utilitaire pour initialiser la taille et l'échelle du sprite
    // Utiliser l'origine (0.5, 0.5) pour un positionnement centré en vol
    const standardHeight = 80; // Hauteur standard pour le renard volant
    utils.initScale(this, { x: 0.5, y: 0.5 }, undefined, standardHeight, 0.7, 0.7);

    // Appliquer les effets de skin spéciaux
    this.applySkinEffects();

    // Initialiser les sons
    this.initializeSounds();

    // Démarrer l'animation de vol (ne pas utiliser resetOriginAndOffset ici car nous voulons une origine centrée pour le vol)
    this.play(this.flyAnimKey, true);

    console.log('FlyingFox créé avec le skin :', skinPrefix);
  }

  // Appliquer des effets visuels spéciaux pour les skins premium (pas besoin de teinte car nous utilisons les assets de skin)
  applySkinEffects(): void {
    this.hasSpecialEffect = GameDataManager.hasSkinSpecialEffect();

    // Créer un effet spécial pour les skins arc-en-ciel/espace
    if (this.hasSpecialEffect) {
      this.createSpecialSkinEffect();
    }
  }

  // Créer des effets visuels spéciaux pour les skins premium
  createSpecialSkinEffect(): void {
    const equippedSkin = GameDataManager.getEquippedSkin();

    if (equippedSkin === 'fyx_rainbow') {
      // Effet de cycle de couleur arc-en-ciel - Optimisé avec Tween
      this.scene.tweens.addCounter({
        from: 0,
        to: 100,
        duration: 2000,
        loop: -1,
        onUpdate: (tween) => {
          if (this.active && !this.isDead) {
            const hue = tween.getValue();
            const color = Phaser.Display.Color.HSLToColor(hue / 100, 1, 0.5).color;
            this.setTint(color);
          }
        }
      });
    } else if (equippedSkin === 'fyx_space') {
      // Effet de traînée scintillante pour le skin espace - Optimisé avec des particules
      this.particleEmitter = this.scene.add.particles(0, 0, 'flappy_wall_segment', {
        scale: { start: 0.1, end: 0 }, // petit carré comme particule
        alpha: { start: 1, end: 0 },
        speed: 20,
        lifespan: 500,
        blendMode: 'ADD',
        frequency: 100,
        follow: this,
        tint: 0x8B00FF
      });
      this.particleEmitter.setDepth(this.depth - 1);

      // Arrêter l'émission à la mort
      this.scene.events.on('update', () => {
        if (this.isDead && this.particleEmitter && this.particleEmitter.emitting) {
          this.particleEmitter.stop();
        }
      });
    }
  }

  initializeSounds(): void {
    this.flapSound = this.scene.sound.add('wing_flap', {
      volume: 0.3
    });
  }

  playFlyAnimation(): void {
    if (!this.isDead) {
      this.play(this.flyAnimKey, true);
      // Garder l'origine centrée (0.5, 0.5) pour le vol - ne pas utiliser resetOriginAndOffset
      // car cela changerait l'origine à 1.0 pour les animations de course
    }
  }

  flap(): void {
    if (this.isDead) return;

    // Appliquer une vélocité vers le haut
    this.body.setVelocityY(-this.flapPower);

    // Jouer le son de battement d'ailes
    if (this.flapSound) {
      this.flapSound.play();
    }

    // Redémarrer l'animation de vol pour un retour visuel
    this.playFlyAnimation();

    console.log('Le renard a battu des ailes ! VélocitéY :', this.body.velocity.y);
  }

  update(): void {
    if (this.isDead) return;

    // S'assurer que l'animation joue
    if (!this.anims.isPlaying) {
      this.playFlyAnimation();
    }

    // Pivoter en fonction de la vélocité (léger effet d'inclinaison)
    const maxRotation = 0.3;
    const rotationFactor = Phaser.Math.Clamp(this.body.velocity.y / 300, -1, 1);
    this.rotation = rotationFactor * maxRotation;
  }

  die(): void {
    if (this.isDead) return;

    this.isDead = true;

    // Arrêter l'animation
    this.anims.stop();

    // Ajouter la physique de mort (chute et rotation)
    this.body.setVelocityY(200);
    this.body.setAngularVelocity(300);

    console.log('Le renard est mort !');
  }

  reset(x: number, y: number): void {
    this.isDead = false;
    this.setPosition(x, y);
    this.setRotation(0);
    this.body.setVelocity(0, 0);
    this.body.setAngularVelocity(0);
    this.playFlyAnimation();

    console.log('Renard réinitialisé à :', x, y);
  }
}