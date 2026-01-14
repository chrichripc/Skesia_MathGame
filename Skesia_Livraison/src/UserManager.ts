/**
 * UserManager - Gère l'authentification des utilisateurs et la gestion de session
 */

export interface UserProfile {
    id: string;
    username: string;
    passwordHash: string; // remarquablement peu sécurisé pour de vraies applis, mais OK pour un prototype local
    createdAt: number;
}

class UserManagerClass {
    private static instance: UserManagerClass;

    private readonly USERS_KEY = 'fyx_users';
    private readonly SESSION_KEY = 'fyx_current_user_id';

    private currentUser: UserProfile | null = null;

    private constructor() {
        this.restoreSession();
    }

    static getInstance(): UserManagerClass {
        if (!UserManagerClass.instance) {
            UserManagerClass.instance = new UserManagerClass();
        }
        return UserManagerClass.instance;
    }

    private getUsers(): { [id: string]: UserProfile } {
        return JSON.parse(localStorage.getItem(this.USERS_KEY) || '{}');
    }

    private saveUsers(users: { [id: string]: UserProfile }): void {
        localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    }

    /**
     * Tente de se connecter avec nom d'utilisateur et mot de passe
     */
    login(username: string, password: string): boolean {
        const users = this.getUsers();

        // Trouver l'utilisateur par nom d'utilisateur
        const user = Object.values(users).find(u => u.username === username);

        if (user && user.passwordHash === password) { // Simple vérification "hash"
            this.currentUser = user;
            localStorage.setItem(this.SESSION_KEY, user.id);
            return true;
        }

        return false;
    }

    /**
     * Enregistrer un nouvel utilisateur
     */
    register(username: string, password: string): { success: boolean, message: string } {
        if (!username || username.length < 3) {
            return { success: false, message: "Le nom d'utilisateur doit contenir au moins 3 caractères." };
        }

        if (!password || password.length < 4) {
            return { success: false, message: "Le mot de passe doit contenir au moins 4 caractères." };
        }

        const users = this.getUsers();

        // Vérifier si le nom d'utilisateur existe déjà
        if (Object.values(users).some(u => u.username === username)) {
            return { success: false, message: "Ce nom d'utilisateur existe déjà." };
        }

        // Créer un nouvel utilisateur
        const newUser: UserProfile = {
            id: this.generateId(),
            username,
            passwordHash: password, // Dans une vraie appli, hachez ceci !
            createdAt: Date.now()
        };

        users[newUser.id] = newUser;
        this.saveUsers(users);

        // Connexion automatique
        this.currentUser = newUser;
        localStorage.setItem(this.SESSION_KEY, newUser.id);

        return { success: true, message: "Compte créé avec succès !" };
    }

    /**
     * Déconnecter l'utilisateur actuel
     */
    logout(): void {
        this.currentUser = null;
        localStorage.removeItem(this.SESSION_KEY);
        // Recharger la page pour assurer un état propre ou gérer la réinitialisation dans GameData
        window.location.reload();
    }

    /**
     * Vérifier si un utilisateur est connecté
     */
    isLoggedIn(): boolean {
        return !!this.currentUser;
    }

    /**
     * Obtenir les infos de l'utilisateur actuel
     */
    getCurrentUser(): UserProfile | null {
        return this.currentUser;
    }

    /**
     * Tenter de restaurer la session depuis le stockage local
     */
    private restoreSession(): void {
        const userId = localStorage.getItem(this.SESSION_KEY);
        if (userId) {
            const users = this.getUsers();
            if (users[userId]) {
                this.currentUser = users[userId];
            } else {
                // L'ID utilisateur existe en session mais pas dans la liste (données effacées peut-être), déconnexion
                localStorage.removeItem(this.SESSION_KEY);
            }
        }
    }

    private generateId(): string {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    }
}

export const UserManager = UserManagerClass.getInstance();
