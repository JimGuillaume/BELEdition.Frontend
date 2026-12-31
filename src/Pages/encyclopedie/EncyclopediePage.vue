<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { Globe, Plus, Search } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { TypeFicheSchema, type TypeFiche } from '@/schemas/encyclopedieSchema';
import { ORDRE_TYPES, TYPES_FICHE, normaliser } from '@/lib/encyclopedie';
import { Permissions } from '@/lib/permissions';
import { useAuth } from '@/composables/useAuth';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import FicheListe from '@/Pages/encyclopedie/FicheListe.vue';

// Racine de l'encyclopédie : F-UNI-01, F-ENC-01 à 04, F-RCH-03 (cahier des charges 7.1).
const route = useRoute();
const router = useRouter();
const { hasPermission } = useAuth();
const { univers, fiches, status, fetchEncyclopedie } = useEncyclopedie();

onMounted(fetchEncyclopedie);

const peutCreer = computed(() => hasPermission(Permissions.OeuvreGerer));

const recherche = ref('');

// Filtre gardé dans l'URL (?type=LIEU) pour le retrouver avec le bouton Précédent.
const typeActif = computed<TypeFiche | null>(
  () => TypeFicheSchema.safeParse(route.query.type).data ?? null,
);

function choisirType(type: TypeFiche | null) {
  void router.replace({ query: { ...route.query, type: type ?? undefined } });
}

function correspond(element: { nom: string; descriptionSuccincte: string | null }) {
  return normaliser(`${element.nom} ${element.descriptionSuccincte ?? ''}`).includes(
    normaliser(recherche.value.trim()),
  );
}

const universVisibles = computed(() => univers.value.filter(correspond));
const fichesTrouvees = computed(() => fiches.value.filter(correspond));
const fichesVisibles = computed(() =>
  typeActif.value
    ? fichesTrouvees.value.filter((f) => f.typeFiche === typeActif.value)
    : fichesTrouvees.value,
);

const filtres = computed(() => [
  { type: null, label: 'Toutes', nombre: fichesTrouvees.value.length },
  ...ORDRE_TYPES.map((type) => ({
    type,
    label: TYPES_FICHE[type].pluriel,
    nombre: fichesTrouvees.value.filter((f) => f.typeFiche === type).length,
  })),
]);

const vide = 'text-muted-foreground rounded-lg border border-dashed px-4 py-10 text-center text-sm';
</script>

<template>
  <main class="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 p-3 sm:p-4 md:p-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-xl font-semibold sm:text-2xl">Encyclopédie</h1>
      <div class="relative w-full sm:w-72">
        <Search class="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input v-model="recherche"
               type="search"
               class="pl-9"
               placeholder="Rechercher…"
               aria-label="Rechercher dans l'encyclopédie" />
      </div>
    </div>

    <div v-if="status === 'loading'" role="status" class="grid gap-3">
      <span class="sr-only">Chargement…</span>
      <Skeleton v-for="n in 5" :key="n" class="h-16 rounded-lg" />
    </div>

    <div v-else-if="status === 'error'" :class="vide">
      <p class="mb-4">L'encyclopédie n'a pas pu être chargée.</p>
      <Button variant="outline" @click="fetchEncyclopedie">Réessayer</Button>
    </div>

    <template v-else>
      <section aria-labelledby="univers-titre">
        <div class="mb-3 flex items-center justify-between gap-3">
          <h2 id="univers-titre" class="text-lg font-semibold">Univers</h2>
          <Button v-if="peutCreer" size="sm" as-child>
            <RouterLink :to="{ name: 'univers-nouveau' }">
              <Plus data-icon="inline-start" />
              Nouvel univers
            </RouterLink>
          </Button>
        </div>

        <p v-if="!universVisibles.length" :class="vide">
          {{
            univers.length
              ? 'Aucun univers ne correspond à votre recherche.'
              : 'Aucun univers pour le moment. Un univers regroupe des personnages, objets, lieux et événements.'
          }}
        </p>
        <ul v-else class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-3">
          <li v-for="u in universVisibles"
              :key="u.id"
              class="bg-card hover:border-primary has-focus-visible:border-primary relative flex gap-3 rounded-lg border p-4 transition-colors">
            <Globe class="text-primary mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div class="min-w-0">
              <h3 class="truncate font-medium" :title="u.nom">
                <!-- Lien « étiré » : toute la carte est cliquable. -->
                <RouterLink :to="{ name: 'univers-detail', params: { id: u.id } }"
                            class="outline-none after:absolute after:inset-0">
                  {{ u.nom }}
                </RouterLink>
              </h3>
              <p class="text-muted-foreground mt-1 line-clamp-2 text-sm">
                {{ u.descriptionSuccincte ?? 'Pas de description' }}
              </p>
            </div>
          </li>
        </ul>
      </section>

      <section aria-labelledby="fiches-titre">
        <div class="mb-3 flex items-center justify-between gap-3">
          <h2 id="fiches-titre" class="text-lg font-semibold">Fiches</h2>
          <Button v-if="peutCreer" size="sm" as-child>
            <RouterLink :to="{ name: 'fiche-nouvelle', query: typeActif ? { type: typeActif } : {} }">
              <Plus data-icon="inline-start" />
              Nouvelle fiche
            </RouterLink>
          </Button>
        </div>

        <div class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filtrer par type">
          <Button v-for="filtre in filtres"
                  :key="filtre.label"
                  size="sm"
                  :variant="filtre.type === typeActif ? 'default' : 'outline'"
                  :aria-pressed="filtre.type === typeActif"
                  @click="choisirType(filtre.type)">
            {{ filtre.label }}
            <span class="tabular-nums opacity-70">{{ filtre.nombre }}</span>
          </Button>
        </div>

        <FicheListe v-if="fichesVisibles.length" :fiches="fichesVisibles" />
        <p v-else :class="vide">
          {{ fiches.length ? 'Aucune fiche ne correspond.' : 'Aucune fiche pour le moment.' }}
        </p>
      </section>
    </template>
  </main>
</template>
