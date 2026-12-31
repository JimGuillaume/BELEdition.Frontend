<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { ArrowLeft, Pencil, Plus, Trash } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { UniversDetail } from '@/schemas/encyclopedieSchema';
import { useGetUniversById } from '@/api/univers/useGetUniversById';
import { formatDateLongue } from '@/lib/encyclopedie';
import { Permissions } from '@/lib/permissions';
import { useAuth } from '@/composables/useAuth';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import FicheListe from '@/Pages/encyclopedie/FicheListe.vue';
import UniversDeleteDialog from '@/Pages/univers/UniversDeleteDialog.vue';

const props = defineProps<{ id: string }>();

const router = useRouter();
const { user, hasPermission } = useAuth();
const { removeUnivers, fetchEncyclopedie } = useEncyclopedie();

const univers = ref<UniversDetail | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');
const deleteDialogOpen = ref(false);

// Le personnel d'édition consulte en lecture seule. Affichage seulement : le backend vérifie.
const peutModifier = computed(
  () => univers.value?.idAuteur === user.value?.id && hasPermission(Permissions.OeuvreGerer),
);

// watch plutôt qu'onMounted : la page est réutilisée quand on passe d'un univers à l'autre.
watch(
  () => props.id,
  async (id, _ancien, onCleanup) => {
    let annule = false;
    onCleanup(() => (annule = true));
    status.value = 'loading';
    try {
      const resultat = await useGetUniversById(id);
      if (annule) return;
      univers.value = resultat;
      status.value = 'ready';
    } catch {
      if (!annule) status.value = 'error';
    }
  },
  { immediate: true },
);

async function onDeleted(id: string, avecFiches: boolean) {
  removeUnivers(id);
  // Le backend garde les fiches présentes ailleurs : on recharge plutôt que de deviner.
  if (avecFiches) void fetchEncyclopedie();
  await router.push({ name: 'encyclopedie' });
}
</script>

<template>
  <main class="mx-auto w-full max-w-4xl p-3 sm:p-4 md:p-6">
    <Button variant="ghost" size="sm" as-child class="mb-4">
      <RouterLink :to="{ name: 'encyclopedie' }">
        <ArrowLeft data-icon="inline-start" />
        Retour à l'encyclopédie
      </RouterLink>
    </Button>

    <div v-if="status === 'loading'" role="status" class="grid gap-4">
      <span class="sr-only">Chargement…</span>
      <Skeleton class="h-10 w-2/3" />
      <Skeleton class="h-28" />
    </div>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      Cet univers est introuvable ou n'a pas pu être chargé.
    </p>

    <div v-else-if="univers" class="grid grid-cols-1 gap-8">
      <div class="grid grid-cols-1 gap-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h1 class="text-2xl font-semibold wrap-break-word sm:text-3xl">{{ univers.nom }}</h1>
            <p class="text-muted-foreground mt-1 text-sm">
              {{ univers.dateModification ? 'Modifié' : 'Créé' }} le
              {{ formatDateLongue(univers.dateModification ?? univers.dateCreation) }}
            </p>
          </div>
          <div v-if="peutModifier" class="flex gap-2">
            <Button variant="outline" size="sm" as-child>
              <RouterLink :to="{ name: 'univers-modifier', params: { id: univers.id } }">
                <Pencil data-icon="inline-start" />
                Modifier
              </RouterLink>
            </Button>
            <Button variant="ghost"
                    size="sm"
                    class="hover:text-destructive"
                    @click="deleteDialogOpen = true">
              <Trash data-icon="inline-start" />
              Supprimer
            </Button>
          </div>
        </div>

        <p v-if="univers.descriptionSuccincte" class="max-w-prose font-medium wrap-break-word">
          {{ univers.descriptionSuccincte }}
        </p>
        <!-- whitespace-pre-line : garde les retours à la ligne saisis par l'auteur. -->
        <p v-if="univers.descriptionDetaillee"
           class="max-w-prose leading-relaxed wrap-break-word whitespace-pre-line">
          {{ univers.descriptionDetaillee }}
        </p>
      </div>

      <section aria-labelledby="fiches-titre">
        <div class="mb-3 flex items-center justify-between gap-3">
          <h2 id="fiches-titre" class="text-lg font-semibold">
            Fiches
            <span class="text-muted-foreground font-normal tabular-nums">
              ({{ univers.fiches.length }})
            </span>
          </h2>
          <Button v-if="peutModifier" size="sm" as-child>
            <RouterLink :to="{ name: 'fiche-nouvelle', query: { univers: univers.id } }">
              <Plus data-icon="inline-start" />
              Ajouter un élément
            </RouterLink>
          </Button>
        </div>

        <FicheListe v-if="univers.fiches.length" :fiches="univers.fiches" />
        <p v-else
           class="text-muted-foreground rounded-lg border border-dashed px-4 py-10 text-center text-sm">
          Aucune fiche dans cet univers.
        </p>
      </section>

      <UniversDeleteDialog v-model:open="deleteDialogOpen"
                           :univers="univers"
                           @deleted="onDeleted" />
    </div>
  </main>
</template>
