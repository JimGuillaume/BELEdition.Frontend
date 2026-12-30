<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router';
import { LogOut, Menu, Moon, Sun } from '@lucide/vue';
import AppLogo from '@/components/layout/AppLogo.vue';
import AppRecherche from '@/components/layout/AppRecherche.vue';
import { Button } from '@/components/ui/button';
import {
        Menubar,
        MenubarContent,
        MenubarItem,
        MenubarLabel,
        MenubarMenu,
        MenubarSeparator,
        MenubarTrigger,
} from '@/components/ui/menubar';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useAuth } from '@/composables/useAuth';
import { useTheme } from '@/composables/useTheme';
import { Permissions, type Permission } from '@/lib/permissions';

// guest : barre utilisée par GuestLayout (connexion / inscription), hors SidebarProvider.
// On se base sur le layout et non sur isAuthenticated : juste après login(), l'utilisateur
// est déjà connecté alors qu'on est encore sur la page de connexion.
defineProps<{ guest?: boolean }>();

const route = useRoute();
const router = useRouter();

const { logout, hasAnyPermission } = useAuth();
const { isDark, toggleDark } = useTheme();

const libelleTheme = computed(() =>
        isDark.value ? 'Passer en mode clair' : 'Passer en mode sombre',
);

// Une seule définition pour la barre desktop et le menu mobile.
// to absent : entrée pas encore branchée. disabled : écran pas encore créé.
// permission : entrée masquée sans cette permission (ou sans aucune de la liste). Ce n'est que de l'affichage :
// le routeur (meta.permission) et le backend protègent les pages.
interface NavItem {
        label: string;
        to?: RouteLocationRaw;
        disabled?: boolean;
        permission?: Permission | Permission[];
        separatorBefore?: boolean;
}
interface NavMenu {
        label: string;
        items: NavItem[];
}

const allMenus: NavMenu[] = [
        {
          label: 'Profil',
          items: [
            { label: 'Mon profil', to: { name: 'profil' } },
            { label: 'Paramètres', to: { name: 'parametres' } },
          ],
        },
        {
          label: 'Œuvres',
          items: [
            { label: 'Toutes les œuvres', to: '/oeuvres' },
            { label: 'Nouvelle œuvre', to: { name: 'oeuvre-nouvelle' }, separatorBefore: true },
          ],
        },
        {
          label: 'Encyclopédie',
          items: [
            { label: 'Univers et fiches', to: { name: 'encyclopedie' } },
            {
              label: 'Nouvel univers',
              to: { name: 'univers-nouveau' },
              permission: Permissions.OeuvreGerer,
              separatorBefore: true,
            },
            {
              label: 'Nouvelle fiche',
              to: { name: 'fiche-nouvelle' },
              permission: Permissions.OeuvreGerer,
            },
          ],
        },
        // Back-office (cahier des charges 7.2)
        {
          label: 'Administration',
          items: [
            {
              label: 'Tableau de bord',
              to: { name: 'admin-tableau-de-bord' },
              permission: Permissions.StatistiquesConsulter,
            },
            {
              label: 'Utilisateurs',
              to: { name: 'admin-utilisateurs' },
              permission: Permissions.UtilisateurGerer,
            },
            {
              label: 'Rôles et permissions',
              to: { name: 'admin-roles' },
              permission: Permissions.RoleGerer,
              separatorBefore: true,
            },
              // Écran pas encore créé : à remplacer par un lien (to)
          {
            label: 'Paiements en retard',
            disabled: true,
            permission: Permissions.PaiementConsulter,
          },
            {
            label: 'Corbeille',
            to: { name: 'admin-corbeille' },
            permission: [Permissions.CorbeilleRestaurer, Permissions.SceneGererToutes],
          },
          ],
        },
];

const menus = computed<NavMenu[]>(() =>
        allMenus
          .map((menu) => ({
            ...menu,
            items: menu.items
              .filter((item) => !item.permission || hasAnyPermission(...[item.permission].flat()))
              .map((item, i) => ({ ...item, separatorBefore: i > 0 && item.separatorBefore })),
          }))
          .filter((menu) => menu.items.some((item) => !item.disabled)),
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
    <!-- Côtés en flex-1 : la recherche reste centrée, et se décale au lieu de chevaucher les menus. -->
    <div class="flex flex-1 items-center gap-2">
      <AppLogo />

      <!-- AppLayout : navigation complète -->
      <template v-if="!guest">
        <Separator orientation="vertical" class="mx-1 h-6! self-center!" />
        <!-- SidebarTrigger n'existe que dans AppLayout (SidebarProvider) -->
        <SidebarTrigger />

        <!-- Desktop (≥ md, même seuil que la sidebar) : un menu par section -->
        <Menubar class="hidden border-none bg-transparent shadow-none md:flex">
          <MenubarMenu v-for="menu in menus" :key="menu.label">
            <MenubarTrigger>{{ menu.label }}</MenubarTrigger>
            <MenubarContent>
              <template v-for="item in menu.items" :key="item.label">
                <MenubarSeparator v-if="item.separatorBefore" />
                <MenubarItem v-if="item.to" as-child>
                  <RouterLink :to="item.to">{{ item.label }}</RouterLink>
                </MenubarItem>
                <MenubarItem v-else :disabled="item.disabled">{{ item.label }}</MenubarItem>
              </template>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      </template>
    </div>

    <template v-if="!guest">
      <AppRecherche />

      <div class="flex flex-1 items-center justify-end gap-2">
        <!-- Mobile (< md) : toutes les sections regroupées dans un seul menu -->
        <Menubar class="border-none bg-transparent shadow-none md:hidden">
          <MenubarMenu>
            <MenubarTrigger class="gap-1.5" aria-label="Menu de navigation">
              <Menu class="size-4" />
              <span>Menu</span>
            </MenubarTrigger>
            <MenubarContent align="end" class="max-h-[calc(100svh-var(--header-height)-1rem)] overflow-y-auto">
              <template v-for="(menu, i) in menus" :key="menu.label">
                <MenubarSeparator v-if="i > 0" />
                <MenubarLabel>{{ menu.label }}</MenubarLabel>
                <template v-for="item in menu.items" :key="item.label">
                  <MenubarItem v-if="item.to" as-child>
                    <RouterLink :to="item.to">{{ item.label }}</RouterLink>
                  </MenubarItem>
                  <MenubarItem v-else :disabled="item.disabled">{{ item.label }}</MenubarItem>
                </template>
              </template>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>

        <!-- L'icône montre le thème vers lequel on bascule -->
        <Button variant="ghost"
                size="icon-sm"
                :aria-label="libelleTheme"
                :title="libelleTheme"
                @click="toggleDark()">
          <Sun v-if="isDark" />
          <Moon v-else />
        </Button>

        <!-- Texte masqué sur mobile : icône seule -->
        <Button variant="secondary" size="sm" aria-label="Déconnexion" @click="onLogout">
          <LogOut />
          <span class="hidden sm:inline">Déconnexion</span>
        </Button>
      </div>
    </template>

    <!-- GuestLayout : un seul lien, vers l'autre page d'authentification
         (sur l'accueil invité, « Se connecter » : « Créer un compte » est déjà dans la page) -->
    <template v-else>
      <Button variant="outline" size="sm" as-child>
        <RouterLink :to="guestLink.to">{{ guestLink.label }}</RouterLink>
      </Button>
    </template>
  </header>
</template>
