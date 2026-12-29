<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router';
import { ChevronRight, File, Folder } from '@lucide/vue';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar';
import type { Oeuvre } from '@/schemas/oeuvreSchema';
import { useChapitres } from '@/composables/useChapitres';

// Une œuvre de la sidebar : se déplie pour afficher ses chapitres.
const props = defineProps<{ oeuvre: Oeuvre; activeClass: string }>();

const route = useRoute();
const { setOpenMobile } = useSidebar();
const { chapitres, status, fetchChapitres } = useChapitres(() => props.oeuvre.id);

// Chapitres chargés à l'ouverture seulement, pour éviter un appel par œuvre au démarrage.
function onOpenChange(open: boolean) {
  if (open) void fetchChapitres();
}
</script>

<template>
  <Collapsible v-slot="{ open }" @update:open="onOpenChange">
    <CollapsibleTrigger as-child>
      <SidebarMenuButton :tooltip="oeuvre.titre">
        <ChevronRight class="transition-transform duration-200" :class="{ 'rotate-90': open }" />
        <Folder class="text-oeuvre" />
        <span>{{ oeuvre.titre }}</span>
      </SidebarMenuButton>
    </CollapsibleTrigger>
    <CollapsibleContent>
      <SidebarMenuSub>
        <li v-if="status !== 'ready'" class="text-muted-foreground px-2 py-1 text-sm">
          {{ status === 'loading' ? 'Chargement…' : 'Chapitres indisponibles' }}
        </li>
        <li v-else-if="!chapitres.length" class="text-muted-foreground px-2 py-1 text-sm">
          Aucun chapitre
        </li>
        <SidebarMenuSubItem v-for="chapitre in chapitres" :key="chapitre.id">
          <SidebarMenuSubButton
            as-child
            class="[&>svg]:text-chapitre"
            :class="activeClass"
            :is-active="route.params.chapitreId === chapitre.id"
          >
            <RouterLink
              :to="{
                name: 'chapitre-edition',
                params: { id: oeuvre.id, chapitreId: chapitre.id },
              }"
              :title="chapitre.titre"
              @click="setOpenMobile(false)"
            >
              <File />
              <span>{{ chapitre.titre }}</span>
            </RouterLink>
          </SidebarMenuSubButton>
        </SidebarMenuSubItem>
      </SidebarMenuSub>
    </CollapsibleContent>
  </Collapsible>
</template>
