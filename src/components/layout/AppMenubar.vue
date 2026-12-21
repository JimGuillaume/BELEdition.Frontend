<script setup lang="ts">
import { LogOut, Moon, Sun } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
} from '@/components/ui/menubar';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useTheme } from '@/composables/useTheme';

const { isDark, toggleDark } = useTheme();

function onLogout() {
  // TODO : brancher l'authentification
  console.log('logout');
}
</script>

<template>
  <header
    class="bg-background/95 supports-backdrop-filter:bg-background/80 sticky top-0 z-50 flex h-(--header-height) w-full shrink-0 items-center gap-2 border-b px-4 backdrop-blur"
  >
    <SidebarTrigger class="-ml-1" />

    <Menubar class="border-none bg-transparent shadow-none">
      <MenubarMenu>
        <MenubarTrigger>Profil</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Mon profil</MenubarItem>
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
    </Menubar>

    <Button
      variant="ghost"
      size="icon-sm"
      class="ml-auto"
      :aria-label="isDark ? 'Activer le mode clair' : 'Activer le mode sombre'"
      :title="isDark ? 'Mode clair' : 'Mode sombre'"
      @click="toggleDark()"
    >
      <Sun v-if="isDark" />
      <Moon v-else />
    </Button>

    <Button variant="secondary" size="sm" @click="onLogout">
      <LogOut />
      <span>Déconnexion</span>
    </Button>
  </header>
</template>
