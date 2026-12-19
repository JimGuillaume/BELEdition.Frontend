<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { LogOut } from '@lucide/vue';
import AppLogo from '@/components/layout/AppLogo.vue';
import { Button } from '@/components/ui/button';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
} from '@/components/ui/menubar';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useAuth } from '@/composables/useAuth';
import { Permissions } from '@/lib/permissions';

// guest : barre utilisée par GuestLayout (connexion / inscription), hors SidebarProvider.
// On se base sur le layout et non sur isAuthenticated : juste après login(), l'utilisateur
// est déjà connecté alors qu'on est encore sur la page de connexion.
defineProps<{ guest?: boolean }>();

const route = useRoute();
const router = useRouter();

const { logout, hasPermission } = useAuth();

// Menu Administration : visible seulement pour les administrateurs.
// Ce n'est que de l'affichage : le routeur (meta.permission) et le backend protègent les pages.
const showAdmin = computed(
  () => hasPermission(Permissions.UtilisateurGerer) || hasPermission(Permissions.RoleGerer),
);

const guestLink = computed(() =>
  route.name === 'login'
    ? { to: { name: 'register' }, label: 'Créer un compte' }
    : { to: { name: 'login' }, label: 'Se connecter' },
);

async function onLogout() {
  logout();
  await router.push({ name: 'login' });
}

</script>

<template>
  <header class="bg-background/95 supports-backdrop-filter:bg-background/80 sticky top-0 z-50 flex h-(--header-height) w-full shrink-0 items-center gap-2 border-b px-4 backdrop-blur">
    <AppLogo />

    <!-- AppLayout : navigation complète -->
    <template v-if="!guest">
      <Separator orientation="vertical" class="mx-1 h-6! self-center!" />
      <!-- SidebarTrigger n'existe que dans AppLayout (SidebarProvider) -->
      <SidebarTrigger />

      <Menubar class="border-none bg-transparent shadow-none">
        <MenubarMenu>
          <MenubarTrigger>Profil</MenubarTrigger>
          <MenubarContent>
            <MenubarItem as-child>
              <RouterLink :to="{ name: 'profil' }">Mon profil</RouterLink>
            </MenubarItem>
            <MenubarItem>Paramètres</MenubarItem>
          </MenubarContent>
        </MenubarMenu>

        <MenubarMenu>
          <MenubarTrigger>Œuvres</MenubarTrigger>
          <MenubarContent>
            <MenubarItem as-child>
              <RouterLink to="/oeuvres">Toutes les œuvres</RouterLink>
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem as-child>
              <RouterLink :to="{ name: 'oeuvre-nouvelle' }">Nouvelle œuvre</RouterLink>
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>

        <MenubarMenu>
          <MenubarTrigger>Univers</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>Tous les univers</MenubarItem>
            <MenubarSeparator />
            <MenubarItem>Nouvel univers</MenubarItem>
          </MenubarContent>
        </MenubarMenu>

        <!-- Back-office (cahier des charges 7.2) -->
        <MenubarMenu v-if="showAdmin">
          <MenubarTrigger>Administration</MenubarTrigger>
          <MenubarContent>
            <MenubarItem v-if="hasPermission(Permissions.UtilisateurGerer)" as-child>
              <RouterLink :to="{ name: 'admin-utilisateurs' }">Utilisateurs</RouterLink>
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem v-if="hasPermission(Permissions.RoleGerer)" as-child>
              <RouterLink :to="{ name: 'admin-roles' }">Rôles et permissions</RouterLink>
            </MenubarItem>
            <!-- Écrans pas encore créés : à remplacer par des RouterLink -->
            <MenubarItem disabled>Paiements en retard</MenubarItem>
            <MenubarItem disabled>Corbeille</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>

      <Button variant="secondary" size="sm" class="ml-auto" @click="onLogout">
        <LogOut />
        <span>Déconnexion</span>
      </Button>
    </template>

    <!-- GuestLayout : un seul lien, vers l'autre page d'authentification
         (sur l'accueil invité, « Se connecter » : « Créer un compte » est déjà dans la page) -->
    <template v-else>
      <Button variant="outline" size="sm" class="ml-auto" as-child>
        <RouterLink :to="guestLink.to">{{ guestLink.label }}</RouterLink>
      </Button>
    </template>
  </header>
</template>
