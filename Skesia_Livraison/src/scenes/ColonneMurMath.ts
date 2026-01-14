import Phaser from 'phaser';

export interface GapInfo {
  answer: number;
  isCorrect: boolean;
  position: 'haut' | 'milieu' | 'bas';
  centerY: number;
  topY: number;
  bottomY: number;
  answerText: Phaser.GameObjects.Text;
  hasBeenPassed: boolean;
}

interface WallSegment {
  visual: Phaser.GameObjects.TileSprite;
  // Stocker les limites pour la détection de collision
  y: number;
  height: number;
}

export class ColonneMurMath {
  scene: Phaser.Scene;
  x: number;
  columnId: string;

  // Toutes les infos de trou (3 options)
  allGapInfos: GapInfo[] = [];
  correctGapInfo!: GapInfo;

  // Segments de mur (visuel uniquement, la collision est calculée manuellement)
  wallSegments: WallSegment[] = [];

  // Dimensions
  // Au lieu de gapHeight: number = 180;
  gapHeights = {
    haut: 230,
    milieu: 200,
    bas: 230
  };

  wallWidth: number = 100;
  screenHeight: number = 1152;

  // Suivre si le renard a été vérifié pour cette colonne
  hasBeenProcessed: boolean = false;

  constructor(scene: Phaser.Scene, x: number, answers: number[], correctAnswer: number) {
    this.scene = scene;
    this.x = x;
    this.columnId = `column_${Date.now()}_${Math.random()}`;

    console.log(`\n========== Création ColonneMurMath ==========`);
    console.log(`Position X : ${x}`);
    console.log(`Réponses : ${answers.join(', ')}, Correcte : ${correctAnswer}`);

    // Définir les 3 positions pour les trous - réparties uniformément
    const gapSpacing = this.screenHeight / 4;
    const positions: { name: 'haut' | 'milieu' | 'bas', centerY: number }[] = [
      { name: 'haut', centerY: gapSpacing },
      { name: 'milieu', centerY: gapSpacing * 2 },
      { name: 'bas', centerY: gapSpacing * 3 }
    ];

    // Créer la structure visuelle du mur
    this.createWallStructure(positions);

    // Créer les infos de trou pour chaque position avec les réponses
    for (let i = 0; i < 3 && i < answers.length; i++) {
      const answer = answers[i];
      const isCorrect = answer === correctAnswer;
      const position = positions[i];

      const localGapHeight = this.gapHeights[position.name];
      const topY = position.centerY - localGapHeight / 2;
      const bottomY = position.centerY + localGapHeight / 2;


      const gapInfo: GapInfo = {
        answer: answer,
        isCorrect: isCorrect,
        position: position.name,
        centerY: position.centerY,
        topY: topY,
        bottomY: bottomY,
        answerText: this.createAnswerText(x + this.wallWidth / 2, position.centerY, answer.toString()),
        hasBeenPassed: false
      };

      if (isCorrect) {
        this.correctGapInfo = gapInfo;
        console.log(`✅ Réponse CORRECTE ${answer} à ${position.name} (Y: ${topY} à ${bottomY})`);
      } else {
        console.log(`❌ Mauvaise réponse ${answer} à ${position.name} (Y: ${topY} à ${bottomY})`);
      }

      this.allGapInfos.push(gapInfo);
    }

    console.log(`================================================\n`);
  }

  createWallStructure(positions: { name: string, centerY: number }[]): void {
    // Calculer les positions des segments de mur (entre les trous)
    const gap1H = this.gapHeights.haut;
    const gap2H = this.gapHeights.milieu;
    const gap3H = this.gapHeights.bas;

    const gap1Top = positions[0].centerY - gap1H / 2;
    const gap1Bottom = positions[0].centerY + gap1H / 2;

    const gap2Top = positions[1].centerY - gap2H / 2;
    const gap2Bottom = positions[1].centerY + gap2H / 2;

    const gap3Top = positions[2].centerY - gap3H / 2;
    const gap3Bottom = positions[2].centerY + gap3H / 2;

    // Créer 4 segments de mur
    this.createWallSegment(0, gap1Top);                          // Haut vers trou 1
    this.createWallSegment(gap1Bottom, gap2Top - gap1Bottom);    // trou 1 vers trou 2
    this.createWallSegment(gap2Bottom, gap3Top - gap2Bottom);    // trou 2 vers trou 3
    this.createWallSegment(gap3Bottom, this.screenHeight - gap3Bottom); // trou 3 vers bas

    console.log(`Créé ${this.wallSegments.length} segments de mur`);
  }

  createWallSegment(y: number, height: number): void {
    if (height <= 0) return;

    // Créer le TileSprite visuel
    const wallTileSprite = this.scene.add.tileSprite(
      this.x,
      y,
      this.wallWidth,
      height,
      'flappy_wall_segment'
    );
    wallTileSprite.setOrigin(0, 0);
    wallTileSprite.setDepth(5);

    // Mettre à l'échelle la texture pour s'adapter à la largeur du mur
    const textureWidth = 537;
    const scaleX = this.wallWidth / textureWidth;
    wallTileSprite.setTileScale(scaleX, scaleX);

    this.wallSegments.push({
      visual: wallTileSprite,
      y: y,
      height: height
    });
  }

  createAnswerText(x: number, y: number, text: string): Phaser.GameObjects.Text {
    const answerText = this.scene.add.text(x, y, text, {
      fontSize: '48px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 6,
      fontFamily: 'SupercellMagic'
    });
    answerText.setOrigin(0.5, 0.5);
    answerText.setDepth(100);
    return answerText;
  }

  moveLeft(speed: number): void {
    // Déplacer les segments de mur
    this.wallSegments.forEach(segment => {
      segment.visual.x -= speed;
    });

    // Déplacer les textes de réponse
    this.allGapInfos.forEach(gapInfo => {
      gapInfo.answerText.x -= speed;
    });

    // Mettre à jour la position x de la colonne
    this.x -= speed;
  }

  /**
   * Vérifier si le renard entre en collision avec un segment de mur ou un bloqueur de réponse incorrecte
   * Utilise une collision rectangulaire simple basée sur la position du corps du renard
   */
  checkCollision(fox: Phaser.Physics.Arcade.Sprite): boolean {
    const foxBody = fox.body as Phaser.Physics.Arcade.Body;

    // Obtenir les limites du corps du renard (boîte de collision réelle)
    const foxLeft = foxBody.x;
    const foxRight = foxBody.x + foxBody.width;
    const foxTop = foxBody.y;
    const foxBottom = foxBody.y + foxBody.height;

    // Limites du mur
    const wallLeft = this.x;
    const wallRight = this.x + this.wallWidth;

    // Vérifier si le renard chevauche horizontalement la colonne de murs
    const horizontalOverlap = foxRight > wallLeft && foxLeft < wallRight;

    if (!horizontalOverlap) {
      return false; // Pas de collision possible si non aligné horizontalement
    }

    // Vérifier la collision avec chaque segment de mur
    for (const segment of this.wallSegments) {
      const segmentTop = segment.y;
      const segmentBottom = segment.y + segment.height;

      // Vérifier le chevauchement vertical avec ce segment de mur
      const verticalOverlap = foxBottom > segmentTop && foxTop < segmentBottom;

      if (verticalOverlap) {
        console.log(`💥 Renard entré en collision avec segment de mur à Y: ${segmentTop}-${segmentBottom}`);
        return true;
      }
    }

    // Vérifier la collision avec les bloqueurs de réponses incorrectes
    for (const gapInfo of this.allGapInfos) {
      if (!gapInfo.isCorrect) {
        // Le trou de mauvaise réponse agit comme un bloqueur
        const verticalOverlap = foxBottom > gapInfo.topY && foxTop < gapInfo.bottomY;

        if (verticalOverlap) {
          console.log(`💥 Renard entré en collision avec bloqueur de mauvaise réponse : ${gapInfo.answer} à ${gapInfo.position}`);
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Vérifier si le renard a traversé la colonne et quel trou
   */
  checkGapPassage(fox: Phaser.Physics.Arcade.Sprite): GapInfo | null {
    if (this.hasBeenProcessed) {
      return null;
    }

    const foxBody = fox.body as Phaser.Physics.Arcade.Body;
    const foxLeft = foxBody.x;
    const wallRight = this.x + this.wallWidth;

    // Le renard doit avoir complètement dépassé le mur (bord gauche du renard après bord droit du mur)
    if (foxLeft <= wallRight) {
      return null;
    }

    // Le renard a passé le mur, déterminer par quel trou il est passé
    const foxCenterY = foxBody.y + foxBody.height / 2;

    for (const gapInfo of this.allGapInfos) {
      if (foxCenterY >= gapInfo.topY && foxCenterY <= gapInfo.bottomY) {
        this.hasBeenProcessed = true;
        gapInfo.hasBeenPassed = true;

        console.log(`🎯 Renard passé par le trou : ${gapInfo.answer} (${gapInfo.position}) - Correct : ${gapInfo.isCorrect}`);
        return gapInfo;
      }
    }

    // Le renard est passé mais pas par un trou (ne devrait pas arriver si la collision fonctionne)
    console.log(`⚠️ Renard a passé le mur mais pas par un trou - traité comme collision`);
    this.hasBeenProcessed = true;
    return null;
  }

  /**
   * Obtenir la position X du bord gauche du mur
   */
  getLeftEdge(): number {
    return this.x;
  }

  /**
   * Obtenir la position X du bord droit du mur
   */
  getRightEdge(): number {
    return this.x + this.wallWidth;
  }

  isOffScreen(): boolean {
    return this.x + this.wallWidth < 0;
  }

  destroy(): void {
    console.log(`Destruction ColonneMurMath ${this.columnId}`);

    this.wallSegments.forEach(segment => {
      segment.visual.destroy();
    });
    this.wallSegments = [];

    this.allGapInfos.forEach(gapInfo => {
      gapInfo.answerText.destroy();
    });
    this.allGapInfos = [];
  }
}
