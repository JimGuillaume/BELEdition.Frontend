<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { PenLine } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Scene } from '@/schemas/sceneSchema';
import { useGetScenesByChapitreId } from '@/api/scene/useGetScenesByChapitreId';
import { formatMots } from '@/lib/mots';

// À utiliser avec :key="chapitreId" : la liste n'est chargée qu'au montage.
const props = defineProps<{ oeuvreId: string; chapitreId: string }>();

const scenes = ref<Scene[]>([]);
const status = ref<'loading' | 'ready' | 'error'>('loading');

onMounted(async () => {
  try {
    scenes.value = await useGetScenesByChapitreId(props.chapitreId);
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
});
</script>

<template>
  <section aria-labelledby="scenes-titre">
    <div class="mb-3 flex items-center justify-between gap-3">
      <h2 id="scenes-titre" class="text-lg font-semibold">Scènes</h2>
      <Button size="sm" as-child>
        <RouterLink :to="{ name: 'ecriture', params: { id: oeuvreId, chapitreId } }">
          <PenLine data-icon="inline-start" />
          Écrire
        </RouterLink>
      </Button>
    </div>

    <div v-if="status === 'loading'" class="grid gap-2">
      <Skeleton v-for="n in 3" :key="n" class="h-14 rounded-lg" />
    </div>

    <p v-else-if="status === 'error'" class="text-muted-foreground text-sm">
      Les scènes n'ont pas pu être chargées.
    </p>

    <p v-else-if="!scenes.length" class="text-muted-foreground text-sm">
      Aucune scène pour le moment.
    </p>

    <ul v-else class="divide-y rounded-lg border">
      <li
        v-for="scene in scenes"
        :key="scene.id"
        class="hover:bg-muted/50 relative flex items-center gap-3 px-3 py-2"
      >
        <span class="text-muted-foreground min-w-6 text-right text-sm tabular-nums">
          {{ scene.ordre }}
        </span>
        <div class="min-w-0 flex-1">
          <!-- Lien « étiré » : son ::after rend toute la ligne cliquable. -->
          <RouterLink
            :to="{ name: 'ecriture', params: { id: oeuvreId, chapitreId, sceneId: scene.id } }"
            class="focus-visible:after:ring-primary block truncate font-medium outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2"
            :title="scene.titre"
          >
            {{ scene.titre }}
          </RouterLink>
          <p v-if="scene.resume" class="text-muted-foreground truncate text-sm">
            {{ scene.resume }}
          </p>
        </div>
        <span class="text-muted-foreground shrink-0 text-xs tabular-nums">
          {{ formatMots(scene.nbMots) }}
        </span>
      </li>
    </ul>
  </section>
</template>
