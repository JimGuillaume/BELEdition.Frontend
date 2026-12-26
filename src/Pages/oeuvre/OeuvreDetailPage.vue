<script setup lang="ts">
import { ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { ArrowLeft, RotateCw } from '@lucide/vue';
import LivreCouverture from '@/components/LivreCouverture.vue';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Oeuvre } from '@/schemas/oeuvreSchema';
import { useGetOeuvreById } from '@/api/oeuvre/useGetOeuvreById';
import { useOeuvres } from '@/composables/useOeuvres';
import ChapitreListe from '@/Pages/chapitre/ChapitreListe.vue';
import OeuvreInfos from '@/Pages/oeuvre/OeuvreDetail/OeuvreInfos.vue';
import OeuvreDeleteDialog from '@/Pages/oeuvre/OeuvreOverview/OeuvreDeleteDialog.vue';

const props = defineProps<{ id: string }>();

const router = useRouter();
const { removeOeuvre } = useOeuvres();

const oeuvre = ref<Oeuvre | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');
const deleteDialogOpen = ref(false);
// Vrai quand on regarde la quatrième de couverture.
const quatrieme = ref(false);

// Couverture à gauche, informations et chapitres à droite ; une seule colonne sur petit écran.
const grille = 'grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-10';

// watch plutôt qu'onMounted : la page est réutilisée quand on passe d'une œuvre à l'autre.
watch(
  () => props.id,
  async (id) => {
    status.value = 'loading';
    quatrieme.value = false;
    try {
      oeuvre.value = await useGetOeuvreById(id);
      status.value = 'ready';
    } catch {
      status.value = 'error';
    }
  },
  { immediate: true },
);

async function onDeleted(id: string) {
  removeOeuvre(id);
  await router.push({ name: 'oeuvres' });
}
</script>

<template>
  <main class="mx-auto w-full max-w-6xl p-3 sm:p-4 md:p-6">
    <Button variant="ghost" size="sm" as-child class="mb-4">
      <RouterLink :to="{ name: 'oeuvres' }">
        <ArrowLeft data-icon="inline-start" />
        Retour aux œuvres
      </RouterLink>
    </Button>

    <div v-if="status === 'loading'" role="status" :class="grille">
      <span class="sr-only">Chargement…</span>
      <Skeleton class="aspect-2/3 w-36 rounded-lg md:w-full" />
      <div class="grid content-start gap-4">
        <Skeleton class="h-10 w-2/3" />
        <Skeleton class="h-28" />
      </div>
    </div>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      Cette œuvre est introuvable ou n'a pas pu être chargée.
    </p>

    <template v-else-if="oeuvre">
      <div :class="grille">
        <div class="grid w-36 content-start gap-2 md:w-full">
          <LivreCouverture :titre="oeuvre.titre"
                           :cle="oeuvre.id"
                           :image="quatrieme ? oeuvre.couvertureQuatrieme : oeuvre.couverturePremiere"
                           :alt="`${quatrieme ? 'Quatrième de couverture' : 'Couverture'} de ${oeuvre.titre}`" />
          <Button v-if="oeuvre.couvertureQuatrieme"
                  variant="ghost"
                  size="sm"
                  @click="quatrieme = !quatrieme">
            <RotateCw data-icon="inline-start" />
            {{ quatrieme ? 'Voir la première' : 'Voir la quatrième' }}
          </Button>
        </div>

        <div class="grid min-w-0 grid-cols-1 content-start gap-8">
          <OeuvreInfos :oeuvre="oeuvre" @delete="deleteDialogOpen = true" />
          <ChapitreListe :key="oeuvre.id" :oeuvre-id="oeuvre.id" />
        </div>
      </div>

      <OeuvreDeleteDialog v-model:open="deleteDialogOpen" :oeuvre="oeuvre" @deleted="onDeleted" />
    </template>
  </main>
</template>
