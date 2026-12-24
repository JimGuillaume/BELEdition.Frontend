<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { Plus, Trash } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Chapitre } from '@/schemas/chapitreSchema';
import { useGetChapitresByOeuvreId } from '@/api/chapitre/useGetChapitresByOeuvreId';
import ChapitreDeleteDialog from '@/Pages/chapitre/ChapitreDeleteDialog.vue';

const props = defineProps<{ oeuvreId: string }>();

const chapitres = ref<Chapitre[]>([]);
const status = ref<'loading' | 'ready' | 'error'>('loading');

onMounted(async () => {
  try {
    chapitres.value = await useGetChapitresByOeuvreId(props.oeuvreId);
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
});

// Une seule boîte de dialogue pour toute la liste ; le chapitre n'est pas remis à null à la
// fermeture pour que le titre reste affiché pendant l'animation de sortie.
const deleteDialogOpen = ref(false);
const chapitreToDelete = ref<Chapitre | null>(null);

function askDelete(chapitre: Chapitre) {
  chapitreToDelete.value = chapitre;
  deleteDialogOpen.value = true;
}

function onDeleted(id: string) {
  chapitres.value = chapitres.value.filter((c) => c.id !== id);
}
</script>

<template>
  <section aria-labelledby="chapitres-titre">
    <div class="mb-3 flex items-center justify-between gap-3">
      <h2 id="chapitres-titre" class="text-lg font-semibold">Chapitres</h2>
      <Button size="sm" as-child>
        <RouterLink :to="{ name: 'chapitre-nouveau', params: { id: oeuvreId } }">
          <Plus data-icon="inline-start" />
          Nouveau chapitre
        </RouterLink>
      </Button>
    </div>

    <div v-if="status === 'loading'" class="grid gap-2">
      <Skeleton v-for="n in 3" :key="n" class="h-14 rounded-lg" />
    </div>

    <p v-else-if="status === 'error'" class="text-muted-foreground text-sm">
      Les chapitres n'ont pas pu être chargés.
    </p>

    <p v-else-if="!chapitres.length" class="text-muted-foreground text-sm">
      Aucun chapitre pour le moment.
    </p>

    <ul v-else class="divide-y rounded-lg border">
      <li
        v-for="chapitre in chapitres"
        :key="chapitre.id"
        class="hover:bg-muted/50 relative flex items-center gap-3 px-3 py-2"
      >
        <span class="text-muted-foreground min-w-6 text-right text-sm tabular-nums">
          {{ chapitre.ordre }}
        </span>
        <div class="min-w-0 flex-1">
          <!-- Lien « étiré » : son ::after rend toute la ligne cliquable. -->
          <RouterLink
            :to="{ name: 'chapitre-edition', params: { id: oeuvreId, chapitreId: chapitre.id } }"
            class="focus-visible:after:ring-primary block truncate font-medium outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2"
          >
            {{ chapitre.titre }}
          </RouterLink>
          <p v-if="chapitre.resume" class="text-muted-foreground truncate text-sm">
            {{ chapitre.resume }}
          </p>
        </div>
        <!-- relative z-10 : reste cliquable au-dessus du lien étiré -->
        <Button
          variant="ghost"
          size="icon-sm"
          class="hover:text-destructive relative z-10"
          :aria-label="`Supprimer ${chapitre.titre}`"
          title="Supprimer"
          @click="askDelete(chapitre)"
        >
          <Trash />
        </Button>
      </li>
    </ul>

    <ChapitreDeleteDialog
      v-model:open="deleteDialogOpen"
      :chapitre="chapitreToDelete"
      @deleted="onDeleted"
    />
  </section>
</template>
