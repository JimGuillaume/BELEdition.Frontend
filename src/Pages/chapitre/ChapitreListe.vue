<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { Plus } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Chapitre } from '@/schemas/chapitreSchema';
import { useChapitres } from '@/composables/useChapitres';
import ChapitreDeleteDialog from '@/Pages/chapitre/ChapitreDeleteDialog.vue';
import ChapitreListeItem from '@/Pages/chapitre/ChapitreListeItem.vue';

const props = defineProps<{ oeuvreId: string }>();

// Liste partagée avec la sidebar.
const { chapitres, status, fetchChapitres, removeChapitre } = useChapitres(() => props.oeuvreId);

onMounted(fetchChapitres);

// Une seule boîte de dialogue pour toute la liste ; le chapitre n'est pas remis à null à la
// fermeture pour que le titre reste affiché pendant l'animation de sortie.
const deleteDialogOpen = ref(false);
const chapitreToDelete = ref<Chapitre | null>(null);

function askDelete(chapitre: Chapitre) {
  chapitreToDelete.value = chapitre;
  deleteDialogOpen.value = true;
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

    <p v-else-if="!chapitres.length"
       class="text-muted-foreground rounded-lg border border-dashed px-4 py-10 text-center text-sm">
      Aucun chapitre pour le moment. Créez le premier pour commencer à écrire.
    </p>

    <ul v-else class="bg-card divide-y overflow-hidden rounded-lg border">
      <ChapitreListeItem v-for="chapitre in chapitres"
                         :key="chapitre.id"
                         :chapitre="chapitre"
                         :oeuvre-id="oeuvreId"
                         @delete="askDelete(chapitre)" />
    </ul>

    <ChapitreDeleteDialog v-model:open="deleteDialogOpen"
                          :chapitre="chapitreToDelete"
                          @deleted="removeChapitre" />
  </section>
</template>
