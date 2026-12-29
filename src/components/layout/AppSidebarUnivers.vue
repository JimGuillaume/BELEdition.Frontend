<script setup lang="ts">
import { onMounted } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { Library } from '@lucide/vue';
import AppSidebarUniversItem from '@/components/layout/AppSidebarUniversItem.vue';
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
        <AppSidebarUniversItem v-for="u in univers" :key="u.id" :univers="u" :active-class="activeClass" />
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
</template>
