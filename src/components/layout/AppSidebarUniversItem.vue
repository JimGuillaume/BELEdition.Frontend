<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { ChevronRight, Globe } from '@lucide/vue';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar';
import type { Fiche, Univers } from '@/schemas/encyclopedieSchema';
import { useGetUniversById } from '@/api/univers/useGetUniversById';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import { ORDRE_TYPES, TYPES_FICHE } from '@/lib/encyclopedie';

// Un univers de la sidebar : se déplie pour afficher ses fiches, rangées par catégorie.
const props = defineProps<{ univers: Univers; activeClass: string }>();

const route = useRoute();
const { setOpenMobile } = useSidebar();
const { univers: tousLesUnivers, fiches: toutesLesFiches } = useEncyclopedie();

const open = ref(false);
const fiches = ref<Fiche[]>([]);
const status = ref<'loading' | 'ready' | 'error'>('loading');

// FicheDto n'indique pas les univers d'une fiche : ils viennent du détail de l'univers, chargé à
// l'ouverture, puis à chaque modification de l'encyclopédie (une fiche a pu être liée ou déliée).
watch([open, tousLesUnivers, toutesLesFiches], async (_valeurs, _anciennes, onCleanup) => {
  // Univers qui vient d'être supprimé : ce composant va disparaître.
  if (!open.value || !tousLesUnivers.value.some((u) => u.id === props.univers.id)) return;
  let annule = false;
  onCleanup(() => (annule = true));
  try {
    const detail = await useGetUniversById(props.univers.id);
    if (annule) return;
    fiches.value = detail.fiches;
    status.value = 'ready';
  } catch {
    // Erreur déjà signalée par un toast ; une liste déjà chargée reste affichée.
    if (!annule && status.value !== 'ready') status.value = 'error';
  }
});

// Uniquement les catégories qui ont des fiches.
const categories = computed(() =>
  ORDRE_TYPES.map((type) => ({
    type,
    ...TYPES_FICHE[type],
    fiches: fiches.value.filter((f) => f.typeFiche === type),
  })).filter((categorie) => categorie.fiches.length),
);

const estActif = computed(
  () =>
    ['univers-detail', 'univers-modifier'].includes(String(route.name)) &&
    route.params.id === props.univers.id,
);

const ficheActive = (id: string) =>
  ['fiche-detail', 'fiche-modifier'].includes(String(route.name)) && route.params.id === id;
</script>

<template>
  <Collapsible v-model:open="open" as-child>
    <SidebarMenuItem>
      <!-- Posé sur la ligne : le chevron déplie, le reste ouvre la page de l'univers. -->
      <CollapsibleTrigger
        class="focus-visible:ring-sidebar-ring absolute top-2 left-2.5 z-10 flex size-5 items-center justify-center rounded-md outline-hidden focus-visible:ring-2"
        :class="{ 'text-sidebar-primary-foreground': estActif }"
        :aria-label="`Fiches de ${univers.nom}`"
        :title="open ? 'Masquer les fiches' : 'Afficher les fiches'"
      >
        <ChevronRight
          class="size-4 transition-transform duration-200"
          :class="{ 'rotate-90': open }"
        />
      </CollapsibleTrigger>
      <SidebarMenuButton
        as-child
        class="pl-9"
        :tooltip="univers.nom"
        :class="activeClass"
        :is-active="estActif"
      >
        <RouterLink
          :to="{ name: 'univers-detail', params: { id: univers.id } }"
          :title="univers.nom"
          @click="setOpenMobile(false)"
        >
          <Globe class="text-univers" />
          <span>{{ univers.nom }}</span>
        </RouterLink>
      </SidebarMenuButton>

      <CollapsibleContent>
        <SidebarMenuSub class="mr-0 pr-0">
          <li v-if="status !== 'ready'" class="text-muted-foreground px-2 py-1 text-sm">
            {{ status === 'loading' ? 'Chargement…' : 'Fiches indisponibles' }}
          </li>
          <li v-else-if="!categories.length" class="text-muted-foreground px-2 py-1 text-sm">
            Aucune fiche
          </li>
          <template v-else>
            <Collapsible
              v-for="categorie in categories"
              :key="categorie.type"
              v-slot="{ open: categorieOuverte }"
              as-child
            >
              <SidebarMenuSubItem :style="{ '--couleur-type': categorie.couleur }">
                <CollapsibleTrigger as-child>
                  <SidebarMenuSubButton
                    as="button"
                    type="button"
                    class="w-full [&>svg]:text-(color:--couleur-type)"
                  >
                    <ChevronRight
                      class="text-sidebar-foreground! transition-transform duration-200"
                      :class="{ 'rotate-90': categorieOuverte }"
                    />
                    <component :is="categorie.icone" />
                    <span class="flex-1 text-left">{{ categorie.pluriel }}</span>
                    <span class="text-muted-foreground text-xs tabular-nums">
                      {{ categorie.fiches.length }}
                    </span>
                  </SidebarMenuSubButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub class="mr-0 pr-0">
                    <SidebarMenuSubItem v-for="fiche in categorie.fiches" :key="fiche.id">
                      <SidebarMenuSubButton
                        as-child
                        class="[&>svg]:text-(color:--couleur-type)"
                        :class="activeClass"
                        :is-active="ficheActive(fiche.id)"
                      >
                        <RouterLink
                          :to="{ name: 'fiche-detail', params: { id: fiche.id } }"
                          :title="fiche.nom"
                          @click="setOpenMobile(false)"
                        >
                          <component :is="categorie.icone" />
                          <span>{{ fiche.nom }}</span>
                        </RouterLink>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuSubItem>
            </Collapsible>
          </template>
        </SidebarMenuSub>
      </CollapsibleContent>
    </SidebarMenuItem>
  </Collapsible>
</template>
