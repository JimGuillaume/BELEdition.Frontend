<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { ArrowLeft, Globe, Pencil, Trash } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { FicheDetail } from '@/schemas/encyclopedieSchema';
import { useGetFicheById } from '@/api/fiche/useGetFicheById';
import { formatDateLongue, TYPES_FICHE } from '@/lib/encyclopedie';
import { Permissions } from '@/lib/permissions';
import { useAuth } from '@/composables/useAuth';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import FicheDeleteDialog from '@/Pages/fiche/FicheDeleteDialog.vue';

const props = defineProps<{ id: string }>();

const router = useRouter();
const { user, hasPermission } = useAuth();
const { removeFiche } = useEncyclopedie();

const fiche = ref<FicheDetail | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');
const deleteDialogOpen = ref(false);

// Le personnel d'édition consulte en lecture seule. Affichage seulement : le backend vérifie.
const peutModifier = computed(
  () => fiche.value?.idAuteur === user.value?.id && hasPermission(Permissions.OeuvreGerer),
);

const infosType = computed(() => (fiche.value ? TYPES_FICHE[fiche.value.typeFiche] : null));

// Champs propres au type, puis description détaillée ; les champs vides ne sont pas affichés.
const champs = computed(() => {
  const f = fiche.value;
  if (!f || !infosType.value) return [];
  return [
    ...infosType.value.attributs.map(({ champ, label }) => ({ label, valeur: f[champ] })),
    { label: 'Description détaillée', valeur: f.descriptionDetaillee },
  ].filter((c) => c.valeur);
});

// watch plutôt qu'onMounted : la page est réutilisée quand on passe d'une fiche à l'autre.
watch(
  () => props.id,
  async (id, _ancien, onCleanup) => {
    let annule = false;
    onCleanup(() => (annule = true));
    status.value = 'loading';
    try {
      const resultat = await useGetFicheById(id);
      if (annule) return;
      fiche.value = resultat;
      status.value = 'ready';
    } catch {
      if (!annule) status.value = 'error';
    }
  },
  { immediate: true },
);

async function onDeleted(id: string) {
  removeFiche(id);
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
      Cette fiche est introuvable ou n'a pas pu être chargée.
    </p>

    <div v-else-if="fiche && infosType" class="grid grid-cols-1 gap-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-primary mb-1 flex items-center gap-1.5 text-sm font-medium">
            <component :is="infosType.icone" class="size-4" aria-hidden="true" />
            {{ infosType.label }}
          </p>
          <h1 class="text-2xl font-semibold wrap-break-word sm:text-3xl">{{ fiche.nom }}</h1>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ fiche.dateModification ? 'Modifiée' : 'Créée' }} le
            {{ formatDateLongue(fiche.dateModification ?? fiche.dateCreation) }}
          </p>
        </div>
        <div v-if="peutModifier" class="flex gap-2">
          <Button variant="outline" size="sm" as-child>
            <RouterLink :to="{ name: 'fiche-modifier', params: { id: fiche.id } }">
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

      <p v-if="fiche.descriptionSuccincte" class="max-w-prose font-medium wrap-break-word">
        {{ fiche.descriptionSuccincte }}
      </p>

      <dl v-if="champs.length" class="grid gap-5">
        <div v-for="champ in champs" :key="champ.label">
          <dt class="text-muted-foreground mb-1 text-sm">{{ champ.label }}</dt>
          <!-- whitespace-pre-line : garde les retours à la ligne saisis par l'auteur. -->
          <dd class="max-w-prose leading-relaxed wrap-break-word whitespace-pre-line">
            {{ champ.valeur }}
          </dd>
        </div>
      </dl>

      <section aria-labelledby="univers-titre">
        <h2 id="univers-titre" class="mb-3 text-lg font-semibold">Univers</h2>
        <ul v-if="fiche.univers.length" class="flex flex-wrap gap-2">
          <li v-for="u in fiche.univers" :key="u.id" class="max-w-full">
            <Button variant="outline" size="sm" as-child class="max-w-full">
              <RouterLink :to="{ name: 'univers-detail', params: { id: u.id } }">
                <Globe data-icon="inline-start" />
                <span class="truncate">{{ u.nom }}</span>
              </RouterLink>
            </Button>
          </li>
        </ul>
        <p v-else class="text-muted-foreground text-sm">Cette fiche n'est dans aucun univers.</p>
      </section>

      <FicheDeleteDialog v-model:open="deleteDialogOpen" :fiche="fiche" @deleted="onDeleted" />
    </div>
  </main>
</template>
