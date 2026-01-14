import Phaser from 'phaser';
import { UserManager } from '../UserManager';

export class AuthScene extends Phaser.Scene {
    private container: Phaser.GameObjects.DOMElement | null = null;

    constructor() {
        super('AuthScene');
    }

    create() {
        // Vérifier si déjà connecté
        if (UserManager.isLoggedIn()) {
            console.log(`Bon retour, ${UserManager.getCurrentUser()?.username} !`);
            this.scene.start('MenuScene');
            return;
        }

        // Arrière-plan
        this.add.image(this.scale.width / 2, this.scale.height / 2, 'background')
            .setDisplaySize(this.scale.width, this.scale.height); // En supposant que 'background' est chargé dans Preloader

        // Titre
        const titleText = this.add.text(this.scale.width / 2, 100, 'SKESIA', {
            fontFamily: 'Arial Black',
            fontSize: '64px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.createAuthForm();
    }

    createAuthForm() {
        // Créer le formulaire HTML
        const formHtml = `
      <style>
        .auth-container {
          background: rgba(0, 0, 0, 0.8);
          padding: 20px;
          border-radius: 15px;
          text-align: center;
          color: white;
          font-family: Arial, sans-serif;
          width: 300px;
        }
        .auth-input {
          width: 100%;
          padding: 10px;
          margin: 10px 0;
          border-radius: 5px;
          border: none;
          box-sizing: border-box; /* Fix padding issues */
        }
        .auth-btn {
          width: 100%;
          padding: 10px;
          margin: 10px 0;
          border-radius: 5px;
          border: none;
          cursor: pointer;
          font-weight: bold;
          transition: 0.2s;
        }
        .btn-green { background: #2ecc71; color: white; }
        .btn-blue { background: #3498db; color: white; }
        .btn-green:hover { background: #27ae60; }
        .btn-blue:hover { background: #2980b9; }
        .error-msg { color: #e74c3c; margin-top: 10px; font-size: 14px; min-height: 20px;}
      </style>
      <div class="auth-container">
        <h2 style="margin-top: 0">Bienvenue</h2>
        <input type="text" id="username" class="auth-input" placeholder="Nom d'utilisateur" maxlength="12">
        <input type="password" id="password" class="auth-input" placeholder="Mot de passe">
        <button id="loginBtn" class="auth-btn btn-green">CONNEXION</button>
        <button id="registerBtn" class="auth-btn btn-blue">CRÉER UN COMPTE</button>
        <div id="errorMsg" class="error-msg"></div>
      </div>
    `;

        this.container = this.add.dom(this.scale.width / 2, this.scale.height / 2).createFromHTML(formHtml);

        // Ajouter des écouteurs d'événements (Les éléments DOM Phaser ne supportent pas facilement addEventListener direct sur les enfants dans toutes les versions, 
        // mais nous pouvons y accéder via getChildByID si le DOM est monté. 
        // Les détails d'implémentation de Phaser varient, mais createFromHTML le place généralement dans le DOM.)

        // Façon plus sûre dans Phaser :
        this.container.addListener('click');

        this.container.on('click', (event: any) => {
            if (event.target.id === 'loginBtn') {
                this.handleLogin();
            } else if (event.target.id === 'registerBtn') {
                this.handleRegister();
            }
        });

        // Supporter aussi la touche "Entrée"
        this.input.keyboard?.on('keydown-ENTER', () => {
            this.handleLogin();
        });
    }

    private getInputValues() {
        // Accéder manuellement aux éléments d'entrée depuis le conteneur DOM
        // @ts-ignore - Accès interne conteneur DOM Phaser
        const usernameInput = this.container?.getChildByID('username') as HTMLInputElement;
        // @ts-ignore
        const passwordInput = this.container?.getChildByID('password') as HTMLInputElement;

        return {
            username: usernameInput?.value?.trim(),
            password: passwordInput?.value?.trim()
        };
    }

    private setMessage(msg: string, isError: boolean = true) {
        // @ts-ignore
        const errorDiv = this.container?.getChildByID('errorMsg') as HTMLElement;
        if (errorDiv) {
            errorDiv.style.color = isError ? '#e74c3c' : '#2ecc71';
            errorDiv.innerText = msg;
        }
    }

    private handleLogin() {
        const { username, password } = this.getInputValues();

        if (!username || !password) {
            this.setMessage("Veuillez entrer un nom d'utilisateur et un mot de passe.");
            return;
        }

        const success = UserManager.login(username, password);

        if (success) {
            this.setMessage("Connexion réussie ! Chargement...", false);
            this.time.delayedCall(500, () => {
                this.scene.start('MenuScene'); // TitleScreen est clé comme 'MenuScene' dans main.ts
            });
        } else {
            this.setMessage("Nom d'utilisateur ou mot de passe invalide.");
        }
    }

    private handleRegister() {
        const { username, password } = this.getInputValues();

        if (!username || !password) {
            this.setMessage("Veuillez remplir tous les champs.");
            return;
        }

        const result = UserManager.register(username, password);

        if (result.success) {
            this.setMessage(result.message, false);
            this.time.delayedCall(1000, () => {
                this.scene.start('MenuScene');
            });
        } else {
            this.setMessage(result.message, true);
        }
    }
}
