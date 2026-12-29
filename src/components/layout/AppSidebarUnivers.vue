<script setup lang="ts">
import { onMounted } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { Globe, Library } from '@lucide/vue';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
import { useEncyclopedie } from '@/composables/useEncyclopedie';

// Groupe « Encyclopédie » de la sidebar : toutes les fiches, puis les univers.
defineProps<{ activeClass: string }>();

const route = useRoute();
const { setOpenMobile } = useSidebar();
const { univers, fetchEncyclopedie } = useEncyclopedie();

onMounted(fetchEncyclopedie);

const estActif = (id: string) =>
  ['univers-detail', 'univers-modifier'].includes(String(route.name)) && route.params.id === id;
</script>

<template>
  <SidebarGroup>
    <SidebarSeparator class="mb-2" />
    <SidebarGroupLabel>Encyclopédie</SidebarGroupLabel>
    <SidebarGroupContent>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton as-child
                             tooltip="Univers et fiches"
                             :class="activeClass"
                             :is-active="route.name === 'encyclopedie'">
            <RouterLink :to="{ name: 'encyclopedie' }" @click="setOpenMobile(false)">
              <Library class="text-univers" />
              <span>Univers et fiches</span>
            </RouterLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem v-for="u in univers" :key="u.id">
          <SidebarMenuButton as-child
                             :tooltip="u.nom"
                             :class="activeClass"
                             :is-active="estActif(u.id)">
            <RouterLink :to="{ name: 'univers-detail', params: { id: u.id } }"
                        :title="u.nom"
                        @click="setOpenMobile(false)">
              <Globe class="text-univers" />
              <span>{{ u.nom }}</span>
            </RouterLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
</template>
