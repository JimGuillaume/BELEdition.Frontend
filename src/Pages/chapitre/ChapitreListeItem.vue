<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { ChevronRight, Trash } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import type { Chapitre } from '@/schemas/chapitreSchema';
import type { Scene } from '@/schemas/sceneSchema';
import { useGetScenesByChapitreId } from '@/api/scene/useGetScenesByChapitreId';
import { formatMots } from '@/lib/mots';

// Une ligne de la liste des chapitres, dépliable si le chapitre a des scènes.
const props = defineProps<{ chapitre: Chapitre; oeuvreId: string }>();
const emit = defineEmits<{ delete: [] }>();

// ChapitreDto n'indique pas s'il y a des scènes : il faut les charger pour savoir si le
// chevron doit être affiché.
const scenes = ref<Scene[]>([]);
const nbMots = computed(() => scenes.value.reduce((total, s) => total + s.nbMots, 0));

onMounted(async () => {
  try {
    scenes.value = await useGetScenesByChapitreId(props.chapitre.id);
  } catch {
    // Erreur déjà signalée par un toast ; le chapitre reste affiché sans chevron.
  }
});
</script>

<template>
  <Collapsible v-slot="{ open }" as="li">
    <div class="hover:bg-muted/50 relative flex items-center gap-3 px-3 py-2">
      <!-- relative z-10 : les boutons restent cliquables au-dessus du lien étiré -->
      <CollapsibleTrigger v-if="scenes.length" as-child>
        <Button variant="ghost"
                size="icon-sm"
                class="relative z-10"
                :aria-label="`Scènes de ${chapitre.titre}`"
                :title="open ? 'Masquer les scènes' : 'Afficher les scènes'">
          <ChevronRight class="transition-transform duration-200" :class="{ 'rotate-90': open }" />
        </Button>
      </CollapsibleTrigger>
      <!-- Même largeur que le chevron, pour garder les titres alignés. -->
      <span v-else class="size-8 shrink-0" />

      <span class="text-muted-foreground min-w-6 text-right text-sm tabular-nums">
        {{ chapitre.ordre }}
      </span>
      <div class="min-w-0 flex-1">
        <!-- Lien « étiré » : son ::after rend toute la ligne cliquable. -->
        <RouterLink :to="{ name: 'chapitre-edition', params: { id: oeuvreId, chapitreId: chapitre.id } }"
                    class="focus-visible:after:ring-primary block truncate font-medium outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2">
          {{ chapitre.titre }}
        </RouterLink>
        <p v-if="chapitre.resume" class="text-muted-foreground truncate text-sm">
          {{ chapitre.resume }}
        </p>
      </div>
      <span v-if="scenes.length"
            class="text-muted-foreground shrink-0 text-right text-xs tabular-nums">
        {{ formatMots(nbMots) }}
        <span class="block">
          {{ scenes.length }} {{ scenes.length < 2 ? 'scène' : 'scènes' }}
        </span>
      </span>
      <Button variant="ghost"
              size="icon-sm"
              class="hover:text-destructive relative z-10"
              :aria-label="`Supprimer ${chapitre.titre}`"
              title="Supprimer"
              @click="emit('delete')">
        <Trash />
      </Button>
    </div>

    <CollapsibleContent>
      <ul class="mb-2 ml-7 border-l pr-3 pl-4">
        <li v-for="scene in scenes" :key="scene.id">
          <RouterLink
            :to="{
              name: 'ecriture',
              params: { id: oeuvreId, chapitreId: chapitre.id, sceneId: scene.id },
            }"
            class="hover:bg-muted/50 focus-visible:ring-primary flex items-center gap-3 rounded-md px-3 py-1.5 text-sm outline-none focus-visible:ring-2"
          >
            <span class="min-w-0 flex-1 truncate" :title="scene.titre">{{ scene.titre }}</span>
            <span class="text-muted-foreground shrink-0 text-xs tabular-nums">
              {{ formatMots(scene.nbMots) }}
            </span>
          </RouterLink>
        </li>
      </ul>
    </CollapsibleContent>
  </Collapsible>
</template>
