// Stockage du JWT renvoyé par POST /api/auth/login.
// localStorage peut lever une exception (stockage bloqué, navigation privée) : on l'ignore
// et l'utilisateur est simplement considéré comme déconnecté.
const TOKEN_KEY = 'beledition_token';

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // Ignoré : le token reste valable pour la requête en cours mais ne survivra pas au rechargement.
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignoré
    }
  },
};
