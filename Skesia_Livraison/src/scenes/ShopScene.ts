import Phaser from 'phaser';
import * as utils from '../utils';
import { GameDataManager } from '../GameDataManager';

interface ShopItem {
  id: string;
  name: string;
  description: string;
  price: number;
  type: 'skin' | 'power';
  icon: string;
  color: string;
  preview?: string;
}

export class ShopScene extends Phaser.Scene {
  // Éléments UI
  uiContainer!: Phaser.GameObjects.DOMElement;

  // État du jeu
  coins: number = 0;
  purchases: string[] = [];
  equippedSkin: string = 'default';

  // Articles de la boutique
  shopItems: ShopItem[] = [
    // Skins
    {
      id: 'fyx_golden',
      name: 'Fyx Doré',
      description: 'Un renard étincelant comme le soleil',
      price: 250,
      type: 'skin',
      icon: '✨',
      color: '#FFD700',
      preview: 'https://cdn-game-mcp.gambo.ai/9cfbfbc4-b8fa-4213-8484-e8dca62141a6/animations/fyx_golden_idle_R/frame_1.png'
    },
    {
      id: 'fyx_ice',
      name: 'Fyx Glacé',
      description: 'Un renard aux pouvoirs de glace',
      price: 300,
      type: 'skin',
      icon: '❄️',
      color: '#87CEEB',
      preview: 'https://cdn-game-mcp.gambo.ai/943138f1-a227-4925-9370-01083f6b66d2/animations/fyx_ice_idle_R/frame_1.png'
    },
    {
      id: 'fyx_fire',
      name: 'Fyx Flamme',
      description: 'Un renard aux flammes ardentes',
      price: 350,
      type: 'skin',
      icon: '🔥',
      color: '#FF4500',
      preview: 'https://cdn-game-mcp.gambo.ai/4fd00da8-eb1a-451a-bd03-870d9a9ad9cd/animations/fyx_fire_idle_R/frame_1.png'
    },
    {
      id: 'fyx_rainbow',
      name: 'Fyx Arc-en-ciel',
      description: 'Le renard le plus coloré de tous !',
      price: 500,
      type: 'skin',
      icon: '🌈',
      color: 'linear-gradient(90deg, #FF0000, #FF7F00, #FFFF00, #00FF00, #0000FF, #8B00FF)',
      preview: 'https://cdn-game-mcp.gambo.ai/5b44c706-e57f-4929-a200-bf300cacca4a/animations/fyx_rainbow_idle_R/frame_1.png'
    },
    {
      id: 'fyx_space',
      name: 'Fyx Cosmique',
      description: 'Un renard venu des étoiles',
      price: 750,
      type: 'skin',
      icon: '🌟',
      color: '#8B00FF',
      preview: 'https://cdn-game-mcp.gambo.ai/f58379c3-8f39-4722-babd-0403fd662f5b/animations/fyx_space_idle_R/frame_1.png'
    }
  ];

  // Audio
  uiClickSound!: Phaser.Sound.BaseSound;
  purchaseSound!: Phaser.Sound.BaseSound;

  constructor() {
    super({
      key: "ShopScene",
    });
  }

  create(): void {
    // Récupérer les pièces, achats et skin équipé depuis GameDataManager
    this.coins = GameDataManager.getCoins();
    this.purchases = GameDataManager.getPurchases();
    this.equippedSkin = GameDataManager.getEquippedSkin();

    // Créer l'arrière-plan
    this.createBackground();

    // Initialiser les sons
    this.initializeSounds();

    // Créer l'interface utilisateur
    this.createUI();
  }

  createBackground(): void {
    const bg = this.add.image(this.cameras.main.centerX, this.cameras.main.centerY, 'skesia_background');
    utils.initScale(bg, { x: 0.5, y: 0.5 }, 768, 1152);
    bg.setDepth(-1);
  }

  getFilteredItems(): ShopItem[] {
    // Retourner tous les articles (seulement les skins pour l'instant)
    return this.shopItems;
  }

  createUI(): void {
    const filteredItems = this.getFilteredItems();
    let itemsHTML = '';

    filteredItems.forEach((item) => {
      const isOwned = this.purchases.includes(item.id);
      const canAfford = this.coins >= item.price;
      const isEquipped = this.equippedSkin === item.id;

      // Logique des skins : Acheter -> Équiper -> Équipé
      let buttonHTML = '';
      if (!isOwned) {
        if (canAfford) {
          buttonHTML = `<button id="buy-${item.id}" class="game-btn game-btn-green game-btn-sm text-xs">Acheter</button>`;
        } else {
          buttonHTML = `<button class="game-btn game-btn-gray game-btn-sm text-xs opacity-50 cursor-not-allowed" disabled>-${item.price - this.coins}</button>`;
        }
      } else if (isEquipped) {
        buttonHTML = `<div class="game-btn game-btn-purple game-btn-sm text-xs">Équipé ✓</div>`;
      } else {
        buttonHTML = `<button id="equip-${item.id}" class="game-btn game-btn-orange game-btn-sm text-xs">Équiper</button>`;
      }

      const previewHTML = item.preview
        ? `<div class="w-16 h-16 rounded-xl overflow-hidden flex items-center justify-center" style="background: ${item.color.includes('gradient') ? item.color : item.color + '33'};">
            <img src="${item.preview}" alt="${item.name}" class="w-14 h-14 object-contain" style="filter: ${item.color.includes('gradient') ? 'hue-rotate(0deg)' : `drop-shadow(0 0 8px ${item.color})`};" />
          </div>`
        : `<div class="w-16 h-16 rounded-xl flex items-center justify-center text-4xl" style="background: ${item.color}33;">
            ${item.icon}
          </div>`;

      itemsHTML += `
        <div class="game-3d-container-[#2C3E50] p-4 mb-3 ${isOwned ? 'opacity-70' : ''}">
          <div class="flex items-center space-x-4">
            ${previewHTML}
            <div class="flex-1">
              <div class="flex items-center space-x-2">
                <h3 class="text-lg font-bold text-white">${item.name}</h3>
                <span class="text-xl">${item.icon}</span>
              </div>
              <p class="text-xs text-gray-300 mt-1">${item.description}</p>
              <div class="flex items-center justify-between mt-2">
                <div class="flex items-center space-x-1">
                  <span class="text-yellow-400 font-bold">${item.price} pièces</span>
                </div>
                ${buttonHTML}
              </div>
            </div>
          </div>
        </div>
      `;
    });

    let uiHTML = `
      <div id="shop-screen" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-[SupercellMagic] flex flex-col">
        
        <!-- En-tête -->
        <div class="flex-shrink-0 p-4 pointer-events-auto" style="background: linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 100%);">
          <div class="flex justify-between items-center mb-4">
            <button id="back-button" class="game-btn game-btn-gray game-btn-sm text-sm">
              Retour
            </button>
            <div class="game-3d-container-[#FFD700] px-5 py-2 flex items-center space-x-2">
              
              <span class="text-white font-bold text-xl" id="coins-display">${this.coins}</span>
            </div>
          </div>
          
          <!-- Titre Boutique -->
          <div class="text-center mb-2">
            <h1 class="text-4xl font-bold text-white" style="text-shadow: 4px 4px 0px #2d5a27, 6px 6px 12px rgba(0,0,0,0.5);">
              SKINS
            </h1>
            <p class="text-gray-300 text-sm mt-2">Personnalise ton renard Fyx !</p>
          </div>
        </div>

        <!-- Conteneur Articles -->
        <div class="flex-1 overflow-y-auto px-4 pb-6 pointer-events-auto" style="scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.3) transparent;">
          ${itemsHTML.length > 0 ? itemsHTML : `
            <div class="text-center py-12">
              <p class="text-white text-xl">Aucun article disponible</p>
            </div>
          `}
        </div>

        <!-- Info Footer -->
        <div class="flex-shrink-0 p-4 pointer-events-auto" style="background: linear-gradient(0deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 100%);">
          <div class="text-center">
            <p class="text-gray-300 text-xs">Gagne des pièces en jouant aux mini-jeux !</p>
          </div>
        </div>

      </div>
    `;

    // Supprimer le conteneur UI existant s'il est présent
    if (this.uiContainer) {
      this.uiContainer.destroy();
    }

    this.uiContainer = utils.initUIDom(this, uiHTML);
    this.setupEventListeners();
  }

  setupEventListeners(): void {
    // Bouton retour
    const backButton = document.getElementById('back-button');
    if (backButton) {
      backButton.addEventListener('click', () => {
        this.uiClickSound.play();
        this.goBack();
      });
    }

    // Boutons d'achat
    this.shopItems.forEach(item => {
      const buyButton = document.getElementById(`buy-${item.id}`);
      if (buyButton) {
        buyButton.addEventListener('click', () => {
          if (this.coins >= item.price && !this.purchases.includes(item.id)) {
            this.purchaseItem(item);
          }
        });
      }

      // Boutons d'équipement (pour les skins)
      const equipButton = document.getElementById(`equip-${item.id}`);
      if (equipButton) {
        equipButton.addEventListener('click', () => {
          this.equipSkin(item.id);
        });
      }
    });
  }

  equipSkin(skinId: string): void {
    this.uiClickSound.play();
    GameDataManager.setEquippedSkin(skinId);
    this.equippedSkin = skinId;

    // Rafraîchir l'UI immédiatement
    this.createUI();
  }

  purchaseItem(item: ShopItem): void {
    if (this.coins >= item.price && !this.purchases.includes(item.id)) {
      // Utiliser GameDataManager pour l'achat
      if (GameDataManager.spendCoins(item.price)) {
        GameDataManager.addPurchase(item.id);

        // Mettre à jour l'état local
        this.coins = GameDataManager.getCoins();
        this.purchases = GameDataManager.getPurchases();

        // Jouer le son d'achat
        this.purchaseSound.play();

        // Rafraîchir l'UI immédiatement
        this.createUI();
      }
    }
  }

  goBack(): void {
    this.scene.start('SelectionScene');
  }

  initializeSounds(): void {
    this.uiClickSound = this.sound.add("ui_click", {
      volume: 0.3
    });

    this.purchaseSound = this.sound.add("correct_answer", {
      volume: 0.5
    });
  }
}