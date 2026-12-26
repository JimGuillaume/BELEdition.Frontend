<script setup lang="ts">
import { computed } from 'vue';
import { ArrowDown, ArrowUp, Plus, Trash } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import type { Scene } from '@/schemas/sceneSchema';
import { formatMots } from '@/lib/mots';
import { TITRE_PAR_DEFAUT } from '@/composables/useEcriture';

// Liste des scènes du chapitre, ou des scènes libres (sans ordre entre elles) ; les actions n'apparaissent que sur la scène ouverte.
const props = defineProps<{
  scenes: Scene[];
  activeId?: string;
  creating: boolean;
  libre: boolean;
}>();
const emit = defineEmits<{
  select: [id: string];
  create: [];
  move: [id: string, delta: -1 | 1];
  delete: [scene: Scene];
}>();

const total = computed(() => props.scenes.reduce((sum, s) => sum + s.nbMots, 0));
</script>

<template>
  <nav :aria-label="libre ? 'Scènes libres' : 'Scènes du chapitre'" class="grid gap-3">
    <p v-if="!scenes.length" class="text-muted-foreground px-3 text-sm">
      Vos scènes apparaîtront ici dès les premiers mots.
    </p>
    <ol v-else class="grid gap-1">
      <li v-for="(scene, index) in scenes"
          :key="scene.id"
          class="relative rounded-lg"
          :class="
          scene.id === activeId
            ? 'bg-primary/10 before:bg-primary before:absolute before:inset-y-2 before:left-0 before:w-0.75 before:rounded-full'
            : 'hover:bg-muted'
        ">
        <button type="button"
                class="focus-visible:ring-ring flex w-full gap-2 rounded-lg px-3 py-2 text-left outline-none focus-visible:ring-2"
                :aria-current="scene.id === activeId ? 'true' : undefined"
                @click="emit('select', scene.id)">
          <span v-if="!libre" class="text-muted-foreground text-sm tabular-nums">
            {{
            index + 1
            }}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm font-medium">
              {{ scene.titre.trim() || TITRE_PAR_DEFAUT }}
            </span>
            <span class="text-muted-foreground block text-xs">{{ formatMots(scene.nbMots) }}</span>
          </span>
        </button>
        <div v-if="scene.id === activeId" class="absolute right-1.5 bottom-1.5 flex">
          <Button v-if="!libre"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Monter la scène"
                  title="Monter"
                  :disabled="index === 0"
                  @click="emit('move', scene.id, -1)">
            <ArrowUp />
          </Button>
          <Button v-if="!libre"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Descendre la scène"
                  title="Descendre"
                  :disabled="index === scenes.length - 1"
                  @click="emit('move', scene.id, 1)">
            <ArrowDown />
          </Button>
          <Button variant="ghost"
                  size="icon-xs"
                  class="hover:text-destructive"
                  aria-label="Supprimer la scène"
                  title="Supprimer"
                  @click="emit('delete', scene)">
            <Trash />
          </Button>
        </div>
      </li>
    </ol>

    <Button variant="outline" size="sm" :disabled="creating" @click="emit('create')">
      <Plus data-icon="inline-start" />
      Nouvelle scène
    </Button>
    <p class="text-muted-foreground px-3 text-xs">
      {{ libre ? 'Total' : 'Chapitre' }} : {{ formatMots(total) }}
    </p>
  </nav>
</template>
