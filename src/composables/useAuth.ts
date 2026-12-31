import { computed, readonly, ref } from 'vue';
import type {
  ChangePasswordRequest,
  CurrentUser,
  LoginRequest,
  RegisterEidRequest,
  RegisterRequest,
} from '@/schemas/authSchema';
import { tokenStore } from '@/lib/tokenStore';
import { useLogin } from '@/api/auth/useLogin';
import { useRegister } from '@/api/auth/useRegister';
import { useRegisterEid } from '@/api/auth/useRegisterEid';
import { useEchangeCode } from '@/api/auth/useEchangeCode';
import { useGetMe } from '@/api/auth/useGetMe';
import { useChangePassword } from '@/api/auth/useChangePassword';
import type { Permission } from '@/lib/permissions';


// Utilisateur connecté, partagé par toute l'application (routeur, barre de menu…).
const user = ref<CurrentUser | null>(null);
let pending: Promise<void> | null = null;

export function useAuth() {
  // Charge l'utilisateur à partir du token stocké. Les appels simultanés partagent la même requête.
  function loadMe(): Promise<void> {
    if (!tokenStore.get()) {
      user.value = null;
      return Promise.resolve();
    }
    pending ??= (async () => {
      try {
        user.value = await useGetMe();
      } catch {
        // Token refusé (effacé par l'intercepteur) ou serveur injoignable.
        user.value = null;
      } finally {
        pending = null;
      }
    })();
    return pending;
  }

  async function login(request: LoginRequest) {
    const token = await useLogin(request);
    tokenStore.set(token);
    await loadMe();
  }

  // Le backend ne renvoie pas de token à l'inscription : la page appelle login() ensuite.
  function register(request: RegisterRequest) {
    return useRegister(request);
  }

  // Le backend révoque tous les anciens JWT et renvoie un nouveau token pour cette session.
  async function changePassword(request: ChangePasswordRequest) {
    const token = await useChangePassword(request);
    tokenStore.set(token);
  }

  function logout() {
    tokenStore.clear();
    user.value = null;
  }

  function hasPermission(p: Permission): boolean {
    return user.value?.permissions.includes(p) ?? false;
  }

  // true si au moins une des permissions (ex. afficher le menu Administration)
  function hasAnyPermission(...ps: Permission[]): boolean {
    return ps.some(hasPermission);
  }

  // Contrairement à register(), le backend renvoie directement un token.
  async function registerWithEid(request: RegisterEidRequest) {
    const token = await useRegisterEid(request);
    tokenStore.set(token);
    await loadMe();
  }

  async function loginWithCode(code: string) {
    const token = await useEchangeCode(code);
    tokenStore.set(token);
    await loadMe();
  }

  return {
    user: readonly(user),
    isAuthenticated: computed(() => user.value !== null),
    loadMe,
    login,
    register,
    changePassword,
    logout,
    hasPermission,
    hasAnyPermission,
    loginWithCode,
    registerWithEid,
  };
}
