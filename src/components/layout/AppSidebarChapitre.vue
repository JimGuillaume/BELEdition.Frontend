<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { ChevronRight, File, PenLine } from '@lucide/vue';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar';
import type { Chapitre } from '@/schemas/chapitreSchema';
import { useScenes } from '@/composables/useScenes';

// Un chapitre de la sidebar : se déplie pour afficher ses scènes, s'il en a.
const props = defineProps<{ chapitre: Chapitre; oeuvreId: string; activeClass: string }>();

const route = useRoute();
const { setOpenMobile } = useSidebar();
const { scenes, fetchScenes } = useScenes(() => props.chapitre.id);

// ChapitreDto n'indique pas s'il y a des scènes : il faut les charger pour afficher le chevron.
onMounted(fetchScenes);

// Le chapitre ouvert dans la page se déplie tout seul.
const estCourant = computed(() => route.params.chapitreId === props.chapitre.id);
const open = ref(estCourant.value);
watch(estCourant, (courant) => {
  if (courant) open.value = true;
});

// Un seul élément sélectionné : la scène si elle est visible, sinon son chapitre.
const sceneVisible = computed(
  () => open.value && scenes.value.some((s) => s.id === route.params.sceneId),
);
</script>

<template>
  <Collapsible v-model:open="open" as-child>
    <SidebarMenuSubItem>
      <div class="flex items-center">
        <CollapsibleTrigger
          v-if="scenes.length"
          class="hover:bg-sidebar-accent focus-visible:ring-sidebar-ring flex size-5 shrink-0 items-center justify-center rounded-md outline-hidden focus-visible:ring-2"
          :aria-label="`Scènes de ${chapitre.titre}`"
          :title="open ? 'Masquer les scènes' : 'Afficher les scènes'"
        >
          <ChevronRight
            class="size-4 transition-transform duration-200"
            :class="{ 'rotate-90': open }"
          />
        </CollapsibleTrigger>
        <!-- Même largeur que le chevron, pour garder les titres alignés. -->
        <span v-else class="size-5 shrink-0" />

        <SidebarMenuSubButton
          as-child
          class="[&>svg]:text-chapitre flex-1"
          :class="activeClass"
          :is-active="estCourant && !sceneVisible"
        >
          <RouterLink
            :to="{ name: 'chapitre-edition', params: { id: oeuvreId, chapitreId: chapitre.id } }"
            :title="chapitre.titre"
            @click="setOpenMobile(false)"
          >
            <File />
            <span>{{ chapitre.titre }}</span>
          </RouterLink>
        </SidebarMenuSubButton>
      </div>

      <CollapsibleContent v-if="scenes.length">
        <SidebarMenuSub class="mr-0 ml-2.5 pr-0">
          <SidebarMenuSubItem v-for="scene in scenes" :key="scene.id">
            <SidebarMenuSubButton
              as-child
              class="[&>svg]:text-scene"
              :class="activeClass"
              :is-active="route.params.sceneId === scene.id"
            >
              <RouterLink
                :to="{
                  name: 'ecriture',
                  params: { id: oeuvreId, chapitreId: chapitre.id, sceneId: scene.id },
                }"
                :title="scene.titre"
                @click="setOpenMobile(false)"
              >
                <PenLine />
                <span>{{ scene.titre }}</span>
              </RouterLink>
            </SidebarMenuSubButton>
          </SidebarMenuSubItem>
        </SidebarMenuSub>
      </CollapsibleContent>
    </SidebarMenuSubItem>
  </Collapsible>
</template>
