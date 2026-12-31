<script setup lang="ts">
import { ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { ArrowLeft } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Oeuvre } from '@/schemas/oeuvreSchema';
import { useGetOeuvreById } from '@/api/oeuvre/useGetOeuvreById';
import { useOeuvres } from '@/composables/useOeuvres';
import { formatMots } from '@/lib/mots';
import ChapitreListe from '@/Pages/chapitre/ChapitreListe.vue';
import OeuvreCouverture from '@/Pages/oeuvre/OeuvreDetail/OeuvreCouverture.vue';
import OeuvreDeleteDialog from '@/Pages/oeuvre/OeuvreOverview/OeuvreDeleteDialog.vue';

const props = defineProps<{ id: string }>();

const router = useRouter();
const { removeOeuvre } = useOeuvres();

const oeuvre = ref<Oeuvre | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');
const deleteDialogOpen = ref(false);

// watch plutôt qu'onMounted : la page est réutilisée quand on passe d'une œuvre à l'autre.
watch(
    () => props.id,
    async (id) => {
      status.value = 'loading';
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
  <main class="p-3 sm:p-4 md:p-6">
    <Button variant="ghost" size="sm" as-child class="mb-4">
      <RouterLink :to="{ name: 'oeuvres' }">
        <ArrowLeft data-icon="inline-start" />
        Retour aux œuvres
      </RouterLink>
    </Button>

    <div v-if="status === 'loading'" class="grid gap-6 md:grid-cols-[minmax(0,18rem)_1fr]">
      <Skeleton class="aspect-3/4 rounded-2xl" />
    </div>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      Cette œuvre est introuvable ou n'a pas pu être chargée.
    </p>

    <template v-else-if="oeuvre">
      <div class="mb-4 sm:mb-6">
        <h1 class="text-xl font-semibold sm:text-2xl">{{ oeuvre.titre }}</h1>
        <p class="text-muted-foreground text-sm tabular-nums">{{ formatMots(oeuvre.nbMots) }}</p>
      </div>

      <div class="grid gap-6 md:grid-cols-[minmax(0,18rem)_1fr]">
        <OeuvreCouverture :oeuvre="oeuvre"
                          class="w-full max-w-72"
                          @delete="deleteDialogOpen = true" />
        <div>Composant Infos/Tag</div>
      </div>
      <ChapitreListe :key="oeuvre.id" :oeuvre-id="oeuvre.id" class="mt-6" />

      <OeuvreDeleteDialog v-model:open="deleteDialogOpen" :oeuvre="oeuvre" @deleted="onDeleted" />
    </template>
  </main>
</template>
