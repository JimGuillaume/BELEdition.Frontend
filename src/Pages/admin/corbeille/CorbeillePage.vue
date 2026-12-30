<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ArchiveRestore, Search } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetCorbeille } from '@/api/corbeille/useGetCorbeille';
import { useAuth } from '@/composables/useAuth';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import { useOeuvres } from '@/composables/useOeuvres';
import { normaliser } from '@/lib/encyclopedie';
import { Permissions } from '@/lib/permissions';
import { formatDateTime } from '@/Pages/admin/utilisateurs/adminUserFormat';
import CorbeilleRestaurerDialog from '@/Pages/admin/corbeille/CorbeilleRestaurerDialog.vue';
import type { ElementCorbeille, TypeCorbeille } from '@/schemas/corbeilleSchema';

// F-ADM-09 : tout pour l'administrateur, seulement les scènes pour le personnel d'édition (F-SCE-07).
const { hasPermission } = useAuth();
const restaureTout = computed(() => hasPermission(Permissions.CorbeilleRestaurer));

const TYPES: Record<TypeCorbeille, string> = {
  OEUVRE: 'Œuvre',
  CHAPITRE: 'Chapitre',
  SCENE: 'Scène',
  UNIVERS: 'Univers',
  FICHE: 'Fiche',
};
const AUTEUR_INCONNU = 'Auteur inconnu';

const elements = ref<ElementCorbeille[]>([]);
const status = ref<'loading' | 'ready' | 'error'>('loading');

// La liste déjà affichée reste visible pendant son actualisation.
async function load() {
  if (status.value !== 'ready') status.value = 'loading';
  try {
    elements.value = await useGetCorbeille();
    status.value = 'ready';
  } catch {
    if (status.value !== 'ready') status.value = 'error';
  }
}
onMounted(load);

// --- Filtres ---
const recherche = ref('');
const typeFiltre = ref<TypeCorbeille | ''>(''); // '' = tous
const auteurFiltre = ref(''); // '' = tous, sinon idAuteur

const auteurs = computed(() => {
  const parId = new Map<string, string>();
  for (const e of elements.value) {
    if (e.idAuteur) parId.set(e.idAuteur, e.auteur ?? AUTEUR_INCONNU);
  }
  return [...parId].sort(([, a], [, b]) => a.localeCompare(b, 'fr'));
});

const filtres = computed(() => {
  const terme = normaliser(recherche.value.trim());
  return elements.value.filter(
    (e) =>
      (!typeFiltre.value || e.type === typeFiltre.value) &&
      (!auteurFiltre.value || e.idAuteur === auteurFiltre.value) &&
      (!terme || normaliser(e.titre).includes(terme)),
  );
});

// Même look que le composant Input (pas de Select shadcn installé).
const selectClass =
  'border-input dark:bg-input/30 h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

// --- Restauration ---
// L'élément n'est pas remis à null à la fermeture : son titre reste affiché pendant l'animation.
const dialogOpen = ref(false);
const aRestaurer = ref<ElementCorbeille | null>(null);

function demander(element: ElementCorbeille) {
  aRestaurer.value = element;
  dialogOpen.value = true;
}

const { fetchOeuvres } = useOeuvres();
const { fetchEncyclopedie } = useEncyclopedie();

function onRestaure(element: ElementCorbeille) {
  // Les éléments restaurés avec lui quittent aussi la liste.
  void load();
  // Listes partagées avec la sidebar.
  if (element.type === 'OEUVRE') void fetchOeuvres();
  if (element.type === 'UNIVERS' || element.type === 'FICHE') void fetchEncyclopedie();
}
</script>

<template>
  <main class="mx-auto grid w-full max-w-6xl gap-4 p-3 sm:p-4 md:gap-6 md:p-6">
    <div>
      <h1 class="text-2xl font-semibold">Corbeille</h1>
      <p class="text-muted-foreground text-sm">
        {{
          restaureTout
            ? 'Restaurez les éléments supprimés par les auteurs.'
            : 'Restaurez les scènes supprimées.'
        }}
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <div class="relative w-full sm:w-64">
        <Search class="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input v-model="recherche"
               type="search"
               placeholder="Titre"
               class="pl-8"
               aria-label="Rechercher dans la corbeille" />
      </div>
      <select v-if="restaureTout"
              v-model="typeFiltre"
              :class="selectClass"
              class="max-sm:flex-1"
              aria-label="Filtrer par type">
        <option value="">Tous les types</option>
        <option v-for="(label, type) in TYPES" :key="type" :value="type">{{ label }}</option>
      </select>
      <select v-model="auteurFiltre"
              :class="selectClass"
              class="max-w-60 max-sm:flex-1"
              aria-label="Filtrer par auteur">
        <option value="">Tous les auteurs</option>
        <option v-for="[id, nom] in auteurs" :key="id" :value="id">{{ nom }}</option>
      </select>
    </div>

    <template v-if="status === 'loading'">
      <Skeleton v-for="n in 5" :key="n" class="h-12 w-full rounded-lg" />
    </template>

    <div v-else-if="status === 'error'" class="space-y-3">
      <p class="text-muted-foreground">La corbeille n'a pas pu être chargée.</p>
      <Button variant="outline" size="sm" @click="load">Réessayer</Button>
    </div>

    <p v-else-if="!filtres.length" class="text-muted-foreground py-8 text-center text-sm">
      {{ elements.length ? 'Aucun élément ne correspond aux filtres.' : 'La corbeille est vide.' }}
    </p>

    <template v-else>
      <p class="text-muted-foreground -mb-2 text-xs md:-mb-4">
        {{ filtres.length }} {{ filtres.length > 1 ? 'éléments' : 'élément' }}
      </p>

      <!-- PC / tablette : tableau -->
      <Card class="py-0 max-md:hidden">
        <CardContent class="px-0">
          <table class="w-full text-sm">
            <thead class="text-muted-foreground border-b text-left">
              <tr>
                <th class="px-4 py-3 font-medium">Titre</th>
                <th class="px-4 py-3 font-medium">Type</th>
                <th class="px-4 py-3 font-medium">Auteur</th>
                <th class="px-4 py-3 font-medium max-lg:hidden">Supprimé le</th>
                <th class="px-4 py-3"><span class="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="e in filtres" :key="`${e.type}-${e.id}`" class="border-b last:border-0">
                <td class="px-4 py-3">
                  <p class="font-medium wrap-anywhere">{{ e.titre }}</p>
                  <p v-if="e.parentSupprime" class="text-muted-foreground text-xs wrap-anywhere">
                    Restaurez d'abord « {{ e.parentSupprime }} »
                  </p>
                </td>
                <td class="text-muted-foreground px-4 py-3">{{ TYPES[e.type] }}</td>
                <td class="text-muted-foreground px-4 py-3">{{ e.auteur ?? AUTEUR_INCONNU }}</td>
                <td class="text-muted-foreground px-4 py-3 whitespace-nowrap max-lg:hidden">
                  {{ formatDateTime(e.dateSuppression) }}
                </td>
                <td class="px-4 py-3 text-right">
                  <Button variant="outline"
                          size="sm"
                          :disabled="!!e.parentSupprime"
                          :aria-label="`Restaurer ${e.titre}`"
                          @click="demander(e)">
                    <ArchiveRestore data-icon="inline-start" />
                    Restaurer
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>

      <!-- Smartphone : liste de cartes -->
      <ul class="grid gap-3 md:hidden">
        <li v-for="e in filtres" :key="`${e.type}-${e.id}`">
          <Card class="py-4">
            <CardContent class="grid gap-3">
              <div>
                <p class="font-medium wrap-anywhere">{{ e.titre }}</p>
                <p class="text-muted-foreground text-sm">
                  {{ TYPES[e.type] }} · {{ e.auteur ?? AUTEUR_INCONNU }}
                </p>
                <p class="text-muted-foreground text-xs">
                  Supprimé le {{ formatDateTime(e.dateSuppression) }}
                </p>
                <p v-if="e.parentSupprime" class="text-muted-foreground text-xs wrap-anywhere">
                  Restaurez d'abord « {{ e.parentSupprime }} »
                </p>
              </div>
              <Button variant="outline"
                      size="sm"
                      :disabled="!!e.parentSupprime"
                      :aria-label="`Restaurer ${e.titre}`"
                      @click="demander(e)">
                <ArchiveRestore data-icon="inline-start" />
                Restaurer
              </Button>
            </CardContent>
          </Card>
        </li>
      </ul>
    </template>

    <CorbeilleRestaurerDialog v-model:open="dialogOpen"
                              :element="aRestaurer"
                              @restaure="onRestaure"
                              @echec="load" />
  </main>
</template>
