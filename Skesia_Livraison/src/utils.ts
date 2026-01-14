import Phaser from 'phaser';

interface TriggerOrigin {
  x: number;
  y: number;
}

interface ZoneWithOwner extends Phaser.GameObjects.Zone {
  owner?: any;  // Tout type d'objet pouvant être propriétaire du déclencheur
}

/**
 * Créer un déclencheur de collision - utile pour la détection de zone d'attaque, etc.
 * @param owner - Le propriétaire du déclencheur (généralement le personnage)
 */
export const createTrigger = (
  scene: Phaser.Scene,
  owner: any,
  x: number,
  y: number,
  width: number,
  height: number,
  origin: TriggerOrigin = { x: 0.5, y: 0.5 }
): ZoneWithOwner => {
  const zoneWithOwner = scene.add.zone(x, y, width, height).setOrigin(origin.x, origin.y) as ZoneWithOwner;
  zoneWithOwner.owner = owner;
  scene.physics.add.existing(zoneWithOwner);
  (zoneWithOwner.body as Phaser.Physics.Arcade.Body).setAllowGravity(false); // Pas affecté par la gravité
  (zoneWithOwner.body as Phaser.Physics.Arcade.Body).setImmovable(true);
  return zoneWithOwner;
};

/**
 * Initialiser un élément DOM UI pour les scènes d'interface
 * IMPORTANT : Toujours utiliser ceci au lieu de add.dom et createFromHTML
 */
export const initUIDom = (scene: Phaser.Scene, html: string): Phaser.GameObjects.DOMElement => {
  const dom = scene.add.dom(0, 0, 'div', 'width: 100%; height: 100%;').setHTML(html);
  dom.pointerEvents = 'none';
  dom.setOrigin(0, 0);
  dom.setScrollFactor(0);
  return dom;
}

/**
 * Créer une décoration et l'ajouter à un groupe
 * Utilisé pour créer et définir la taille et la position des décorations, chaque type nécessitant des paramètres de hauteur différents
 * mais les différentes variantes du même type doivent avoir la même hauteur
 * La hauteur de chaque décoration est déterminée par sa hauteur relative par rapport à une personne réelle (128px)
 */
export const createDecoration = (
  scene: Phaser.Scene,
  group: Phaser.GameObjects.Group,
  key: string,
  x: number,
  y: number,
  maxDisplayHeight: number
): Phaser.GameObjects.Image => {
  const decoration = scene.add.image(x, y, key);
  initScale(decoration, { x: 0.5, y: 1.0 }, undefined, maxDisplayHeight);
  group.add(decoration);
  return decoration;
}

/**
 * Mettre à jour la position et la taille du déclencheur d'attaque au corps à corps selon la direction du personnage
 * Supporte 4 directions : gauche, droite, haut, bas
 * @param attackRange - Distance d'attaque vers l'avant (portée de l'attaque)
 * @param attackWidth - Largeur de couverture de l'attaque (perpendiculaire à la direction d'attaque)
 */
export const updateMeleeTrigger = (
  character: any,
  meleeTrigger: ZoneWithOwner,
  facingDirection: "left" | "right" | "up" | "down",
  attackRange: number,
  attackWidth: number
): void => {

  if (facingDirection !== "up" && facingDirection !== "down" && facingDirection !== "left" && facingDirection !== "right") {
    throw new Error("updateMeleeTrigger : le paramètre facingDirection ne supporte que les valeurs up, down, left, right");
  }

  const characterBody = character.body as Phaser.Physics.Arcade.Body;
  const triggerBody = meleeTrigger.body as Phaser.Physics.Arcade.Body;

  let triggerX = 0;
  let triggerY = 0;

  const characterCenterX = characterBody.center.x;
  const characterCenterY = characterBody.center.y;

  switch (facingDirection) {
    case "right":
      triggerX = characterCenterX + attackRange / 2; // Décalage à droite du centre
      triggerY = characterCenterY;
      triggerBody.setSize(attackRange, attackWidth);
      break;
    case "left":
      triggerX = characterCenterX - attackRange / 2; // Décalage à gauche du centre
      triggerY = characterCenterY;
      triggerBody.setSize(attackRange, attackWidth);
      break;
    case "up":
      triggerX = characterCenterX;
      triggerY = characterCenterY - attackRange / 2; // Décalage au-dessus du centre
      triggerBody.setSize(attackWidth, attackRange);
      break;
    case "down":
      triggerX = characterCenterX;
      triggerY = characterCenterY + attackRange / 2; // Décalage en-dessous du centre
      triggerBody.setSize(attackWidth, attackRange);
      break;
  }

  meleeTrigger.setPosition(triggerX, triggerY);
}

/**
 * Réinitialiser l'origine et le décalage du sprite après avoir joué une animation
 * IMPORTANT : Doit être appelé à chaque fois après avoir joué une animation
 * Nécessite toutes les infos d'animation dans animations.json
 */
export const resetOriginAndOffset = (
  sprite: any,
  facingDirection: "left" | "right" | "up" | "down"
): void => {

  if (facingDirection !== "up" && facingDirection !== "down" && facingDirection !== "left" && facingDirection !== "right") {
    throw new Error("resetOriginAndOffset : le paramètre facingDirection ne supporte que les valeurs up, down, left, right");
  }

  const animationsData = sprite.scene.cache.json.get("animations");
  if (!animationsData) {
    throw new Error("animations.json n'est pas chargé, veuillez vérifier s'il est dans le dossier assets");
  } else if (!animationsData.anims) {
    throw new Error("la première clé de animations.json doit être 'anims', veuillez vérifier le fichier");
  }

  // Retourner les données d'origine correspondantes selon les différentes animations
  // Récupérer les données d'origine depuis le JSON chargé
  let baseOriginX = 0.5;
  let baseOriginY = 1.0;
  const currentAnim = sprite.anims.currentAnim;
  if (currentAnim) {
    // Trouver la config d'animation par clé
    const animConfig = animationsData.anims.find((anim: any) => anim.key === currentAnim.key);
    if (animConfig) {
      baseOriginX = animConfig.originX || 0.5;
      baseOriginY = animConfig.originY || 1.0;
    } else {
      console.error(`Configuration d'animation introuvable pour la clé : ${currentAnim.key}`);
    }
  }

  let animOriginX = facingDirection === "left" ? (1 - baseOriginX) : baseOriginX;
  let animOriginY = baseOriginY;

  // Définir l'origine
  sprite.setOrigin(animOriginX, animOriginY);

  // Calculer le décalage pour aligner le centre bas de la collision box avec l'origine de la frame d'animation
  const body = sprite.body as Phaser.Physics.Arcade.Body;
  const unscaledBodyWidth = body.sourceWidth
  const unscaledBodyHeight = body.sourceHeight
  body.setOffset(
    sprite.width * animOriginX - unscaledBodyWidth / 2,
    sprite.height * animOriginY - unscaledBodyHeight
  );
}

/**
 * Initialiser l'échelle, la taille et le décalage du sprite
 * IMPORTANT : Tous les assets image doivent utiliser initScale pour la mise à l'échelle, NE PAS utiliser setScale ou setDisplaySize directement
 */
export const initScale = (
  sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image,
  origin: { x: number; y: number },
  maxDisplayWidth?: number,
  maxDisplayHeight?: number,
  bodyWidthFactorToDisplayWidth?: number,
  bodyHeightFactorToDisplayHeight?: number
): void => {
  sprite.setOrigin(origin.x, origin.y)

  let displayScale
  let displayHeight
  let displayWidth
  if (maxDisplayHeight && maxDisplayWidth) {
    if (sprite.height / sprite.width > maxDisplayHeight / maxDisplayWidth) {
      displayHeight = maxDisplayHeight
      displayScale = maxDisplayHeight / sprite.height
      displayWidth = sprite.width * displayScale
    } else {
      displayWidth = maxDisplayWidth
      displayScale = maxDisplayWidth / sprite.width
      displayHeight = sprite.height * displayScale
    }
  } else if (maxDisplayHeight) {
    displayHeight = maxDisplayHeight
    displayScale = maxDisplayHeight / sprite.height
    displayWidth = sprite.width * displayScale
  } else if (maxDisplayWidth) {
    displayWidth = maxDisplayWidth
    displayScale = maxDisplayWidth / sprite.width
    displayHeight = sprite.height * displayScale
  } else {
    throw new Error("initScale : les paramètres maxDisplayHeight et maxDisplayWidth ne peuvent pas être indéfinis en même temps");
  }

  sprite.setScale(displayScale)
  const displayBodyWidth = displayWidth * bodyWidthFactorToDisplayWidth
  const displayBodyHeight = displayHeight * bodyHeightFactorToDisplayHeight

  if (sprite.body instanceof Phaser.Physics.Arcade.Body) {
    // Body.setSize nécessite la taille non mise à l'échelle, car la taille du corps dynamique change avec sprite.setScale
    const unscaledBodyWidth = displayBodyWidth / displayScale
    const unscaledBodyHeight = displayBodyHeight / displayScale
    sprite.body.setSize(unscaledBodyWidth, unscaledBodyHeight)

    // Body.setOffset nécessite le décalage non mis à l'échelle
    const unscaledOffsetX = sprite.width * origin.x - unscaledBodyWidth * origin.x
    const unscaledOffsetY = sprite.height * origin.y - unscaledBodyHeight * origin.y
    sprite.body.setOffset(unscaledOffsetX, unscaledOffsetY)
  } else if (sprite.body instanceof Phaser.Physics.Arcade.StaticBody) {
    // StaticBody.setSize nécessite la taille mise à l'échelle, car StaticBody ne change pas avec sprite.setScale
    sprite.body.setSize(displayBodyWidth, displayBodyHeight)

    // **Ne pas utiliser StaticBody.setOffset** : cette fonction a un bug sérieux.
    // Utiliser StaticBody.position.set à la place
    const displayTopLeft = sprite.getTopLeft();
    const bodyPositionX = displayTopLeft.x + (sprite.displayWidth * origin.x - displayBodyWidth * origin.x);
    const bodyPositionY = displayTopLeft.y + (sprite.displayHeight * origin.y - displayBodyHeight * origin.y);
    sprite.body.position.set(bodyPositionX, bodyPositionY);
  }
}

/**
 * Ajouter un collider/overlap avec ordre des paramètres garanti
 * IMPORTANT : Utiliser ceci au lieu de scene.physics.add.collider/overlap pour éviter les bugs internes
 * Ces fonctions assurent que le callback reçoit toujours les paramètres dans l'ordre (object1, object2)
 */
export const addCollider = (
  scene: Phaser.Scene,
  object1: Phaser.Types.Physics.Arcade.ArcadeColliderType,
  object2: Phaser.Types.Physics.Arcade.ArcadeColliderType,
  collideCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  processCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  callbackContext?: any
): Phaser.Physics.Arcade.Collider => {
  if (shouldSwap(object1, object2)) {
    return scene.physics.add.collider(object1, object2, (obj1: any, obj2: any) => {
      collideCallback?.call(callbackContext, obj2, obj1)
    }, (obj1: any, obj2: any) => {
      processCallback?.call(callbackContext, obj2, obj1)
    }, callbackContext);
  } else {
    return scene.physics.add.collider(object1, object2, collideCallback, processCallback, callbackContext);
  }
};
export const addOverlap = (
  scene: Phaser.Scene,
  object1: Phaser.Types.Physics.Arcade.ArcadeColliderType,
  object2: Phaser.Types.Physics.Arcade.ArcadeColliderType,
  collideCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  processCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  callbackContext?: any
): Phaser.Physics.Arcade.Collider => {
  if (shouldSwap(object1, object2)) {
    return scene.physics.add.overlap(object1, object2, (obj1: any, obj2: any) => {
      collideCallback?.call(callbackContext, obj2, obj1)
    }, (obj1: any, obj2: any) => {
      processCallback?.call(callbackContext, obj2, obj1)
    }, callbackContext);
  } else {
    return scene.physics.add.overlap(object1, object2, collideCallback, processCallback, callbackContext);
  }
};

const shouldSwap = (object1: any, object2: any) => {
  const object1IsPhysicsGroup = object1 && (object1 as any).isParent && !((object1 as any).physicsType === undefined);
  const object1IsTilemap = object1 && (object1 as any).isTilemap;
  const object2IsPhysicsGroup = object2 && (object2 as any).isParent && !((object2 as any).physicsType === undefined);
  const object2IsTilemap = object2 && (object2 as any).isTilemap;

  // Dans les cas suivants, Phaser appelle internement collideCallback.call(callbackContext, object2, object1), inversant l'ordre
  return (
    (object1IsPhysicsGroup && !object2IsPhysicsGroup && !object2IsTilemap) ||
    (object1IsTilemap && !object2IsPhysicsGroup && !object2IsTilemap) ||
    (object1IsTilemap && object2IsPhysicsGroup)
  );
}

/**
 * Doit utiliser la méthode suivante pour calculer correctement la rotation du sprite en radians (ex: balles, flèches)
 * Calcule les radians de rotation basés sur la direction actuelle de l'asset et la direction cible, avec l'origine en haut à gauche
 * Si fait face à droite, vecteur direction est (1, 0); si fait face en haut, vecteur est (0, -1)
 */
export function computeRotation(assetDirection: Phaser.Math.Vector2, targetDirection: Phaser.Math.Vector2) {
  const assetAngle = Math.atan2(assetDirection.y, assetDirection.x);
  const targetAngle = Math.atan2(targetDirection.y, targetDirection.x);
  return targetAngle - assetAngle;
}