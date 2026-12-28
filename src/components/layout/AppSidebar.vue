<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { PenLine } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'

import { onMounted } from 'vue'
import AppSidebarOeuvre from '@/components/layout/AppSidebarOeuvre.vue'
import AppSidebarUnivers from '@/components/layout/AppSidebarUnivers.vue'
import { useOeuvres } from '@/composables/useOeuvres'

// Arbre du haut : chaque œuvre se déplie pour afficher ses chapitres.
// Liste partagée avec la page d'aperçu : suppressions et modifications s'y reflètent.
const { oeuvres, fetchOeuvres } = useOeuvres()
const { setOpenMobile } = useSidebar()

onMounted(fetchOeuvres)

// Couleur principale du thème pour l'élément sélectionné
const activeClass =
  'data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground data-active:hover:bg-sidebar-primary/90 data-active:hover:text-sidebar-primary-foreground data-active:[&>svg]:text-sidebar-primary-foreground'
</script>

<template>
  <Sidebar class="top-(--header-height) h-[calc(100svh-var(--header-height))]!">
    <SidebarContent>
      <!-- Page blanche : la scène pourra être rattachée à un chapitre plus tard. -->
      <SidebarGroup class="pb-0">
        <Button as-child>
          <RouterLink :to="{ name: 'accueil' }" @click="setOpenMobile(false)">
            <PenLine data-icon="inline-start" />
            Écrire une scène
          </RouterLink>
        </Button>
      </SidebarGroup>

      <SidebarGroup>
        <SidebarGroupLabel>Œuvres</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem v-for="oeuvre in oeuvres" :key="oeuvre.id">
              <AppSidebarOeuvre :oeuvre="oeuvre" :active-class="activeClass" />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <AppSidebarUnivers :active-class="activeClass" />
    </SidebarContent>
  </Sidebar>
</template>
